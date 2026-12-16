import { Link } from 'react-router-dom';
import type { Participant, Weekday } from '@diet-app/nutrition';
import { AllowedDaysMatrix } from '@/components/allowed-days-matrix';
import styles from './RecipeDetail.module.css';

export interface RecipeDetailProps {
  name: string;
  meals: readonly string[];
  ingredients: readonly { name: string; quantity: string; aisle: string }[];
  notes: string;
  participants: readonly Participant[];
  excludedDays: Readonly<Record<string, readonly Weekday[]>>;
  editTo: string;
  /** Collegamento "indietro" sui telefoni, dove elenco e dettaglio non stanno insieme. */
  backTo?: string;
  onToggleDay: (participantId: string, weekday: Weekday) => void;
  onSetAllDays: (participantId: string, allowed: boolean) => void;
  onDelete: () => void;
}

/** Scheda di una ricetta: ingredienti per porzione, preparazione e giorni ammessi. */
export function RecipeDetail(props: RecipeDetailProps) {
  return (
    <section aria-labelledby="recipe-title" className={`card ${styles.detail}`}>
      {props.backTo && (
        <Link to={props.backTo} className={`btnLink ${styles.back}`}>
          ← Tutte le ricette
        </Link>
      )}
      <div className={styles.head}>
        <div className={styles.titles}>
          <h2 id="recipe-title" className={styles.title}>
            {props.name}
          </h2>
          <ul className={styles.tags} aria-label="Pasti">
            {props.meals.map((meal) => (
              <li key={meal} className={styles.tag}>
                {meal}
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.actions}>
          <Link to={props.editTo} className="btn">
            Modifica
          </Link>
          <button type="button" className="btn btnDanger" onClick={props.onDelete}>
            Elimina
          </button>
        </div>
      </div>

      <div className={styles.block}>
        <h3 className={styles.subtitle}>
          Ingredienti <span className={styles.per}>· per una porzione</span>
        </h3>
        {props.ingredients.length === 0 ? (
          <p className="hint">Nessun ingrediente.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Ingrediente</th>
                <th scope="col" className={styles.aisle}>
                  Reparto
                </th>
                <th scope="col" className={styles.quantity}>
                  Quantità
                </th>
              </tr>
            </thead>
            <tbody>
              {props.ingredients.map((ingredient, index) => (
                <tr key={`${ingredient.name}-${index}`}>
                  <td>{ingredient.name}</td>
                  <td className={styles.aisle}>{ingredient.aisle}</td>
                  <td className={styles.quantity}>{ingredient.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {props.notes && (
        <div className={styles.block}>
          <h3 className={styles.subtitle}>Preparazione</h3>
          <p className={styles.notes}>{props.notes}</p>
        </div>
      )}

      <div className={styles.block}>
        <h3 className={styles.subtitle}>Giorni ammessi</h3>
        <p className="hint">Tocca un giorno per ammetterlo o escluderlo. Nella pianificazione la ricetta si può scegliere solo nei giorni ammessi per chi la mangia.</p>
        {props.participants.length === 0 ? (
          <p className="hint">Aggiungi i partecipanti per scegliere i giorni.</p>
        ) : (
          <AllowedDaysMatrix participants={props.participants} excludedDays={props.excludedDays} onToggle={props.onToggleDay} onSetAll={props.onSetAllDays} />
        )}
      </div>
    </section>
  );
}
