import { PersonBadge } from '@/components/person-badge';
import type { PortionView } from '../../lib/view-model';
import styles from './PortionList.module.css';

export interface PortionListProps {
  portions: readonly PortionView[];
  /** compact: casella della tabella; row: riga dell'agenda; large: scheda del giorno. */
  size?: 'compact' | 'row' | 'large';
}

/** Piatti di un pasto: nome della ricetta e iniziali di chi lo mangia. */
export function PortionList({ portions, size = 'compact' }: PortionListProps) {
  return (
    <ul className={`${styles.list} ${styles[size]}`}>
      {portions.map((portion) => (
        <li key={portion.key} className={styles.item}>
          <span className={styles.name}>{portion.recipeName}</span>
          <span className={styles.people}>
            {portion.people.map((person) => (
              <PersonBadge key={person.id} name={person.name} tone={person.tone} size={size === 'large' ? 'md' : 'sm'} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
