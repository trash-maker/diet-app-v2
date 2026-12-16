import type { CSSProperties } from 'react';
import type { MealSlot, Participant } from '@diet-app/nutrition';
import { PersonBadge } from '@/components/person-badge';
import type { DaySegment } from '../../lib/view-model';
import { AtHomeBadge } from '../at-home-badge';
import styles from './DayByPerson.module.css';

export interface DayByPersonRow {
  slot: MealSlot;
  label: string;
  segments: DaySegment[];
  /** Descrizione del pasto, sotto il suo nome. */
  description?: string;
}

export interface DayByPersonProps {
  participants: readonly Participant[];
  rows: readonly DayByPersonRow[];
  onOpen: (slot: MealSlot) => void;
}

const together = (segment: DaySegment, total: number) => {
  if (segment.span < 2) return null;
  if (segment.span === total) return 'Per tutti';
  return `Per ${segment.people.map((p) => p.name).join(' e ')}`;
};

/** Un giorno con una colonna per persona: chi mangia lo stesso piatto condivide la casella. */
export function DayByPerson({ participants, rows, onOpen }: DayByPersonProps) {
  const grid = { '--people': participants.length } as CSSProperties;
  return (
    <div className={`card ${styles.wrap}`}>
      <div className={styles.grid} style={grid}>
        <div className={`${styles.head} ${styles.corner}`}>Pasto</div>
        {participants.map((person) => (
          <div key={person.id} className={`${styles.head} ${styles.person}`}>
            <PersonBadge name={person.name} tone={person.tone} size="md" decorative />
            {person.name}
          </div>
        ))}
        {rows.map((row) => {
          const split = row.segments.filter((s) => s.recipeName).length > 1;
          return (
            <div key={row.slot} className={styles.row} role="group" aria-label={row.label}>
              <div className={styles.slot}>
                {row.label}
                {row.description && <span className={styles.description}>{row.description}</span>}
              </div>
              {row.segments.map((segment) => (
                <button
                  key={`${segment.key}-${segment.start}`}
                  type="button"
                  className={`${styles.meal} ${segment.recipeName ? '' : styles.skip} ${split && segment.recipeName ? styles.split : ''}`}
                  style={{ gridColumn: `${segment.start + 2} / span ${segment.span}` }}
                  aria-label={`${row.label}, ${segment.people.map((p) => p.name).join(' e ')}: ${segment.recipeName ?? 'non mangia questo pasto'}${segment.atHome ? ', già in casa' : ''}`}
                  onClick={() => onOpen(row.slot)}
                >
                  <span className={styles.label}>
                    <span className={styles.name}>{segment.recipeName ?? 'Non mangia questo pasto'}</span>
                    {segment.atHome && <AtHomeBadge />}
                  </span>
                  {segment.recipeName && together(segment, participants.length) && <span className={styles.note}>{together(segment, participants.length)}</span>}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
