import { Link } from 'react-router-dom';
import type { Tone } from '../../lib/week-illustration';
import { WeekIllustration } from '../week-illustration';
import styles from './Hero.module.css';

export interface HeroProps {
  /** Destinazione del pulsante principale. */
  startTo: string;
  /** Ancora della sezione "Come funziona". */
  howItWorksHref: string;
  illustrationTones: readonly Tone[];
}

/** Apertura della landing: titolo, presentazione e inviti all'azione. */
export function Hero({ startTo, howItWorksHref, illustrationTones }: HeroProps) {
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
            <Link to={startTo} className={styles.primary}>
              Inizia a pianificare
            </Link>
            <a href={howItWorksHref} className={styles.secondary}>
              Scopri come funziona
            </a>
          </div>
        </div>
        <div className={styles.art}>
          <WeekIllustration tones={illustrationTones} />
        </div>
      </div>
    </section>
  );
}
