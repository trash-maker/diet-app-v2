import { MEAL_SLOTS, type Aisle, type Ingredient, type MealSlot, type Recipe, type Unit, type Weekday } from '@diet-app/nutrition';

export interface IngredientDraft {
  /** Chiave stabile della riga nel modulo. */
  key: string;
  name: string;
  /** Come l'ha scritta l'utente: "1,5", "70"… */
  quantity: string;
  unit: Unit;
  aisle: Aisle;
}

export interface RecipeDraft {
  name: string;
  slots: MealSlot[];
  ingredients: IngredientDraft[];
  notes: string;
  excludedDays: Record<string, Weekday[]>;
}

export interface DraftErrors {
  name?: string;
  slots?: string;
  /** Per chiave di riga. */
  ingredients: Record<string, string>;
}

const formatNumber = (value: number) => String(value).replace('.', ',');

export function emptyIngredient(key: string): IngredientDraft {
  return { key, name: '', quantity: '', unit: 'g', aisle: 'pantry' };
}

export function draftFromRecipe(recipe: Recipe | undefined, newKey: () => string): RecipeDraft {
  if (!recipe) return { name: '', slots: [], ingredients: [emptyIngredient(newKey())], notes: '', excludedDays: {} };
  return {
    name: recipe.name,
    slots: [...recipe.slots],
    ingredients: recipe.ingredients.map((i) => ({ key: newKey(), name: i.name, quantity: i.quantity === null ? '' : formatNumber(i.quantity), unit: i.unit, aisle: i.aisle })),
    notes: recipe.notes,
    excludedDays: { ...recipe.excludedDays },
  };
}

/** Numero da un testo come "1,5" o "70"; `null` se non è un numero positivo. */
export function parseQuantity(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) && value > 0 ? value : null;
}

const filled = (row: IngredientDraft) => row.name.trim() !== '';

export function validateDraft(draft: RecipeDraft): DraftErrors {
  const errors: DraftErrors = { ingredients: {} };
  if (!draft.name.trim()) errors.name = 'Scrivi il nome della ricetta.';
  if (draft.slots.length === 0) errors.slots = 'Scegli almeno un pasto.';
  for (const row of draft.ingredients) {
    if (filled(row) && row.unit !== 'qb' && parseQuantity(row.quantity) === null) {
      errors.ingredients[row.key] = `Scrivi la quantità di ${row.name.trim()} (o scegli “q.b.”).`;
    }
  }
  return errors;
}

export const isValid = (errors: DraftErrors) => !errors.name && !errors.slots && Object.keys(errors.ingredients).length === 0;

/** Ricetta da salvare: righe vuote scartate, pasti in ordine di giornata. */
export function recipeFromDraft(draft: RecipeDraft, id: string): Recipe {
  const ingredients: Ingredient[] = draft.ingredients.filter(filled).map((row) => ({
    name: row.name.trim(),
    quantity: row.unit === 'qb' ? null : parseQuantity(row.quantity),
    unit: row.unit,
    aisle: row.aisle,
  }));
  return {
    id,
    name: draft.name.trim(),
    slots: MEAL_SLOTS.filter((slot) => draft.slots.includes(slot)),
    ingredients,
    notes: draft.notes.trim(),
    excludedDays: draft.excludedDays,
  };
}
