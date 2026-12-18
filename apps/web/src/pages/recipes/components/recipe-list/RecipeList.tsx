import { Link } from 'react-router-dom';
import type { MealSlot, TextRange } from '@diet-app/nutrition';
import { Highlight } from '@/components/highlight';
import styles from './RecipeList.module.css';

export interface RecipeListItem {
  id: string;
  name: string;
  /** Parte del nome trovata dalla ricerca. */
  nameRange?: TextRange;
  /** Pasti, già uniti ("Pranzo · Cena"). */
  meals: string;
  /** Ingrediente che contiene la parola cercata, quando non è nel nome. */
  ingredient?: { name: string; range: TextRange };
}

export interface RecipeListProps {
  query: string;
  slot: MealSlot | null;
  slotOptions: readonly { slot: MealSlot; label: string }[];
  items: readonly RecipeListItem[];
  selectedId: string | null;
  /** Dove si crea una ricetta col nome cercato, quando la ricerca non trova nulla. */
  createTo?: string;
  onQueryChange: (query: string) => void;
  onSlotChange: (slot: MealSlot | null) => void;
  onSelect: (id: string) => void;
}

const countLabel = (count: number) => (count === 1 ? '1 ricetta' : `${count} ricette`);

/** Elenco delle ricette con ricerca e filtro per pasto. */
export function RecipeList(props: RecipeListProps) {
  const filters = [{ slot: null, label: 'Tutti' }, ...props.slotOptions];
  const query = props.query.trim();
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
      <p role="status" className={styles.count}>
        {query && props.items.length > 0 && (
          <>
            <strong>{countLabel(props.items.length)}</strong> con “{query}”
          </>
        )}
        {query && props.items.length === 0 && <span className="srOnly">Nessuna ricetta trovata</span>}
      </p>
      {props.items.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.none}>{query ? `Nessuna ricetta con “${query}”.` : 'Nessuna ricetta trovata.'}</p>
          {query && props.createTo && (
            <Link to={props.createTo} className="btn">
              + Crea “{query}”
            </Link>
          )}
        </div>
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
                <span className={styles.name}>
                  <Highlight text={item.name} range={item.nameRange} />
                </span>
                <span className={styles.meals}>
                  {item.meals || 'Nessun pasto'}
                  {item.ingredient && (
                    <>
                      {' · ingredienti: '}
                      <Highlight text={item.ingredient.name} range={item.ingredient.range} />
                    </>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
