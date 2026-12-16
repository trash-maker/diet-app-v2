import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  /** Pulsanti o collegamenti per uscire dallo stato vuoto. */
  actions?: ReactNode;
}

/** Riquadro per quando non c'è ancora nulla da mostrare. */
export function EmptyState({ title, children, actions }: EmptyStateProps) {
  return (
    <section className={`card ${styles.empty}`}>
      <h2 className={styles.title}>{title}</h2>
      {children && <div className={styles.text}>{children}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </section>
  );
}
