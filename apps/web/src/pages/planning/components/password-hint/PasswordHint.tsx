import { Link } from 'react-router-dom';
import styles from './PasswordHint.module.css';

export interface PasswordHintProps {
  /** Percorso della pagina per impostare la password. */
  to: string;
  onClose: () => void;
}

/** Dopo un accesso con il link: propone di impostare una password. */
export function PasswordHint({ to, onClose }: PasswordHintProps) {
  return (
    <section className={styles.hint} aria-labelledby="password-hint-title">
      <div className={styles.text}>
        <h2 id="password-hint-title" className={styles.title}>
          Entra più in fretta la prossima volta
        </h2>
        <p className={styles.detail}>Imposta una password: accedi subito, su ogni dispositivo, senza aspettare il link via email.</p>
      </div>
      <div className={styles.actions}>
        <Link to={to} className="btn btnPrimary">
          Imposta password
        </Link>
        <button type="button" className={`btn btnLink ${styles.close}`} onClick={onClose}>
          Non ora
        </button>
      </div>
    </section>
  );
}
