import { Link } from 'react-router-dom';
import styles from './AtHomeList.module.css';

export interface AtHomeListItem {
  key: string;
  /** "Lun 14 · Pranzo". */
  when: string;
  /** "Pasta e ceci", oppure "Luca: Pasta e ceci" se nel pasto ci sono altri piatti. */
  dish: string;
  /** Giorno da aprire nella pianificazione. */
  to: string;
}

export interface AtHomeListProps {
  items: readonly AtHomeListItem[];
}

const summary = (count: number) => (count === 1 ? '1 piatto già in casa non è contato' : `${count} piatti già in casa non sono contati`);

/** Piatti esclusi dalla lista perché già in casa: apribile, per capire il totale. */
export function AtHomeList({ items }: AtHomeListProps) {
  return (
    <details className={styles.box}>
      <summary className={styles.summary}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11l9-7 9 7" />
          <path d="M5 10v10h14V10" />
          <path d="M10 20v-6h4v6" />
        </svg>
        <span className={styles.title}>{summary(items.length)}</span>
        <svg className={styles.chevron} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.key} className={styles.item}>
            <span className={styles.text}>
              <span className={styles.when}>{item.when}</span>
              <span>{item.dish}</span>
            </span>
            <Link to={item.to} className={styles.open} aria-label={`Apri ${item.when}: ${item.dish}`}>
              Apri
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
