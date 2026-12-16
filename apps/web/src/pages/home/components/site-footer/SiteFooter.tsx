import styles from './SiteFooter.module.css';

export interface SiteFooterProps {
  /** Testo del copyright, es. "2026 trash-maker". */
  copyright: string;
  /** Indirizzo del repository su GitHub. */
  repoUrl: string;
}

/** Piè di pagina della landing: copyright e invito a mettere una stella al progetto. */
export function SiteFooter({ copyright, repoUrl }: SiteFooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p>© {copyright}</p>
        <p className={styles.star}>
          Ti piace Diet App?{' '}
          <a href={repoUrl} target="_blank" rel="noreferrer" className={styles.starLink}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" />
            </svg>
            Metti una stella su GitHub
            <span className="srOnly"> (si apre in una nuova scheda)</span>
          </a>
        </p>
      </div>
    </footer>
  );
}
