import { Link } from 'react-router-dom';
import styles from './CtaBanner.module.css';

export interface CtaBannerProps {
  /** Destinazione del pulsante. */
  to: string;
}

/** Invito finale a iniziare la pianificazione. */
export function CtaBanner({ to }: CtaBannerProps) {
  return (
    <section className={styles.section} aria-labelledby="invito-title">
      <div className={styles.banner}>
        <div className={styles.text}>
          <h2 id="invito-title" className={styles.title}>
            Pianifica la prossima settimana
          </h2>
          <p className={styles.lead}>Aggiungi i partecipanti e le prime ricette: il resto viene da sé.</p>
        </div>
        <Link to={to} className={styles.action}>
          Inizia a pianificare
        </Link>
      </div>
    </section>
  );
}
