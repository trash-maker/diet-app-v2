import styles from './AisleGroup.module.css';

export interface AisleItem {
  key: string;
  name: string;
  /** Quantità già formattata ("1,5 kg"). */
  quantity: string;
  /** Ricette che lo usano, già unite. */
  recipes: string;
  taken: boolean;
}

export interface AisleGroupProps {
  title: string;
  items: readonly AisleItem[];
  /** Prodotti ancora da prendere nel reparto. */
  remaining: number;
  onToggle: (key: string) => void;
}

/** Un reparto della lista della spesa: prodotti da spuntare. */
export function AisleGroup({ title, items, remaining, onToggle }: AisleGroupProps) {
  return (
    <section className={`card ${styles.group}`} aria-label={title}>
      <header className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.remaining}>{remaining === 0 ? 'Tutto preso' : `${remaining} da prendere`}</span>
      </header>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.key}>
            <label className={`${styles.item} ${item.taken ? styles.taken : ''}`}>
              <input type="checkbox" className="checkbox" checked={item.taken} onChange={() => onToggle(item.key)} />
              <span className={styles.text}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.recipes}>{item.recipes}</span>
              </span>
              <span className={styles.quantity}>{item.quantity}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
