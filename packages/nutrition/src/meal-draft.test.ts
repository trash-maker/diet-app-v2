import { describe, expect, it } from 'vitest';
import { copyToAll, draftFromMeal, draftIssues, draftToPortions, hasIssues, switchMode } from './meal-draft';
import type { Participant, Recipe } from './planner';

const people: Participant[] = [
  { id: 'anna', name: 'Anna', tone: 'green', usualSlots: ['breakfast'] },
  { id: 'marco', name: 'Marco', tone: 'blue', usualSlots: [] },
  { id: 'luca', name: 'Luca', tone: 'amber', usualSlots: ['breakfast'] },
];
const yogurt: Recipe = { id: 'yogurt', name: 'Yogurt', slots: ['breakfast'], ingredients: [], notes: '', excludedDays: { marco: [2] } };
const pancake: Recipe = { id: 'pancake', name: 'Pancake', slots: ['breakfast'], ingredients: [], notes: '', excludedDays: {} };

describe('bozza di un pasto', () => {
  it('un pasto vuoto parte con chi lo fa di solito', () => {
    const draft = draftFromMeal(undefined, people, 'breakfast');
    expect(draft).toEqual({
      mode: 'shared',
      eats: { anna: true, marco: false, luca: true },
      shared: null,
      perPerson: { anna: null, marco: null, luca: null },
      sharedAtHome: false,
      atHome: { anna: false, marco: false, luca: false },
      description: '',
    });
    expect(draftFromMeal(undefined, people, 'lunch').eats).toEqual({ anna: true, marco: true, luca: true });
  });

  it('più piatti aprono il modo per persona e tornano uguali', () => {
    const portions = [
      { recipeId: 'yogurt', participantIds: ['anna', 'luca'] },
      { recipeId: 'pancake', participantIds: ['marco'] },
    ];
    const draft = draftFromMeal({ portions }, people, 'breakfast');
    expect(draft.mode).toBe('split');
    expect(draftToPortions(draft, people)).toEqual(portions);
  });

  it('cambiando modo conserva le scelte', () => {
    const shared = { ...draftFromMeal(undefined, people, 'lunch'), shared: 'yogurt' };
    const split = switchMode(shared, 'split', people);
    expect(split.perPerson).toEqual({ anna: 'yogurt', marco: 'yogurt', luca: 'yogurt' });
    const back = switchMode({ ...split, shared: null }, 'shared', people);
    expect(back.shared).toBe('yogurt');
  });

  it('segnala ricette mancanti o non ammesse', () => {
    const draft = { ...draftFromMeal(undefined, people, 'lunch'), shared: 'yogurt' };
    expect(draftIssues(draft, people, [yogurt], 2, 'breakfast').shared).toEqual({ kind: 'blocked', participantIds: ['marco'] });
    expect(draftIssues(draft, people, [yogurt], 1, 'lunch').shared).toEqual({ kind: 'wrongSlot' });
    const split = { ...switchMode(draft, 'split', people), perPerson: { anna: 'pancake', marco: null, luca: 'yogurt' } };
    expect(draftIssues(split, people, [yogurt, pancake], 0, 'breakfast').perPerson).toEqual({ marco: { kind: 'missing' } });
    expect(hasIssues(draftIssues({ ...split, eats: {} }, people, [], 0, 'breakfast'))).toBe(false);
  });

  it('già in casa per piatto: la stessa ricetta si divide tra chi la ha in casa e chi no', () => {
    const portions = [
      { recipeId: 'yogurt', participantIds: ['anna', 'marco'] },
      { recipeId: 'yogurt', participantIds: ['luca'], atHome: true },
    ];
    const draft = draftFromMeal({ portions, description: 'Avanzo' }, people, 'breakfast');
    expect(draft.mode).toBe('split');
    expect(draft.atHome).toEqual({ anna: false, marco: false, luca: true });
    expect(draft.description).toBe('Avanzo');
    expect(draftToPortions(draft, people)).toEqual(portions);
  });

  it('nel modo per tutti il piatto è in casa per tutti', () => {
    const draft = { ...draftFromMeal(undefined, people, 'lunch'), shared: 'pancake', sharedAtHome: true };
    expect(draftToPortions(draft, people)).toEqual([{ recipeId: 'pancake', participantIds: ['anna', 'marco', 'luca'], atHome: true }]);
    const split = switchMode(draft, 'split', people);
    expect(split.atHome).toEqual({ anna: true, marco: true, luca: true });
  });

  it('usare il piatto di una persona per tutti copia anche "già in casa"', () => {
    const split = { ...switchMode(draftFromMeal(undefined, people, 'lunch'), 'split', people), perPerson: { anna: 'pancake', marco: 'yogurt', luca: null }, atHome: { anna: true, marco: false, luca: false } };
    const all = copyToAll(split, 'anna');
    expect(all).toMatchObject({ mode: 'shared', shared: 'pancake', sharedAtHome: true });
  });
});
