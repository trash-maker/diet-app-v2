import type { MealSlot } from '@diet-app/nutrition';
import styles from './SlotPicker.module.css';

export interface SlotPickerProps {
  options: readonly { slot: MealSlot; label: string }[];
  value: readonly MealSlot[];
  error?: string;
  onToggle: (slot: MealSlot) => void;
}

/** Pasti in cui si può servire una ricetta, come pillole da accendere. */
export function SlotPicker({ options, value, error, onToggle }: SlotPickerProps) {
  return (
    <fieldset className={styles.fieldset} aria-describedby={error ? 'slots-error' : 'slots-hint'}>
      <legend className={styles.legend}>Pasti in cui si può servire</legend>
      <div className={styles.chips}>
        {options.map(({ slot, label }) => {
          const on = value.includes(slot);
          return (
            <button key={slot} type="button" aria-pressed={on} className="chip" onClick={() => onToggle(slot)}>
              <span aria-hidden="true">{on ? '✓ ' : '+ '}</span>
              {label}
            </button>
          );
        })}
      </div>
      {error ? (
        <span id="slots-error" role="alert" className="error">
          {error}
        </span>
      ) : (
        <span id="slots-hint" className="hint">
          Nella pianificazione la ricetta compare solo in questi pasti.
        </span>
      )}
    </fieldset>
  );
}
