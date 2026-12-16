import type { IsoDate, MealSlot } from '@diet-app/nutrition';
import type { PortionView } from '../../lib/view-model';
import { PortionList } from '../portion-list';
import styles from './WeekAgenda.module.css';

export interface WeekAgendaMeal {
  slot: MealSlot;
  label: string;
  portions: PortionView[];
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
                  className={`${styles.meal} ${meal.portions.length > 1 ? styles.split : ''}`}
                  aria-label={`${day.title}, ${meal.label}: ${meal.portions.length ? meal.portions.map((p) => p.recipeName).join(', ') : 'aggiungi'}`}
                  onClick={() => onOpen(day.date, meal.slot)}
                >
                  <span className={styles.slot}>{meal.label}</span>
                  {meal.portions.length > 0 ? <PortionList portions={meal.portions} size="row" /> : <span className={styles.add}>+ Aggiungi</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
