import type { Tone } from '../../lib/week-illustration';
import styles from './WeekIllustration.module.css';

export interface WeekIllustrationProps {
  /** Intensità di ogni casella, riga per riga (7 colonne). */
  tones: readonly Tone[];
}

const TONE_CLASS: Record<Tone, string | undefined> = {
  0: styles.tone0,
  1: styles.tone1,
  2: styles.tone2,
  3: styles.tone3,
  4: styles.tone4,
};

/** Illustrazione decorativa di una settimana pianificata: giorni in colonna, pasti in riga. */
export function WeekIllustration({ tones }: WeekIllustrationProps) {
  return (
    <div className={styles.grid} aria-hidden="true">
      {tones.map((tone, i) => (
        <span key={i} className={`${styles.cell} ${TONE_CLASS[tone] ?? ''}`} />
      ))}
    </div>
  );
}
