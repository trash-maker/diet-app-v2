import { Link } from 'react-router-dom';
import type { Tone } from '../../lib/week-illustration';
import { WeekIllustration } from '../week-illustration';
import styles from './Hero.module.css';

export interface HeroProps {
  /** Testo del pulsante principale, es. "Prova la demo". */
  startLabel: string;
  onStart: () => void;
  /** Riga sotto i pulsanti, es. dove restano i dati. */
  note?: string;
  /** Se presente, aggiunge "Hai già un account? Accedi". */
  loginTo?: string;
  /** Ancora della sezione "Come funziona". */
  howItWorksHref: string;
  illustrationTones: readonly Tone[];
}

/** Apertura della landing: titolo, presentazione e inviti all'azione. */
export function Hero({ startLabel, onStart, note, loginTo, howItWorksHref, illustrationTones }: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.text}>
          <p className={styles.eyebrow}>Pianificazione dei pasti</p>
          <h1 className={styles.title}>La dieta di tutta la famiglia, pianificata in una settimana</h1>
          <p className={styles.lead}>
            Raccogli le ricette, indica per chi e in quali giorni sono ammesse, componi i cinque pasti di ogni giorno
            e porta al supermercato la lista della spesa già pronta.
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onStart}>
              {startLabel}
            </button>
            <a href={howItWorksHref} className={styles.secondary}>
              Scopri come funziona
            </a>
          </div>
          {note && <p className={styles.note}>{note}</p>}
          {loginTo && (
            <p className={styles.note}>
              Hai già un account?{' '}
              <Link to={loginTo} className={styles.login}>
                Accedi
              </Link>
            </p>
          )}
        </div>
        <div className={styles.art}>
          <WeekIllustration tones={illustrationTones} />
        </div>
      </div>
    </section>
  );
}
