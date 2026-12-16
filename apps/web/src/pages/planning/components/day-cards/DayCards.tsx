import type { MealSlot } from '@diet-app/nutrition';
import { describeMeal, hasContent, type MealView } from '../../lib/view-model';
import { PortionList } from '../portion-list';
import styles from './DayCards.module.css';

export interface DayCardsMeal {
  slot: MealSlot;
  label: string;
  view: MealView;
}

export interface DayCardsProps {
  /** "Mercoledì 16". */
  title: string;
  meals: readonly DayCardsMeal[];
  onOpen: (slot: MealSlot) => void;
}

/** I pasti di un giorno come schede da toccare: la vista dei telefoni. */
export function DayCards({ title, meals, onOpen }: DayCardsProps) {
  return (
    <section className={styles.day} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {meals.map((meal) => (
          <li key={meal.slot}>
            <button
              type="button"
              className={`${styles.card} ${hasContent(meal.view) ? '' : styles.empty} ${meal.view.portions.length > 1 ? styles.split : ''}`}
              aria-label={`${meal.label}: ${hasContent(meal.view) ? describeMeal(meal.view) : 'aggiungi'}`}
              onClick={() => onOpen(meal.slot)}
            >
              <span className={styles.slot}>{meal.label}</span>
              {hasContent(meal.view) ? (
                <PortionList portions={meal.view.portions} description={meal.view.description} size="large" />
              ) : (
                <span className={styles.add}>+ Aggiungi un piatto</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
