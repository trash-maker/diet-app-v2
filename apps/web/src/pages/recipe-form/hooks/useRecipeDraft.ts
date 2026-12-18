import { useCallback, useMemo, useRef, useState } from 'react';
import { setAllDays, toggleAllowedDay, type Aisle, type MealSlot, type Recipe, type Unit, type Weekday } from '@diet-app/nutrition';
import { draftFromRecipe, emptyIngredient, type IngredientDraft, type RecipeDraft } from '../lib/draft';

/** Ricetta in modifica nel modulo, con le funzioni per cambiarne ogni parte. */
export function useRecipeDraft(recipe: Recipe | undefined, allRecipes: readonly Recipe[], newName = '') {
  const counter = useRef(0);
  const newKey = useCallback(() => `row-${++counter.current}`, []);
  const [draft, setDraft] = useState<RecipeDraft>(() => draftFromRecipe(recipe, newKey, newName));

  /** Ingredienti già usati in altre ricette: suggeriscono nome, unità e reparto. */
  const known = useMemo(() => {
    const map = new Map<string, { name: string; unit: Unit; aisle: Aisle }>();
    for (const r of allRecipes) for (const i of r.ingredients) map.set(i.name.trim().toLocaleLowerCase('it'), { name: i.name.trim(), unit: i.unit, aisle: i.aisle });
    return map;
  }, [allRecipes]);

  const setName = useCallback((name: string) => setDraft((d) => ({ ...d, name })), []);
  const setNotes = useCallback((notes: string) => setDraft((d) => ({ ...d, notes })), []);
  const toggleSlot = useCallback(
    (slot: MealSlot) => setDraft((d) => ({ ...d, slots: d.slots.includes(slot) ? d.slots.filter((s) => s !== slot) : [...d.slots, slot] })),
    [],
  );

  const changeIngredient = useCallback(
    (key: string, patch: Partial<Omit<IngredientDraft, 'key'>>) =>
      setDraft((d) => ({
        ...d,
        ingredients: d.ingredients.map((row) => {
          if (row.key !== key) return row;
          const next = { ...row, ...patch };
          // Un ingrediente già noto porta con sé unità e reparto, se la riga è ancora nuova.
          const match = patch.name !== undefined ? known.get(patch.name.trim().toLocaleLowerCase('it')) : undefined;
          if (match && row.quantity === '' && row.unit === 'g' && row.aisle === 'pantry') return { ...next, unit: match.unit, aisle: match.aisle };
          return next;
        }),
      })),
    [known],
  );

  const addIngredient = useCallback(() => setDraft((d) => ({ ...d, ingredients: [...d.ingredients, emptyIngredient(newKey())] })), [newKey]);
  const removeIngredient = useCallback((key: string) => setDraft((d) => ({ ...d, ingredients: d.ingredients.filter((row) => row.key !== key) })), []);

  const toggleDay = useCallback(
    (participantId: string, weekday: Weekday) =>
      setDraft((d) => ({ ...d, excludedDays: toggleAllowedDay(asRecipe(d), participantId, weekday).excludedDays })),
    [],
  );
  const setDays = useCallback(
    (participantId: string, allowed: boolean) => setDraft((d) => ({ ...d, excludedDays: setAllDays(asRecipe(d), participantId, allowed).excludedDays })),
    [],
  );

  return {
    draft,
    knownNames: [...known.values()].map((k) => k.name).sort((a, b) => a.localeCompare(b, 'it')),
    setName,
    setNotes,
    toggleSlot,
    changeIngredient,
    addIngredient,
    removeIngredient,
    toggleDay,
    setDays,
  };
}

/** Le funzioni sui giorni ammessi lavorano su una ricetta: basta la parte che usano. */
const asRecipe = (draft: RecipeDraft): Recipe => ({ id: '', name: '', slots: [], ingredients: [], notes: '', excludedDays: draft.excludedDays });
