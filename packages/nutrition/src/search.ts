import type { Recipe } from './planner';

/** Tratto di testo trovato: da `start` (incluso) a `end` (escluso), sugli indici del testo originale. */
export interface TextRange {
  start: number;
  end: number;
}

/** Ricetta trovata e dove: nel nome, oppure solo in un ingrediente. */
export type RecipeMatch =
  | { recipe: Recipe; in: 'name'; range: TextRange }
  | { recipe: Recipe; in: 'ingredient'; ingredient: string; range: TextRange };

const MARKS = /\p{M}/gu;

/** Un carattere per il confronto: minuscolo e senza accenti ("È" → "e"). */
const fold = (char: string) => char.normalize('NFD').replace(MARKS, '').toLocaleLowerCase('it');

/** Testo pronto per il confronto, senza accenti e in minuscolo. */
export const foldText = (text: string) => Array.from(text, fold).join('');

/**
 * Cerca `query` in `text` senza badare ad accenti e maiuscole.
 * Restituisce il tratto trovato sugli indici di `text`, così si può evidenziare l'originale.
 */
export function findText(text: string, query: string): TextRange | null {
  const needle = foldText(query.trim());
  if (!needle) return null;
  // Ogni carattere originale può diventare più caratteri ("ﬁ" → "fi"): si tiene la corrispondenza.
  let folded = '';
  const origin: number[] = [];
  let index = 0;
  for (const char of text) {
    const part = fold(char);
    for (let i = 0; i < part.length; i++) origin.push(index);
    folded += part;
    index += char.length;
  }
  origin.push(index);
  const at = folded.indexOf(needle);
  if (at < 0) return null;
  const last = origin[at + needle.length - 1]!;
  // Fine: dopo l'ultimo carattere trovato, compresi gli accenti scritti a parte che lo seguono.
  const end = Math.max(last + (text.codePointAt(last)! > 0xffff ? 2 : 1), origin[at + needle.length]!);
  return { start: origin[at]!, end };
}

/** Dove compare `query` in una ricetta: prima il nome, poi il primo ingrediente che la contiene. */
export function matchRecipe(recipe: Recipe, query: string): RecipeMatch | null {
  const range = findText(recipe.name, query);
  if (range) return { recipe, in: 'name', range };
  for (const ingredient of recipe.ingredients) {
    const found = findText(ingredient.name, query);
    if (found) return { recipe, in: 'ingredient', ingredient: ingredient.name, range: found };
  }
  return null;
}

/**
 * Ricette che contengono `query`, nell'ordine in cui arrivano:
 * prima quelle con la parola nel nome, poi quelle che l'hanno solo negli ingredienti.
 * Con una ricerca vuota restituisce `null`: non c'è niente da filtrare.
 */
export function searchRecipes(recipes: readonly Recipe[], query: string): RecipeMatch[] | null {
  if (!foldText(query.trim())) return null;
  const byName: RecipeMatch[] = [];
  const byIngredient: RecipeMatch[] = [];
  for (const recipe of recipes) {
    const match = matchRecipe(recipe, query);
    if (match?.in === 'name') byName.push(match);
    else if (match) byIngredient.push(match);
  }
  return [...byName, ...byIngredient];
}
