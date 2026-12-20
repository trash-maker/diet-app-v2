import type { MealSlot } from './meals';
import type { IsoDate, Weekday } from './week';

/** Colori con cui si riconosce una persona nella pianificazione. */
export const TONES = ['green', 'blue', 'amber', 'pink', 'violet'] as const;
export type Tone = (typeof TONES)[number];

export const TONE_LABELS: Readonly<Record<Tone, string>> = {
  green: 'Verde',
  blue: 'Blu',
  amber: 'Ambra',
  pink: 'Rosa',
  violet: 'Viola',
};

/** Una persona che segue la dieta. */
export interface Participant {
  id: string;
  name: string;
  tone: Tone;
  /** Pasti in cui la persona è inclusa quando si pianifica un pasto nuovo. */
  usualSlots: MealSlot[];
}

export const UNITS = ['g', 'ml', 'pz', 'cucchiai', 'qb'] as const;
export type Unit = (typeof UNITS)[number];

export const UNIT_LABELS: Readonly<Record<Unit, string>> = {
  g: 'g',
  ml: 'ml',
  pz: 'pz',
  cucchiai: 'cucchiai',
  qb: 'q.b.',
};

/** Reparti del negozio, nell'ordine del giro tra gli scaffali: raggruppano la lista della spesa. */
export const AISLES = [
  'biscuits',
  'meat',
  'bakery',
  'breakfast',
  'baking',
  'milkEggs',
  'chilled',
  'fish',
  'deli',
  'pantry',
  'pastaRice',
  'produce',
  'grainsLegumes',
  'ethnic',
  'frozen',
] as const;
export type Aisle = (typeof AISLES)[number];

export const AISLE_LABELS: Readonly<Record<Aisle, string>> = {
  biscuits: 'Biscotti',
  meat: 'Carne',
  bakery: 'Panificati',
  breakfast: 'Colazione',
  baking: 'Preparati per dolci',
  milkEggs: 'Latte e uova',
  chilled: 'Banco frigo',
  fish: 'Pesce',
  deli: 'Salumi e gastronomia',
  pantry: 'Dispensa e spezie',
  pastaRice: 'Pasta e riso',
  produce: 'Frutta e verdura',
  grainsLegumes: 'Cereali e legumi',
  ethnic: 'Etnico',
  frozen: 'Surgelati',
};

/** Reparti di prima, quando erano cinque: chi li ha ancora nei dati salvati passa a questi. */
export const LEGACY_AISLES: Readonly<Record<string, Aisle>> = {
  meatFish: 'meat',
  dairy: 'chilled',
};

/** Reparto da un valore salvato: quelli di prima diventano i nuovi, quelli sconosciuti la dispensa. */
export function toAisle(value: unknown): Aisle {
  if ((AISLES as readonly unknown[]).includes(value)) return value as Aisle;
  return (typeof value === 'string' && LEGACY_AISLES[value]) || 'pantry';
}

/** Ingrediente di una ricetta, per una porzione. `quantity` è `null` per le dosi "quanto basta". */
export interface Ingredient {
  name: string;
  quantity: number | null;
  unit: Unit;
  aisle: Aisle;
}

export interface Recipe {
  id: string;
  name: string;
  /** Pasti in cui la ricetta si può servire. */
  slots: MealSlot[];
  ingredients: Ingredient[];
  notes: string;
  /** Per ogni partecipante, i giorni in cui la ricetta NON è ammessa. Senza voce: ammessa sempre. */
  excludedDays: Record<string, Weekday[]>;
}

/** Un piatto di un pasto: una ricetta e le persone che la mangiano. */
export interface Portion {
  recipeId: string;
  participantIds: string[];
  /** Ingredienti già in casa (es. un avanzo): il piatto non entra nella lista della spesa. */
  atHome?: boolean;
}

/** Un pasto pianificato: i suoi piatti (uno se è lo stesso per tutti) e una descrizione facoltativa. */
export interface Meal {
  portions: Portion[];
  description?: string;
}

/** I pasti pianificati di un giorno. */
export type DayMeals = Partial<Record<MealSlot, Meal>>;

/**
 * Prodotto aggiunto a mano alla lista della spesa di una settimana, oltre a quelli dei pasti.
 * `quantity` è `null` per "quanto basta" o se non indicata.
 */
export interface ExtraItem {
  id: string;
  name: string;
  quantity: number | null;
  unit: Unit;
  aisle: Aisle;
}

/** Tutti i dati dell'app, salvati insieme. */
export interface AppData {
  version: 1;
  participants: Participant[];
  recipes: Recipe[];
  /** Pasti pianificati, per data. */
  meals: Record<IsoDate, DayMeals>;
  /** Prodotti già presi della lista della spesa, per lunedì della settimana. */
  checked: Record<IsoDate, string[]>;
  /** Prodotti aggiunti a mano alla lista della spesa, per lunedì della settimana. */
  extras: Record<IsoDate, ExtraItem[]>;
}
