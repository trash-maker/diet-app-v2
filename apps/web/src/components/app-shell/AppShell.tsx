import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle, type ThemeOption } from '@/components/theme-toggle';
import { routes } from '@/routes';
import styles from './AppShell.module.css';

export type AppSection = 'planning' | 'recipes' | 'participants';

export interface AppShellProps {
  /** Sezione evidenziata; nessuna per le pagine fuori dalla navigazione (es. Famiglia). */
  active?: AppSection;
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
  /** Vero se l'ultimo salvataggio nel browser non è riuscito. */
  saveFailed?: boolean;
  children: ReactNode;
}

const SECTIONS: { id: AppSection; label: string; to: string }[] = [
  { id: 'planning', label: 'Pianificazione', to: routes.planning },
  { id: 'recipes', label: 'Ricette', to: routes.recipes },
  { id: 'participants', label: 'Partecipanti', to: routes.participants },
];

/** Cornice delle pagine dell'app: barra con logo, sezioni e tema, poi il contenuto. */
export function AppShell({ active, theme, onThemeChange, saveFailed, children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link to={routes.home} className={styles.brand}>
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="17" r="12" className={styles.logoFruit} />
              <path d="M16 5c2-3 6-3 7-2-1 3-4 4-7 4" className={styles.logoLeaf} />
            </svg>
            <span>Diet App</span>
          </Link>
          <nav aria-label="Principale" className={styles.nav}>
            {SECTIONS.map((section) => (
              <Link
                key={section.id}
                to={section.to}
                aria-current={section.id === active ? 'page' : undefined}
                className={`${styles.navLink} ${section.id === active ? styles.navActive : ''}`}
              >
                {section.label}
              </Link>
            ))}
          </nav>
          <ThemeToggle value={theme} onChange={onThemeChange} />
        </div>
      </header>
      {saveFailed && (
        <p role="alert" className={styles.alert}>
          Il browser non ha salvato l’ultima modifica: lo spazio è pieno o il salvataggio è disattivato.
        </p>
      )}
      <main className={styles.main}>{children}</main>
    </div>
  );
}
