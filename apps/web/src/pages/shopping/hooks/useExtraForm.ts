import { useMemo, useState } from 'react';
import type { Aisle, ExtraItem, Recipe, Unit } from '@diet-app/nutrition';
import { newId } from '@/data/ids';
import { parseQuantity } from '@/lib/quantity';

export interface ExtraFormValues {
  name: string;
  /** Come l'ha scritta l'utente: "1,5", "250"… */
  quantity: string;
  unit: Unit;
  aisle: Aisle;
}

export interface ExtraFormErrors {
  name?: string;
  quantity?: string;
}

/** Un ingrediente delle ricette, proposto mentre si scrive il nome. */
export interface ExtraSuggestion {
  name: string;
  unit: Unit;
  aisle: Aisle;
}

const EMPTY: ExtraFormValues = { name: '', quantity: '', unit: 'pz', aisle: 'pantry' };
const normalize = (name: string) => name.trim().toLocaleLowerCase('it');

/** Ingredienti delle ricette, uno per nome, in ordine alfabetico. */
function suggestionsFrom(recipes: readonly Recipe[]): ExtraSuggestion[] {
  const byName = new Map<string, ExtraSuggestion>();
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const key = normalize(ingredient.name);
      if (key && !byName.has(key)) byName.set(key, { name: ingredient.name.trim(), unit: ingredient.unit, aisle: ingredient.aisle });
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
}

function validate(values: ExtraFormValues): ExtraFormErrors {
  const errors: ExtraFormErrors = {};
  if (!values.name.trim()) errors.name = 'Scrivi il prodotto.';
  if (values.unit !== 'qb' && parseQuantity(values.quantity) === null) errors.quantity = 'Scrivi una quantità maggiore di zero, oppure scegli “q.b.”.';
  return errors;
}

/**
 * Stato della finestra "Aggiungi un prodotto". Scegliendo il nome di un ingrediente
 * delle ricette, unità e reparto si compilano da soli.
 */
export function useExtraForm(recipes: readonly Recipe[]) {
  const [values, setValues] = useState<ExtraFormValues | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const suggestions = useMemo(() => suggestionsFrom(recipes), [recipes]);

  const errors = values && submitted ? validate(values) : {};

  return {
    open: values !== null,
    values: values ?? EMPTY,
    errors,
    suggestions,
    start: () => {
      setValues(EMPTY);
      setSubmitted(false);
    },
    close: () => setValues(null),
    setName: (name: string) =>
      setValues((current) => {
        const next = { ...(current ?? EMPTY), name };
        const known = suggestions.find((s) => normalize(s.name) === normalize(name));
        return known ? { ...next, unit: known.unit, aisle: known.aisle } : next;
      }),
    setQuantity: (quantity: string) => setValues((current) => ({ ...(current ?? EMPTY), quantity })),
    setUnit: (unit: Unit) => setValues((current) => ({ ...(current ?? EMPTY), unit })),
    setAisle: (aisle: Aisle) => setValues((current) => ({ ...(current ?? EMPTY), aisle })),
    /** Il prodotto da aggiungere, o `null` se il modulo ha errori (che da qui in poi si vedono). */
    submit: (): ExtraItem | null => {
      setSubmitted(true);
      if (!values || Object.keys(validate(values)).length > 0) return null;
      return {
        id: newId(),
        name: values.name.trim(),
        quantity: values.unit === 'qb' ? null : parseQuantity(values.quantity),
        unit: values.unit,
        aisle: values.aisle,
      };
    },
  };
}
