import styles from './DemoBanner.module.css';

export interface DemoBannerProps {
  /** Riporta la demo ai dati d'esempio. */
  onReset: () => void;
  /** Esce dalla demo e torna alla landing. */
  onLeave: () => void;
}

/** Striscia in cima all'app in modalità demo: ricorda dove stanno i dati. */
export function DemoBanner({ onReset, onLeave }: DemoBannerProps) {
  return (
    <aside className={styles.banner} aria-label="Modalità demo">
      <p className={styles.text}>
        <strong>Modalità demo</strong>
        <span className={styles.detail}> · i dati restano su questo dispositivo</span>
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.action} onClick={onReset}>
          Ripristina i dati d’esempio
        </button>
        <button type="button" className={styles.action} onClick={onLeave}>
          Esci dalla demo
        </button>
      </div>
    </aside>
  );
}
