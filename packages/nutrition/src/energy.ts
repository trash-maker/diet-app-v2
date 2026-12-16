import type { BodyProfile } from './types';

/**
 * Metabolismo basale in kcal/giorno secondo Mifflin-St Jeor.
 * Lancia un errore se i dati sono fuori da un intervallo plausibile.
 */
export function basalMetabolicRate(profile: BodyProfile): number {
  const { sex, ageYears, weightKg, heightCm } = profile;
  if (ageYears <= 0 || weightKg <= 0 || heightCm <= 0) {
    throw new RangeError('Età, peso e altezza devono essere maggiori di zero.');
  }
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}
