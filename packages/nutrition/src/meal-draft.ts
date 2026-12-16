import { assignmentsToPortions, portionsToAssignments } from './assignments';
import type { MealSlot } from './meals';
import type { Participant, Portion, Recipe } from './planner';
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
}

/** Problema di una scelta: manca la ricetta, non è per questo pasto o non è ammessa per qualcuno. */
export type DraftIssue = { kind: 'missing' } | { kind: 'wrongSlot' } | { kind: 'blocked'; participantIds: string[] };

export interface DraftIssues {
  shared?: DraftIssue;
  perPerson: Record<string, DraftIssue>;
}

/** Bozza dai piatti salvati; un pasto vuoto parte con chi fa di solito quel pasto. */
export function draftFromPortions(portions: readonly Portion[], participants: readonly Participant[], slot: MealSlot): MealDraft {
  const ids = participants.map((p) => p.id);
  const assignments = portionsToAssignments(portions, ids);
  const eats: Record<string, boolean> = {};
  if (portions.length === 0) {
    const usual = participants.filter((p) => p.usualSlots.includes(slot));
    for (const p of participants) eats[p.id] = usual.length === 0 || usual.includes(p);
  } else {
    for (const id of ids) eats[id] = assignments[id] !== null;
  }
  return { mode: portions.length > 1 ? 'split' : 'shared', eats, shared: portions[0]?.recipeId ?? null, perPerson: assignments };
}

export const eaters = (draft: MealDraft, participants: readonly Participant[]) => participants.filter((p) => draft.eats[p.id]).map((p) => p.id);

/** Passa da un modo all'altro conservando le scelte fatte. */
export function switchMode(draft: MealDraft, mode: MealDraft['mode'], participants: readonly Participant[]): MealDraft {
  if (mode === draft.mode) return draft;
  const ids = eaters(draft, participants);
  if (mode === 'split') {
    const perPerson = { ...draft.perPerson };
    for (const id of ids) perPerson[id] = perPerson[id] ?? draft.shared;
    return { ...draft, mode, perPerson };
  }
  const first = ids.map((id) => draft.perPerson[id]).find((recipeId) => recipeId);
  return { ...draft, mode, shared: draft.shared ?? first ?? null };
}

/** Piatti da salvare: chi mangia la stessa ricetta finisce nello stesso piatto. */
export function draftToPortions(draft: MealDraft, participants: readonly Participant[]): Portion[] {
  const ids = participants.map((p) => p.id);
  const assignments: Record<string, string | null> = {};
  for (const id of ids) {
    assignments[id] = draft.eats[id] ? (draft.mode === 'shared' ? draft.shared : (draft.perPerson[id] ?? null)) : null;
  }
  return assignmentsToPortions(assignments, ids);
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
