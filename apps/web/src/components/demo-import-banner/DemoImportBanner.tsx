import styles from './DemoImportBanner.module.css';

export interface DemoImportBannerProps {
  /** Cosa c'è nella demo, es. "3 persone, 13 ricette e 7 giorni pianificati". */
  summary: string;
  onAccept: () => void;
  onDismiss: () => void;
}

/** Invito a portare nell'account i dati della demo di questo dispositivo. */
export function DemoImportBanner({ summary, onAccept, onDismiss }: DemoImportBannerProps) {
  return (
    <section className={styles.banner} aria-labelledby="demo-import-title">
      <div className={styles.text}>
        <h2 id="demo-import-title" className={styles.title}>
          Porti i dati della demo nel tuo account?
        </h2>
        <p className={styles.detail}>
          Su questo dispositivo la demo ha {summary}. Li aggiungiamo all’account senza toccare quello che c’è già.
        </p>
      </div>
      <div className={styles.actions}>
        <button type="button" className="btn btnPrimary" onClick={onAccept}>
          Aggiungi all’account
        </button>
        <button type="button" className="btn" onClick={onDismiss}>
          No, grazie
        </button>
      </div>
    </section>
  );
}
