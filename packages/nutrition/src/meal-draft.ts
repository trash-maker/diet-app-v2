import { assignmentsToPortions, portionsAtHome, portionsToAssignments } from './assignments';
import type { MealSlot } from './meals';
import type { Meal, Participant, Portion, Recipe } from './planner';
import { availability } from './recipes';
import type { Weekday } from './week';

/** Pasto in modifica: stesso piatto per tutti o un piatto per persona. */
export interface MealDraft {
  mode: 'shared' | 'split';
  /** Chi mangia il pasto. */
  eats: Record<string, boolean>;
  /** Ricetta di tutti, nel modo `shared`. */
  shared: string | null;
  /** Ricetta di ciascuno, nel modo `split`. */
  perPerson: Record<string, string | null>;
  /** Piatto di tutti già in casa, nel modo `shared`. */
  sharedAtHome: boolean;
  /** Piatto di ciascuno già in casa, nel modo `split`. */
  atHome: Record<string, boolean>;
  /** Descrizione del pasto, valida in entrambi i modi. */
  description: string;
}

/** Problema di una scelta: manca la ricetta, non è per questo pasto o non è ammessa per qualcuno. */
export type DraftIssue = { kind: 'missing' } | { kind: 'wrongSlot' } | { kind: 'blocked'; participantIds: string[] };

export interface DraftIssues {
  shared?: DraftIssue;
  perPerson: Record<string, DraftIssue>;
}

/** Bozza dal pasto salvato; un pasto senza piatti parte con chi fa di solito quel pasto. */
export function draftFromMeal(meal: Meal | undefined, participants: readonly Participant[], slot: MealSlot): MealDraft {
  const portions = meal?.portions ?? [];
  const ids = participants.map((p) => p.id);
  const assignments = portionsToAssignments(portions, ids);
  const eats: Record<string, boolean> = {};
  if (portions.length === 0) {
    const usual = participants.filter((p) => p.usualSlots.includes(slot));
    for (const p of participants) eats[p.id] = usual.length === 0 || usual.includes(p);
  } else {
    for (const id of ids) eats[id] = assignments[id] !== null;
  }
  return {
    mode: portions.length > 1 ? 'split' : 'shared',
    eats,
    shared: portions[0]?.recipeId ?? null,
    perPerson: assignments,
    sharedAtHome: portions[0]?.atHome === true,
    atHome: portionsAtHome(portions, ids),
    description: meal?.description ?? '',
  };
}

export const eaters = (draft: MealDraft, participants: readonly Participant[]) => participants.filter((p) => draft.eats[p.id]).map((p) => p.id);

/** Passa da un modo all'altro conservando le scelte fatte. */
export function switchMode(draft: MealDraft, mode: MealDraft['mode'], participants: readonly Participant[]): MealDraft {
  if (mode === draft.mode) return draft;
  const ids = eaters(draft, participants);
  if (mode === 'split') {
    const perPerson = { ...draft.perPerson };
    const atHome = { ...draft.atHome };
    for (const id of ids) {
      if (perPerson[id]) continue;
      perPerson[id] = draft.shared;
      atHome[id] = draft.sharedAtHome;
    }
    return { ...draft, mode, perPerson, atHome };
  }
  if (draft.shared) return { ...draft, mode };
  const first = ids.find((id) => draft.perPerson[id]);
  return { ...draft, mode, shared: first ? (draft.perPerson[first] ?? null) : null, sharedAtHome: first ? draft.atHome[first] === true : draft.sharedAtHome };
}

/** Tutti mangiano il piatto di una persona, anche se è già in casa. */
export function copyToAll(draft: MealDraft, participantId: string): MealDraft {
  return { ...draft, mode: 'shared', shared: draft.perPerson[participantId] ?? null, sharedAtHome: draft.atHome[participantId] === true };
}

/** Piatti da salvare: chi mangia la stessa ricetta (e la ha in casa o no) finisce nello stesso piatto. */
export function draftToPortions(draft: MealDraft, participants: readonly Participant[]): Portion[] {
  const ids = participants.map((p) => p.id);
  const assignments: Record<string, string | null> = {};
  const atHome: Record<string, boolean> = {};
  for (const id of ids) {
    const shared = draft.mode === 'shared';
    assignments[id] = draft.eats[id] ? (shared ? draft.shared : (draft.perPerson[id] ?? null)) : null;
    atHome[id] = shared ? draft.sharedAtHome : draft.atHome[id] === true;
  }
  return assignmentsToPortions(assignments, ids, atHome);
}

function issueOf(recipe: Recipe | undefined, ids: string[], weekday: Weekday, slot: MealSlot): DraftIssue | undefined {
  if (!recipe) return { kind: 'missing' };
  const check = availability(recipe, ids, weekday, slot);
  if (check.blockedFor.length > 0) return { kind: 'blocked', participantIds: check.blockedFor };
  if (check.wrongSlot) return { kind: 'wrongSlot' };
  return undefined;
}

/** Cosa impedisce di salvare la bozza; nessun problema se nessuno mangia. */
export function draftIssues(draft: MealDraft, participants: readonly Participant[], recipes: readonly Recipe[], weekday: Weekday, slot: MealSlot): DraftIssues {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const ids = eaters(draft, participants);
  const issues: DraftIssues = { perPerson: {} };
  if (ids.length === 0) return issues;
  if (draft.mode === 'shared') {
    const issue = issueOf(draft.shared ? byId.get(draft.shared) : undefined, ids, weekday, slot);
    if (issue) issues.shared = issue;
  } else {
    for (const id of ids) {
      const recipeId = draft.perPerson[id];
      const issue = issueOf(recipeId ? byId.get(recipeId) : undefined, [id], weekday, slot);
      if (issue) issues.perPerson[id] = issue;
    }
  }
  return issues;
}

export const hasIssues = (issues: DraftIssues) => issues.shared !== undefined || Object.keys(issues.perPerson).length > 0;
