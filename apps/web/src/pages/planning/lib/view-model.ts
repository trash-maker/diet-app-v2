import type { DayMeals, MealSlot, Participant, Portion, Recipe } from '@diet-app/nutrition';

/** Un piatto come lo mostra la pianificazione. */
export interface PortionView {
  key: string;
  recipeName: string;
  people: Participant[];
}

export interface Lookup {
  recipes: ReadonlyMap<string, Recipe>;
  participants: readonly Participant[];
}

export function makeLookup(recipes: readonly Recipe[], participants: readonly Participant[]): Lookup {
  return { recipes: new Map(recipes.map((r) => [r.id, r])), participants };
}

const recipeName = (lookup: Lookup, id: string) => lookup.recipes.get(id)?.name ?? 'Ricetta eliminata';

/** Piatti di un pasto; con un filtro, solo quelli della persona scelta. */
export function portionViews(day: DayMeals | undefined, slot: MealSlot, lookup: Lookup, personId: string | null): PortionView[] {
  const portions = day?.[slot] ?? [];
  return portions
    .filter((p) => !personId || p.participantIds.includes(personId))
    .map((p) => ({
      key: p.recipeId,
      recipeName: recipeName(lookup, p.recipeId),
      people: lookup.participants.filter((person) => p.participantIds.includes(person.id) && (!personId || person.id === personId)),
    }));
}

/** Tratto di una riga "giorno per persona": persone vicine con lo stesso piatto stanno in una casella. */
export interface DaySegment {
  key: string;
  /** Colonna di partenza (0 = prima persona) e numero di colonne. */
  start: number;
  span: number;
  recipeName: string | null;
  people: Participant[];
}

export function daySegments(portions: readonly Portion[] | undefined, lookup: Lookup): DaySegment[] {
  const segments: DaySegment[] = [];
  lookup.participants.forEach((person, index) => {
    const portion = portions?.find((p) => p.participantIds.includes(person.id));
    const last = segments[segments.length - 1];
    const recipeId = portion?.recipeId ?? null;
    if (last && portion && last.key === recipeId) {
      last.span += 1;
      last.people.push(person);
      return;
    }
    segments.push({ key: recipeId ?? `none-${person.id}`, start: index, span: 1, recipeName: recipeId ? recipeName(lookup, recipeId) : null, people: [person] });
  });
  return segments;
}
