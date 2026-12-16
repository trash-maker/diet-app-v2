import type { Tone } from '@diet-app/nutrition';
import styles from './PersonBadge.module.css';

export interface PersonBadgeProps {
  name: string;
  tone: Tone;
  size?: 'sm' | 'md' | 'lg';
  /** Nasconde il nome ai lettori di schermo, quando è già scritto accanto. */
  decorative?: boolean;
}

/** Iniziale colorata che identifica una persona. */
export function PersonBadge({ name, tone, size = 'md', decorative = false }: PersonBadgeProps) {
  const initial = name.trim().charAt(0).toLocaleUpperCase('it') || '?';
  return (
    <span className={`${styles.badge} ${styles[size]} ${styles[tone]}`} title={decorative ? undefined : name} aria-hidden={decorative || undefined}>
      <span aria-hidden="true">{initial}</span>
      {!decorative && <span className="srOnly">{name}</span>}
    </span>
  );
}
