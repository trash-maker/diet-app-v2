import { Link } from 'react-router-dom';
import styles from './ViewTabs.module.css';

export interface ViewTab {
  to: string;
  label: string;
  /** Etichetta più corta per gli schermi stretti. */
  shortLabel?: string;
  current: boolean;
}

export interface ViewTabsProps {
  label: string;
  tabs: readonly ViewTab[];
}

/** Viste della stessa settimana (pianificazione, giorno, spesa) come schede segmentate. */
export function ViewTabs({ label, tabs }: ViewTabsProps) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <Link key={tab.label} to={tab.to} aria-current={tab.current ? 'page' : undefined} className={`${styles.tab} ${tab.current ? styles.current : ''}`}>
          <span className={tab.shortLabel ? styles.long : undefined}>{tab.label}</span>
          {tab.shortLabel && (
            <span className={styles.short} aria-hidden="true">
              {tab.shortLabel}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
