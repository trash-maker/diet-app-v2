import type { MealSlot } from './meals';
import type { Recipe } from './planner';
import { WEEKDAYS, type Weekday } from './week';

export function isAllowedOn(recipe: Recipe, participantId: string, weekday: Weekday): boolean {
  return !(recipe.excludedDays[participantId] ?? []).includes(weekday);
}

/** Perché una ricetta si può (o non si può) scegliere per un pasto. */
export interface Availability {
  ok: boolean;
  /** La ricetta non è prevista per questo pasto. */
  wrongSlot: boolean;
  /** Partecipanti per cui la ricetta non è ammessa in quel giorno. */
  blockedFor: string[];
}

export function availability(recipe: Recipe, participantIds: readonly string[], weekday: Weekday, slot: MealSlot): Availability {
  const wrongSlot = !recipe.slots.includes(slot);
  const blockedFor = participantIds.filter((id) => !isAllowedOn(recipe, id, weekday));
  return { ok: !wrongSlot && blockedFor.length === 0, wrongSlot, blockedFor };
}

const byName = (a: Recipe, b: Recipe) => a.name.localeCompare(b.name, 'it');

/** Ricette che tutte le persone indicate possono mangiare in quel pasto e giorno, per nome. */
export function allowedRecipes(recipes: readonly Recipe[], participantIds: readonly string[], weekday: Weekday, slot: MealSlot): Recipe[] {
  return recipes.filter((recipe) => availability(recipe, participantIds, weekday, slot).ok).sort(byName);
}

/** Quante ricette la persona può mangiare in almeno un giorno. */
export function countAllowedRecipes(recipes: readonly Recipe[], participantId: string): number {
  return recipes.filter((recipe) => WEEKDAYS.some((day) => isAllowedOn(recipe, participantId, day))).length;
}

/** Ammette o esclude un giorno per una persona. */
export function toggleAllowedDay(recipe: Recipe, participantId: string, weekday: Weekday): Recipe {
  const excluded = recipe.excludedDays[participantId] ?? [];
  const next = excluded.includes(weekday) ? excluded.filter((day) => day !== weekday) : [...excluded, weekday].sort();
  return withExcluded(recipe, participantId, next);
}

/** Ammette tutti i giorni (`true`) o nessuno (`false`) per una persona. */
export function setAllDays(recipe: Recipe, participantId: string, allowed: boolean): Recipe {
  return withExcluded(recipe, participantId, allowed ? [] : [...WEEKDAYS]);
}

function withExcluded(recipe: Recipe, participantId: string, excluded: Weekday[]): Recipe {
  const excludedDays = { ...recipe.excludedDays };
  if (excluded.length === 0) delete excludedDays[participantId];
  else excludedDays[participantId] = excluded;
  return { ...recipe, excludedDays };
}
