import { Link } from 'react-router-dom';
import type { SyncTone } from '@/lib/sync-status';
import styles from './AccountBar.module.css';

export interface AccountBarProps {
  email: string;
  /** Stato della sincronizzazione, es. "Sincronizzato" o "Offline · 2 modifiche da inviare". */
  status: string;
  tone: SyncTone;
  /** Se presente, mostra "Riprova". */
  onRetry?: () => void;
  /** Percorso della pagina della famiglia (membri e inviti). */
  familyTo: string;
  /** Percorso della pagina per impostare o cambiare la password. */
  passwordTo: string;
  onSignOut: () => void;
}

/** Striscia in cima all'app con l'account: chi è collegato e come va la sincronizzazione. */
export function AccountBar({ email, status, tone, onRetry, familyTo, passwordTo, onSignOut }: AccountBarProps) {
  return (
    <aside className={styles.bar} aria-label="Account">
      <p className={styles.text}>
        <span className={`${styles.dot} ${styles[tone]}`} aria-hidden="true" />
        <span role="status" className={styles.status}>
          {status}
        </span>
        <span className={styles.email}>{email}</span>
      </p>
      <div className={styles.actions}>
        {onRetry && (
          <button type="button" className={styles.action} onClick={onRetry}>
            Riprova
          </button>
        )}
        <Link to={familyTo} className={styles.action}>
          Famiglia
        </Link>
        <Link to={passwordTo} className={styles.action}>
          Password
        </Link>
        <button type="button" className={styles.action} onClick={onSignOut}>
          Esci
        </button>
      </div>
    </aside>
  );
}
