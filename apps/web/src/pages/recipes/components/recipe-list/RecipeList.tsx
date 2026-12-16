import type { MealSlot } from '@diet-app/nutrition';
import styles from './RecipeList.module.css';

export interface RecipeListItem {
  id: string;
  name: string;
  /** Pasti, già uniti ("Pranzo · Cena"). */
  meals: string;
}

export interface RecipeListProps {
  query: string;
  slot: MealSlot | null;
  slotOptions: readonly { slot: MealSlot; label: string }[];
  items: readonly RecipeListItem[];
  selectedId: string | null;
  onQueryChange: (query: string) => void;
  onSlotChange: (slot: MealSlot | null) => void;
  onSelect: (id: string) => void;
}

/** Elenco delle ricette con ricerca e filtro per pasto. */
export function RecipeList(props: RecipeListProps) {
  const filters = [{ slot: null, label: 'Tutti' }, ...props.slotOptions];
  return (
    <section aria-label="Elenco delle ricette" className={`card ${styles.list}`}>
      <label className="field">
        Cerca
        <input type="search" className="input" placeholder="Nome o ingrediente" value={props.query} onChange={(e) => props.onQueryChange(e.target.value)} />
      </label>
      <div role="radiogroup" aria-label="Filtra per pasto" className={styles.filters}>
        {filters.map((filter) => (
          <button key={filter.slot ?? 'all'} type="button" role="radio" aria-checked={props.slot === filter.slot} className={`chip ${styles.chip}`} onClick={() => props.onSlotChange(filter.slot)}>
            {filter.label}
          </button>
        ))}
      </div>
      {props.items.length === 0 ? (
        <p className={styles.none}>Nessuna ricetta trovata.</p>
      ) : (
        <ul className={styles.items}>
          {props.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === props.selectedId ? 'true' : undefined}
                className={`${styles.item} ${item.id === props.selectedId ? styles.current : ''}`}
                onClick={() => props.onSelect(item.id)}
              >
                <span className={styles.name}>{item.name}</span>
                <span className={styles.meals}>{item.meals || 'Nessun pasto'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
