import type { DayMeals, MealSlot, Participant, Portion, Recipe } from '@diet-app/nutrition';

/** Un piatto come lo mostra la pianificazione. */
export interface PortionView {
  key: string;
  recipeName: string;
  people: Participant[];
  /** Ingredienti già in casa: il piatto non entra nella spesa. */
  atHome: boolean;
}

/** Un pasto come lo mostra la pianificazione. */
export interface MealView {
  portions: PortionView[];
  description?: string;
}

export interface Lookup {
  recipes: ReadonlyMap<string, Recipe>;
  participants: readonly Participant[];
}

export function makeLookup(recipes: readonly Recipe[], participants: readonly Participant[]): Lookup {
  return { recipes: new Map(recipes.map((r) => [r.id, r])), participants };
}

const recipeName = (lookup: Lookup, id: string) => lookup.recipes.get(id)?.name ?? 'Ricetta eliminata';

const portionKey = (p: Portion) => `${p.recipeId}${p.atHome ? ':casa' : ''}`;

/** Piatti e descrizione di un pasto; con un filtro, solo i piatti della persona scelta. */
export function mealView(day: DayMeals | undefined, slot: MealSlot, lookup: Lookup, personId: string | null): MealView {
  const meal = day?.[slot];
  const portions = (meal?.portions ?? [])
    .filter((p) => !personId || p.participantIds.includes(personId))
    .map((p) => ({
      key: portionKey(p),
      recipeName: recipeName(lookup, p.recipeId),
      people: lookup.participants.filter((person) => p.participantIds.includes(person.id) && (!personId || person.id === personId)),
      atHome: p.atHome === true,
    }));
  return meal?.description ? { portions, description: meal.description } : { portions };
}

/** Vero se il pasto ha qualcosa da mostrare: un piatto o la descrizione. */
export const hasContent = (meal: MealView) => meal.portions.length > 0 || Boolean(meal.description);

/** Il pasto a parole, per i lettori di schermo: "Pasta e ceci, già in casa. Avanzo di lunedì". */
export function describeMeal(meal: MealView): string {
  const dishes = meal.portions.map((p) => (p.atHome ? `${p.recipeName}, già in casa` : p.recipeName)).join('; ');
  return [dishes, meal.description].filter(Boolean).join('. ');
}

/** Tratto di una riga "giorno per persona": persone vicine con lo stesso piatto stanno in una casella. */
export interface DaySegment {
  key: string;
  /** Colonna di partenza (0 = prima persona) e numero di colonne. */
  start: number;
  span: number;
  recipeName: string | null;
  people: Participant[];
  atHome: boolean;
}

export function daySegments(portions: readonly Portion[] | undefined, lookup: Lookup): DaySegment[] {
  const segments: DaySegment[] = [];
  lookup.participants.forEach((person, index) => {
    const portion = portions?.find((p) => p.participantIds.includes(person.id));
    const last = segments[segments.length - 1];
    const key = portion ? portionKey(portion) : `none-${person.id}`;
    if (last && portion && last.key === key) {
      last.span += 1;
      last.people.push(person);
      return;
    }
    segments.push({ key, start: index, span: 1, recipeName: portion ? recipeName(lookup, portion.recipeId) : null, people: [person], atHome: portion?.atHome === true });
  });
  return segments;
}
