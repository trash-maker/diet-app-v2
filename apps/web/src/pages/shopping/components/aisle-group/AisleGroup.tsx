import styles from './AisleGroup.module.css';

export interface AisleItem {
  key: string;
  name: string;
  /** Quantità già formattata ("1,5 kg"). */
  quantity: string;
  /** Ricette che lo usano, già unite. */
  recipes: string;
  taken: boolean;
  /** Aggiunto a mano: al posto delle ricette c'è un'etichetta e si può eliminare. */
  extra?: boolean;
}

export interface AisleGroupProps {
  title: string;
  items: readonly AisleItem[];
  /** Prodotti ancora da prendere nel reparto. */
  remaining: number;
  onToggle: (key: string) => void;
  /** Elimina un prodotto aggiunto a mano. */
  onRemove: (key: string) => void;
}

/** Un reparto della lista della spesa: prodotti da spuntare. */
export function AisleGroup({ title, items, remaining, onToggle, onRemove }: AisleGroupProps) {
  return (
    <section className={`card ${styles.group}`} aria-label={title}>
      <header className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.remaining}>{remaining === 0 ? 'Tutto preso' : `${remaining} da prendere`}</span>
      </header>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.key} className={styles.row}>
            <label className={`${styles.item} ${item.taken ? styles.taken : ''}`}>
              <input type="checkbox" className="checkbox" checked={item.taken} onChange={() => onToggle(item.key)} />
              <span className={styles.text}>
                <span className={styles.name}>{item.name}</span>
                {item.extra ? <span className={styles.badge}>Aggiunto da te</span> : <span className={styles.recipes}>{item.recipes}</span>}
              </span>
              <span className={styles.quantity}>{item.quantity}</span>
            </label>
            {item.extra && (
              <button type="button" className={styles.remove} aria-label={`Elimina ${item.name}`} title="Elimina" onClick={() => onRemove(item.key)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
