import { Link } from 'react-router-dom';
import { Dialog } from '@/components/dialog';
import styles from './RecipePicker.module.css';

export interface PickerRecipe {
  id: string;
  name: string;
  /** Ingredienti principali, già uniti in una riga. */
  ingredients: string;
  /** Quando è stata pianificata l'ultima volta ("Ieri"), se di recente. */
  last?: string;
}

export interface RecipePickerProps {
  eyebrow: string;
  title: string;
  query: string;
  available: readonly PickerRecipe[];
  selectedId: string | null;
  unavailable: readonly { id: string; name: string; reason: string }[];
  newRecipeTo: string;
  onQueryChange: (query: string) => void;
  onPick: (recipeId: string) => void;
  onBack: () => void;
}

/** Elenco delle ricette ammesse per un piatto, con ricerca e motivo delle escluse. */
export function RecipePicker(props: RecipePickerProps) {
  return (
    <Dialog
      eyebrow={props.eyebrow}
      title={props.title}
      onClose={props.onBack}
      leading={
        <button type="button" className={styles.back} aria-label="Torna al pasto" onClick={props.onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
      }
      footer={
        <Link to={props.newRecipeTo} className={`btnLink ${styles.create}`}>
          + Crea una nuova ricetta
        </Link>
      }
    >
      <label className="field">
        Cerca
        <input type="search" className="input" placeholder="Nome o ingrediente" value={props.query} onChange={(e) => props.onQueryChange(e.target.value)} />
      </label>

      <section aria-label="Ricette ammesse" className={styles.section}>
        <p className={styles.count}>Ammesse · {props.available.length}</p>
        {props.available.length === 0 ? (
          <p className={styles.none}>Nessuna ricetta ammessa trovata.</p>
        ) : (
          <ul className={styles.list}>
            {props.available.map((recipe) => {
              const selected = recipe.id === props.selectedId;
              return (
                <li key={recipe.id}>
                  <button type="button" aria-pressed={selected} className={styles.option} onClick={() => props.onPick(recipe.id)}>
                    <span className={styles.dot} aria-hidden="true">
                      {selected ? '✓' : ''}
                    </span>
                    <span className={styles.text}>
                      <span className={styles.name}>{recipe.name}</span>
                      <span className={styles.ingredients}>{recipe.ingredients}</span>
                    </span>
                    {recipe.last && <span className={styles.last}>{recipe.last}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {props.unavailable.length > 0 && (
        <details className={styles.unavailable}>
          <summary>Non disponibili ({props.unavailable.length})</summary>
          <ul className={styles.blocked}>
            {props.unavailable.map((recipe) => (
              <li key={recipe.id}>
                <span>{recipe.name}</span>
                <span className={styles.reason}>{recipe.reason}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Dialog>
  );
}
