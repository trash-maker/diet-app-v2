import type { IsoDate, MealSlot } from '@diet-app/nutrition';
import { describeMeal, hasContent, type MealView } from '../../lib/view-model';
import { PortionList } from '../portion-list';
import styles from './WeekGrid.module.css';

export interface WeekGridDay {
  date: IsoDate;
  /** "Lun 14". */
  label: string;
  /** "Lunedì 14 dicembre", per i lettori di schermo. */
  longLabel: string;
  isToday: boolean;
}

export interface WeekGridProps {
  days: readonly WeekGridDay[];
  slots: readonly { slot: MealSlot; label: string }[];
  /** Pasti per giorno e momento della giornata. */
  cells: Readonly<Record<IsoDate, Partial<Record<MealSlot, MealView>>>>;
  onOpen: (date: IsoDate, slot: MealSlot) => void;
}

/** La settimana come tabella pasti × giorni; ogni casella apre il pasto. */
export function WeekGrid({ days, slots, cells, onOpen }: WeekGridProps) {
  return (
    <div className={`card ${styles.wrap}`}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.corner}>
              Pasto
            </th>
            {days.map((day) => (
              <th key={day.date} scope="col" className={`${styles.day} ${day.isToday ? styles.today : ''}`}>
                {day.isToday ? `Oggi · ${day.label}` : day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {slots.map(({ slot, label }) => (
            <tr key={slot}>
              <th scope="row" className={styles.slot}>
                {label}
              </th>
              {days.map((day) => {
                const meal = cells[day.date]?.[slot] ?? { portions: [] };
                const empty = !hasContent(meal);
                return (
                  <td key={day.date} className={`${styles.cell} ${day.isToday ? styles.todayCell : ''}`}>
                    <button
                      type="button"
                      className={`${styles.meal} ${empty ? styles.empty : ''} ${meal.portions.length > 1 ? styles.split : ''}`}
                      aria-label={`${day.longLabel}, ${label}: ${empty ? 'aggiungi' : describeMeal(meal)}`}
                      onClick={() => onOpen(day.date, slot)}
                    >
                      {empty ? <span aria-hidden="true">+ Aggiungi</span> : <PortionList portions={meal.portions} description={meal.description} />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
