import type { IsoDate, MealSlot } from '@diet-app/nutrition';
import { describeMeal, hasContent, type MealView } from '../../lib/view-model';
import { PortionList } from '../portion-list';
import styles from './WeekAgenda.module.css';

export interface WeekAgendaMeal {
  slot: MealSlot;
  label: string;
  view: MealView;
}

export interface WeekAgendaDay {
  date: IsoDate;
  /** "Lunedì 14". */
  title: string;
  isToday: boolean;
  meals: readonly WeekAgendaMeal[];
}

export interface WeekAgendaProps {
  days: readonly WeekAgendaDay[];
  onOpen: (date: IsoDate, slot: MealSlot) => void;
}

/** La settimana dei telefoni: i sette giorni uno sotto l'altro, un pasto per riga. */
export function WeekAgenda({ days, onOpen }: WeekAgendaProps) {
  return (
    <div className={styles.agenda}>
      {days.map((day) => (
        <section key={day.date} className={`card ${styles.day} ${day.isToday ? styles.today : ''}`} aria-label={day.title}>
          <h2 className={styles.title}>
            {day.title}
            {day.isToday && <span className={styles.badge}>Oggi</span>}
          </h2>
          <ul className={styles.meals}>
            {day.meals.map((meal) => (
              <li key={meal.slot}>
                <button
                  type="button"
                  className={`${styles.meal} ${meal.view.portions.length > 1 ? styles.split : ''}`}
                  aria-label={`${day.title}, ${meal.label}: ${hasContent(meal.view) ? describeMeal(meal.view) : 'aggiungi'}`}
                  onClick={() => onOpen(day.date, meal.slot)}
                >
                  <span className={styles.slot}>{meal.label}</span>
                  {hasContent(meal.view) ? (
                    <PortionList portions={meal.view.portions} description={meal.view.description} size="row" />
                  ) : (
                    <span className={styles.add}>+ Aggiungi</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
