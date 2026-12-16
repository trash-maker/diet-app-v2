import { MEAL_SLOTS, MEAL_SLOT_LABELS, TONES, TONE_LABELS, type MealSlot, type Tone } from '@diet-app/nutrition';
import { Dialog } from '@/components/dialog';
import { PersonBadge } from '@/components/person-badge';
import styles from './ParticipantDialog.module.css';

export interface ParticipantDialogProps {
  mode: 'new' | 'edit';
  name: string;
  tone: Tone;
  usualSlots: readonly MealSlot[];
  nameError?: string;
  /** Solo per una persona nuova: da dove prendere le ricette ammesse. */
  recipesSource: string;
  sourceOptions: readonly { value: string; label: string }[];
  sourceHint: string;
  /** Nel modo modifica: vero dopo il primo clic su "Rimuovi". */
  confirmingRemove: boolean;
  onNameChange: (name: string) => void;
  onToneChange: (tone: Tone) => void;
  onToggleSlot: (slot: MealSlot) => void;
  onRecipesSourceChange: (value: string) => void;
  onRemove: () => void;
  onSave: () => void;
  onClose: () => void;
}

/** Finestra per aggiungere o modificare una persona. */
export function ParticipantDialog(props: ParticipantDialogProps) {
  const isNew = props.mode === 'new';
  return (
    <Dialog
      title={isNew ? 'Nuovo partecipante' : 'Modifica partecipante'}
      leading={<PersonBadge name={props.name || '?'} tone={props.tone} size="md" decorative />}
      onClose={props.onClose}
      onSubmit={props.onSave}
      footer={
        <>
          <button type="button" className="btn" onClick={props.onClose}>
            Annulla
          </button>
          <button type="submit" className="btn btnPrimary">
            {isNew ? 'Aggiungi' : 'Salva'}
          </button>
        </>
      }
    >
      <label className="field">
        Nome
        <input
          className="input"
          value={props.name}
          placeholder="Es. Giulia"
          aria-invalid={props.nameError ? true : undefined}
          aria-describedby={props.nameError ? 'participant-name-error' : undefined}
          onChange={(e) => props.onNameChange(e.target.value)}
        />
        {props.nameError && (
          <span id="participant-name-error" role="alert" className="error">
            {props.nameError}
          </span>
        )}
      </label>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Colore</legend>
        <div role="radiogroup" aria-label="Colore" className={styles.tones}>
          {TONES.map((tone) => (
            <button
              key={tone}
              type="button"
              role="radio"
              aria-checked={props.tone === tone}
              aria-label={TONE_LABELS[tone]}
              className={`${styles.tone} ${styles[tone]}`}
              onClick={() => props.onToneChange(tone)}
            >
              {props.tone === tone ? (props.name.trim().charAt(0).toLocaleUpperCase('it') || '✓') : ''}
            </button>
          ))}
        </div>
        <p className="hint">Con l’iniziale identifica la persona nella pianificazione.</p>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Pasti che fa di solito</legend>
        <p className="hint">Quando pianifichi un pasto nuovo la persona è inclusa solo in questi. Puoi sempre cambiarlo pasto per pasto.</p>
        <div className={styles.slots}>
          {MEAL_SLOTS.map((slot) => (
            <label key={slot} className={styles.slot}>
              <input type="checkbox" className="checkbox" checked={props.usualSlots.includes(slot)} onChange={() => props.onToggleSlot(slot)} />
              {MEAL_SLOT_LABELS[slot]}
            </label>
          ))}
        </div>
      </fieldset>

      {isNew ? (
        <label className="field">
          Ricette ammesse
          <select className="input" value={props.recipesSource} onChange={(e) => props.onRecipesSourceChange(e.target.value)}>
            {props.sourceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="hint">{props.sourceHint}</span>
        </label>
      ) : (
        <div className={styles.danger}>
          <p>
            {props.confirmingRemove
              ? `Confermi? ${props.name} sparisce anche dai pasti già pianificati.`
              : `Rimuovendo ${props.name} spariscono i suoi piatti dalla pianificazione.`}
          </p>
          <button type="button" className="btn btnDanger" onClick={props.onRemove}>
            {props.confirmingRemove ? 'Sì, rimuovi' : 'Rimuovi'}
          </button>
        </div>
      )}
    </Dialog>
  );
}
