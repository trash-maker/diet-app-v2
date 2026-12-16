import styles from './ShoppingProgress.module.css';

export interface ShoppingProgressProps {
  taken: number;
  total: number;
  hideTaken: boolean;
  onHideTakenChange: (hide: boolean) => void;
  onReset: () => void;
}

/** Quanti prodotti sono già nel carrello, con i comandi della lista. */
export function ShoppingProgress({ taken, total, hideTaken, onHideTakenChange, onReset }: ShoppingProgressProps) {
  return (
    <section className={`card ${styles.progress}`} aria-label="Avanzamento della spesa">
      <div className={styles.count}>
        <p className={styles.label}>
          {taken} di {total} prodotti presi
        </p>
        <progress className={styles.bar} max={total} value={taken} aria-label="Prodotti presi" />
      </div>
      <label className={styles.hide}>
        <input type="checkbox" className="checkbox" checked={hideTaken} onChange={(e) => onHideTakenChange(e.target.checked)} />
        Nascondi i prodotti presi
      </label>
      <button type="button" className="btn" onClick={onReset} disabled={taken === 0}>
        Ricomincia
      </button>
    </section>
  );
}
