import styles from './AtHomeBadge.module.css';

export interface AtHomeBadgeProps {
  /** Testo più corto, per le caselle strette. */
  compact?: boolean;
}

/** Etichetta dei piatti già in casa, che non entrano nella lista della spesa. */
export function AtHomeBadge({ compact = false }: AtHomeBadgeProps) {
  return (
    <span className={`${styles.badge} ${compact ? styles.compact : ''}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 11l9-7 9 7" />
        <path d="M5 10v10h14V10" />
      </svg>
      In casa
    </span>
  );
}
