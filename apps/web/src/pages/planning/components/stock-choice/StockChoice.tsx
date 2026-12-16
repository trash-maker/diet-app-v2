import styles from './StockChoice.module.css';

export interface StockChoiceProps {
  /** Nome del gruppo per i lettori di schermo, es. "Ingredienti per Anna". */
  label: string;
  atHome: boolean;
  onChange: (atHome: boolean) => void;
}

/** Scelta tra comprare gli ingredienti di un piatto o averli già in casa. */
export function StockChoice({ label, atHome, onChange }: StockChoiceProps) {
  return (
    <div role="radiogroup" aria-label={label} className={styles.choice}>
      <button type="button" role="radio" aria-checked={!atHome} className={styles.option} onClick={() => onChange(false)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" />
          <circle cx="10" cy="20" r="1" />
          <circle cx="17" cy="20" r="1" />
        </svg>
        Da comprare
      </button>
      <button type="button" role="radio" aria-checked={atHome} className={styles.option} onClick={() => onChange(true)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11l9-7 9 7" />
          <path d="M5 10v10h14V10" />
          <path d="M10 20v-6h4v6" />
        </svg>
        Già in casa
      </button>
    </div>
  );
}
