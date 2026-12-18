import { Link } from 'react-router-dom';
import type { TextRange } from '@diet-app/nutrition';
import { Dialog } from '@/components/dialog';
import { Highlight } from '@/components/highlight';
import styles from './RecipePicker.module.css';

export interface PickerRecipe {
  id: string;
  name: string;
  /** Parte del nome trovata dalla ricerca. */
  nameRange?: TextRange;
  /** Ingredienti principali, già uniti in una riga. */
  ingredients: string;
  /** Parte della riga degli ingredienti trovata dalla ricerca, quando non è nel nome. */
  ingredientsRange?: TextRange;
  /** Quando è stata pianificata l'ultima volta ("Ieri"), se di recente. */
  last?: string;
}

export interface RecipePickerProps {
  eyebrow: string;
  title: string;
  query: string;
  /** Riepilogo della ricerca ("3 ricette ammesse con “pollo”"), se se ne sta facendo una. */
  status?: string;
  /** Ricette ammesse, a gruppi: usate di recente e tutte, oppure trovate nel nome e negli ingredienti. */
  groups: readonly PickerGroup[];
  selectedId: string | null;
  unavailable: readonly { id: string; name: string; reason: string }[];
  newRecipeTo: string;
  onQueryChange: (query: string) => void;
  onPick: (recipeId: string) => void;
  onBack: () => void;
}

export interface PickerGroup {
  label: string;
  recipes: readonly PickerRecipe[];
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

      <p role="status" className={styles.status}>
        {props.status}
      </p>

      {props.groups.length === 0 && <p className={styles.none}>Nessuna ricetta ammessa trovata.</p>}
      {props.groups.map((group) => (
        <section key={group.label} aria-label={group.label} className={styles.section}>
          <p className={styles.count}>{group.label}</p>
          <ul className={styles.list}>
            {group.recipes.map((recipe) => {
              const selected = recipe.id === props.selectedId;
              return (
                <li key={recipe.id}>
                  <button type="button" aria-pressed={selected} className={styles.option} onClick={() => props.onPick(recipe.id)}>
                    <span className={styles.dot} aria-hidden="true">
                      {selected ? '✓' : ''}
                    </span>
                    <span className={styles.text}>
                      <span className={styles.name}>
                        <Highlight text={recipe.name} range={recipe.nameRange} />
                      </span>
                      <span className={styles.ingredients}>
                        <Highlight text={recipe.ingredients} range={recipe.ingredientsRange} />
                      </span>
                    </span>
                    {recipe.last && <span className={styles.last}>{recipe.last}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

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
