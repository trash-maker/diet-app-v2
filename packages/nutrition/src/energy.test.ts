import { describe, expect, it } from 'vitest';
import { basalMetabolicRate } from './energy';

describe('basalMetabolicRate', () => {
  it('calcola il metabolismo basale maschile', () => {
    expect(basalMetabolicRate({ sex: 'male', ageYears: 30, weightKg: 80, heightCm: 180 })).toBe(1780);
  });

  it('calcola il metabolismo basale femminile', () => {
    expect(basalMetabolicRate({ sex: 'female', ageYears: 30, weightKg: 60, heightCm: 165 })).toBe(1320);
  });

  it('rifiuta valori non positivi', () => {
    expect(() => basalMetabolicRate({ sex: 'female', ageYears: 30, weightKg: 0, heightCm: 165 })).toThrow(RangeError);
  });
});
