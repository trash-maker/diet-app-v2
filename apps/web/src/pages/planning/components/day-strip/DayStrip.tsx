import type { IsoDate } from '@diet-app/nutrition';
import styles from './DayStrip.module.css';

export interface DayStripDay {
  date: IsoDate;
  /** "Mer". */
  short: string;
  number: number;
  longLabel: string;
  isToday: boolean;
  /** Vero se il giorno ha almeno un pasto pianificato. */
  planned: boolean;
}

export interface DayStripProps {
  days: readonly DayStripDay[];
  selected: IsoDate;
  onSelect: (date: IsoDate) => void;
}

/** I sette giorni della settimana come pulsanti: uno è quello aperto. */
export function DayStrip({ days, selected, onSelect }: DayStripProps) {
  return (
    <div role="group" aria-label="Giorno" className={styles.strip}>
      {days.map((day) => (
        <button
          key={day.date}
          type="button"
          aria-pressed={day.date === selected}
          aria-label={`${day.longLabel}${day.isToday ? ', oggi' : ''}${day.planned ? '' : ', niente pianificato'}`}
          className={`${styles.day} ${day.isToday ? styles.today : ''}`}
          onClick={() => onSelect(day.date)}
        >
          <span className={styles.short}>{day.short}</span>
          <span className={styles.number}>{day.number}</span>
          <span className={`${styles.dot} ${day.planned ? styles.planned : ''}`} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
