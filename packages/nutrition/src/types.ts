export type Sex = 'female' | 'male';

/** Dati anagrafici e fisici usati nei calcoli energetici. */
export interface BodyProfile {
  sex: Sex;
  ageYears: number;
  weightKg: number;
  heightCm: number;
}
