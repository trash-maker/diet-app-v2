import type { Participant, Weekday } from '@diet-app/nutrition';
import { WEEKDAYS } from '@diet-app/nutrition';
import { PersonBadge } from '@/components/person-badge';
import { WEEKDAY_LONG, WEEKDAY_SHORT } from '@/lib/dates';
import styles from './AllowedDaysMatrix.module.css';

export interface AllowedDaysMatrixProps {
  participants: readonly Participant[];
  /** Per persona, i giorni esclusi. */
  excludedDays: Readonly<Record<string, readonly Weekday[]>>;
  onToggle: (participantId: string, weekday: Weekday) => void;
  onSetAll: (participantId: string, allowed: boolean) => void;
}

/** Griglia persona × giorno con cui si ammette o si esclude una ricetta. */
export function AllowedDaysMatrix({ participants, excludedDays, onToggle, onSetAll }: AllowedDaysMatrixProps) {
  return (
    <ul className={styles.list}>
      {participants.map((person) => {
        const excluded = excludedDays[person.id] ?? [];
        return (
          <li key={person.id} className={styles.row}>
            <span className={styles.person}>
              <PersonBadge name={person.name} tone={person.tone} size="sm" decorative />
              {person.name}
            </span>
            <div role="group" aria-label={`Giorni ammessi per ${person.name}`} className={styles.days}>
              {WEEKDAYS.map((day) => {
                const allowed = !excluded.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={allowed}
                    aria-label={`${WEEKDAY_LONG[day]}: ${allowed ? 'ammessa' : 'non ammessa'}`}
                    className={`${styles.day} ${allowed ? styles.on : ''}`}
                    onClick={() => onToggle(person.id, day)}
                  >
                    <span className={styles.dayName} aria-hidden="true">
                      {WEEKDAY_SHORT[day]}
                    </span>
                    <span aria-hidden="true">{allowed ? '✓' : '–'}</span>
                  </button>
                );
              })}
            </div>
            <span className={styles.quick}>
              <button type="button" className="btnLink" onClick={() => onSetAll(person.id, true)} aria-label={`Ammetti tutti i giorni per ${person.name}`}>
                Tutti
              </button>
              <button type="button" className={`btnLink ${styles.none}`} onClick={() => onSetAll(person.id, false)} aria-label={`Escludi tutti i giorni per ${person.name}`}>
                Nessuno
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
