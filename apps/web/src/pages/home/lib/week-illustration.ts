/** Intensità di una casella dell'illustrazione: 0 = vuota, 4 = piena. */
export type Tone = 0 | 1 | 2 | 3 | 4;

const PATTERN: readonly Tone[] = [2, 3, 0, 4, 1, 0, 4];

/**
 * Caselle dell'illustrazione decorativa della settimana: `days` colonne per `meals` righe,
 * con un motivo fisso (sempre uguale, così la pagina non cambia a ogni visita).
 */
export function weekIllustrationTones(days = 7, meals = 5): Tone[] {
  return Array.from({ length: days * meals }, (_, i) => PATTERN[(i * 3 + Math.floor(i / 5)) % PATTERN.length] ?? 0);
}
