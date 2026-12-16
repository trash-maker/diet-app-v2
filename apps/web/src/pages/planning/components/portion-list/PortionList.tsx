import { PersonBadge } from '@/components/person-badge';
import type { PortionView } from '../../lib/view-model';
import { AtHomeBadge } from '../at-home-badge';
import styles from './PortionList.module.css';

export interface PortionListProps {
  portions: readonly PortionView[];
  /** Descrizione del pasto, sotto i piatti. */
  description?: string;
  /** compact: casella della tabella; row: riga dell'agenda; large: scheda del giorno. */
  size?: 'compact' | 'row' | 'large';
}

/** Piatti di un pasto: nome della ricetta, "In casa" se serve e iniziali di chi lo mangia. */
export function PortionList({ portions, description, size = 'compact' }: PortionListProps) {
  return (
    <div className={`${styles.meal} ${styles[size]}`}>
      {portions.length > 0 && (
        <ul className={styles.list}>
          {portions.map((portion) => (
            <li key={portion.key} className={styles.item}>
              <span className={styles.label}>
                <span className={styles.name}>{portion.recipeName}</span>
                {portion.atHome && <AtHomeBadge compact={size === 'compact'} />}
              </span>
              <span className={styles.people}>
                {portion.people.map((person) => (
                  <PersonBadge key={person.id} name={person.name} tone={person.tone} size={size === 'large' ? 'md' : 'sm'} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      {description && <p className={styles.description}>{description}</p>}
    </div>
  );
}
