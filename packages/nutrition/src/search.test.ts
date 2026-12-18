import { describe, expect, it } from 'vitest';
import { findText, foldText, matchRecipe, searchRecipes } from './search';
import type { Recipe } from './planner';

const recipe = (id: string, name: string, ingredients: string[] = []): Recipe => ({
  id,
  name,
  slots: ['lunch'],
  ingredients: ingredients.map((n) => ({ name: n, quantity: 1, unit: 'g', aisle: 'pantry' })),
  notes: '',
  excludedDays: {},
});

const cut = (text: string, query: string) => {
  const range = findText(text, query);
  return range && text.slice(range.start, range.end);
};

describe('foldText', () => {
  it('toglie accenti e maiuscole', () => {
    expect(foldText('Ragù di CAFFÈ')).toBe('ragu di caffe');
  });
});

describe('findText', () => {
  it('trova la parola senza badare agli accenti, in entrambi i versi', () => {
    expect(cut('Gnocchi al ragù', 'ragu')).toBe('ragù');
    expect(cut('Gnocchi al ragu', 'RAGÙ')).toBe('ragu');
  });

  it('restituisce il tratto sul testo originale, anche con accenti scritti a parte', () => {
    const decomposed = 'Caffe\u0300 lungo';
    expect(cut(decomposed, 'caffè')).toBe('Caffe\u0300');
  });

  it('ignora gli spazi attorno alla ricerca', () => {
    expect(findText('Pollo coreano', '  pollo ')).toEqual({ start: 0, end: 5 });
  });

  it('non trova nulla con una ricerca vuota o assente', () => {
    expect(findText('Pollo', '   ')).toBeNull();
    expect(findText('Pollo', 'manzo')).toBeNull();
  });
});

describe('matchRecipe', () => {
  it('preferisce il nome agli ingredienti', () => {
    expect(matchRecipe(recipe('a', 'Pollo al curry', ['Pollo']), 'pollo')).toMatchObject({ in: 'name' });
  });

  it('indica quale ingrediente contiene la parola', () => {
    expect(matchRecipe(recipe('a', 'Polpette alla birra', ['Birra', 'Macinato di pollo']), 'pollo')).toEqual({
      recipe: expect.objectContaining({ id: 'a' }),
      in: 'ingredient',
      ingredient: 'Macinato di pollo',
      range: { start: 12, end: 17 },
    });
  });
});

describe('searchRecipes', () => {
  const recipes = [recipe('1', 'Polpette alla birra', ['Macinato di pollo']), recipe('2', 'Riso fritto con pollo'), recipe('3', 'Pasta al pomodoro'), recipe('4', 'Pollo coreano')];

  it('mette prima le ricette con la parola nel nome, poi quelle con un ingrediente, tenendo l’ordine', () => {
    expect(searchRecipes(recipes, 'pollo')?.map((m) => m.recipe.id)).toEqual(['2', '4', '1']);
  });

  it('con una ricerca vuota non filtra', () => {
    expect(searchRecipes(recipes, ' ')).toBeNull();
  });
});
