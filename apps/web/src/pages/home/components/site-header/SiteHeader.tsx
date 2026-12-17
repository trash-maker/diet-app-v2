import { Link } from 'react-router-dom';
import { ThemeToggle, type ThemeOption } from '@/components/theme-toggle';
import styles from './SiteHeader.module.css';

export interface SiteHeaderLink {
  href: string;
  label: string;
}

export interface SiteHeaderProps {
  /** Collegamenti alle sezioni della pagina (nascosti sui telefoni). */
  links: readonly SiteHeaderLink[];
  /** Testo del pulsante verso l'app, es. "Prova la demo". */
  appLabel: string;
  onApp: () => void;
  /** Se presente, mostra "Accedi" verso questa pagina. */
  loginTo?: string;
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
}

/** Barra in alto della landing: logo, sezioni, tema e accesso all'app. */
export function SiteHeader({ links, appLabel, onApp, loginTo, theme, onThemeChange }: SiteHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href="#" className={styles.brand}>
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="17" r="12" className={styles.logoFruit} />
            <path d="M16 5c2-3 6-3 7-2-1 3-4 4-7 4" className={styles.logoLeaf} />
          </svg>
          <span>Diet App</span>
        </a>
        <nav aria-label="Sezioni della pagina" className={styles.nav}>
          {links.map((link) => (
            <a key={link.href} href={link.href} className={styles.navLink}>
              {link.label}
            </a>
          ))}
        </nav>
        <ThemeToggle value={theme} onChange={onThemeChange} />
        {loginTo && (
          <Link to={loginTo} className={styles.loginLink}>
            Accedi
          </Link>
        )}
        <button type="button" className={styles.appLink} onClick={onApp}>
          {appLabel}
        </button>
      </div>
    </header>
  );
}
