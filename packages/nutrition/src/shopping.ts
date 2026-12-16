import { MEAL_SLOTS, type MealSlot } from './meals';
import { extraKey } from './app-data';
import { AISLES, type Aisle, type DayMeals, type ExtraItem, type Recipe, type Unit } from './planner';
import type { IsoDate } from './week';

export interface ShoppingItem {
  /** Identifica il prodotto nella settimana: nome normalizzato e unità. */
  key: string;
  name: string;
  unit: Unit;
  /** Totale da comprare; `null` per le dosi "quanto basta". */
  quantity: number | null;
  aisle: Aisle;
  /** Ricette che usano il prodotto, per nome; vuoto per i prodotti aggiunti a mano. */
  recipes: string[];
  /** Presente se il prodotto è stato aggiunto a mano: si può eliminare. */
  extraId?: string;
}

export interface ShoppingGroup {
  aisle: Aisle;
  items: ShoppingItem[];
}

export const shoppingKey = (name: string, unit: Unit) => `${name.trim().toLocaleLowerCase('it')}|${unit}`;

/**
 * Lista della spesa dei giorni indicati: somma gli ingredienti di ogni piatto
 * moltiplicati per il numero di persone che lo mangiano, raggruppati per reparto.
 * I pezzi si comprano interi: il totale della settimana è arrotondato per eccesso.
 * I piatti già in casa non contano. I prodotti aggiunti a mano restano righe a sé,
 * dopo quelli dei pasti del loro reparto, nell'ordine in cui sono stati aggiunti.
 */
export function buildShoppingList(
  meals: Readonly<Record<IsoDate, DayMeals>>,
  dates: readonly IsoDate[],
  recipes: readonly Recipe[],
  extras: readonly ExtraItem[] = [],
): ShoppingGroup[] {
  const recipeById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const items = new Map<string, ShoppingItem>();

  for (const date of dates) {
    const day = meals[date];
    if (!day) continue;
    for (const slot of MEAL_SLOTS) {
      for (const portion of day[slot]?.portions ?? []) {
        const recipe = recipeById.get(portion.recipeId);
        const people = portion.participantIds.length;
        if (!recipe || people === 0 || portion.atHome) continue;
        for (const ingredient of recipe.ingredients) {
          if (!ingredient.name.trim()) continue;
          const key = shoppingKey(ingredient.name, ingredient.unit);
          const amount = ingredient.unit === 'qb' || ingredient.quantity === null ? null : ingredient.quantity * people;
          const item = items.get(key);
          if (item) {
            if (item.quantity !== null || amount !== null) item.quantity = (item.quantity ?? 0) + (amount ?? 0);
            if (!item.recipes.includes(recipe.name)) item.recipes.push(recipe.name);
          } else {
            items.set(key, { key, name: ingredient.name.trim(), unit: ingredient.unit, quantity: amount, aisle: ingredient.aisle, recipes: [recipe.name] });
          }
        }
      }
    }
  }

  for (const item of items.values()) {
    if (item.unit === 'pz' && item.quantity !== null) item.quantity = roundUpPieces(item.quantity);
  }

  const sorted = [...items.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  for (const item of sorted) item.recipes.sort((a, b) => a.localeCompare(b, 'it'));
  const added: ShoppingItem[] = extras.map((extra) => ({
    key: extraKey(extra.id),
    name: extra.name,
    unit: extra.unit,
    quantity: extra.unit === 'qb' ? null : extra.quantity,
    aisle: extra.aisle,
    recipes: [],
    extraId: extra.id,
  }));
  return AISLES.map((aisle) => ({ aisle, items: [...sorted, ...added].filter((item) => item.aisle === aisle) })).filter((group) => group.items.length > 0);
}

/** Un piatto già in casa, escluso dalla lista della spesa. */
export interface AtHomePortion {
  date: IsoDate;
  slot: MealSlot;
  recipeId: string;
  participantIds: string[];
  /** Vero se nel pasto ci sono altri piatti: serve dire di chi è. */
  split: boolean;
}

/** Piatti già in casa dei giorni indicati, in ordine di giorno e di pasto. */
export function atHomePortions(meals: Readonly<Record<IsoDate, DayMeals>>, dates: readonly IsoDate[]): AtHomePortion[] {
  const found: AtHomePortion[] = [];
  for (const date of dates) {
    for (const slot of MEAL_SLOTS) {
      const portions = meals[date]?.[slot]?.portions ?? [];
      for (const portion of portions) {
        if (portion.atHome) found.push({ date, slot, recipeId: portion.recipeId, participantIds: [...portion.participantIds], split: portions.length > 1 });
      }
    }
  }
  return found;
}

/** Per eccesso, ignorando gli errori di arrotondamento delle somme (0,1 + 0,2 non deve dare 1). */
const roundUpPieces = (quantity: number) => Math.ceil(Math.round(quantity * 1e6) / 1e6);

const number = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });

/** Quantità leggibile: grammi e millilitri diventano kg e litri oltre il migliaio. */
export function formatQuantity(quantity: number | null, unit: Unit): string {
  if (unit === 'qb' || quantity === null) return 'q.b.';
  switch (unit) {
    case 'g':
      return quantity >= 1000 ? `${number.format(quantity / 1000)} kg` : `${number.format(quantity)} g`;
    case 'ml':
      return quantity >= 1000 ? `${number.format(quantity / 1000)} l` : `${number.format(quantity)} ml`;
    case 'pz':
      return number.format(quantity);
    case 'cucchiai':
      return `${number.format(quantity)} ${quantity === 1 ? 'cucchiaio' : 'cucchiai'}`;
  }
}
