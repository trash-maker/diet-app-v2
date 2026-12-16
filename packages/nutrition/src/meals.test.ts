import { describe, expect, it } from 'vitest';
import { MEAL_SLOTS, MEAL_SLOT_LABELS } from './meals';

describe('MEAL_SLOTS', () => {
  it('elenca i cinque pasti della giornata in ordine', () => {
    expect(MEAL_SLOTS.map((slot) => MEAL_SLOT_LABELS[slot])).toEqual([
      'Colazione',
      'Metà mattina',
      'Pranzo',
      'Pomeriggio',
      'Cena',
    ]);
  });
});
