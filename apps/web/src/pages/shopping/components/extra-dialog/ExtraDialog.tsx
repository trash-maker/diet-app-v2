import { AISLES, AISLE_LABELS, UNITS, UNIT_LABELS, type Aisle, type Unit } from '@diet-app/nutrition';
import { Dialog } from '@/components/dialog';
import styles from './ExtraDialog.module.css';

export interface ExtraDialogProps {
  /** Riga sopra il titolo, es. "Spesa · 14 – 20 dicembre". */
  eyebrow: string;
  name: string;
  quantity: string;
  unit: Unit;
  aisle: Aisle;
  nameError?: string;
  quantityError?: string;
  /** Nomi degli ingredienti delle ricette, proposti mentre si scrive. */
  suggestions: readonly string[];
  onNameChange: (name: string) => void;
  onQuantityChange: (quantity: string) => void;
  onUnitChange: (unit: Unit) => void;
  onAisleChange: (aisle: Aisle) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Finestra per aggiungere alla spesa un prodotto che non viene dai pasti. */
export function ExtraDialog(props: ExtraDialogProps) {
  const isQb = props.unit === 'qb';
  return (
    <Dialog
      title="Aggiungi un prodotto"
      eyebrow={props.eyebrow}
      onClose={props.onClose}
      onSubmit={props.onSubmit}
      footer={
        <>
          <button type="button" className="btn" onClick={props.onClose}>
            Annulla
          </button>
          <button type="submit" className="btn btnPrimary">
            Aggiungi alla lista
          </button>
        </>
      }
    >
      <div className="field">
        <label htmlFor="extra-name">Prodotto</label>
        <input
          id="extra-name"
          className="input"
          value={props.name}
          placeholder="Es. Caffè"
          list="extra-suggestions"
          autoComplete="off"
          aria-invalid={props.nameError ? true : undefined}
          aria-describedby={props.nameError ? 'extra-name-error' : 'extra-name-hint'}
          onChange={(e) => props.onNameChange(e.target.value)}
        />
        <datalist id="extra-suggestions">
          {props.suggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {props.nameError ? (
          <span id="extra-name-error" role="alert" className="error">
            {props.nameError}
          </span>
        ) : (
          <span id="extra-name-hint" className="hint">
            Scegliendo un ingrediente delle ricette, unità e reparto si compilano da soli.
          </span>
        )}
      </div>

      <div className={styles.row}>
        <label className="field">
          Quantità
          <input
            className="input"
            inputMode="decimal"
            value={isQb ? '' : props.quantity}
            placeholder={isQb ? '—' : 'Es. 250'}
            disabled={isQb}
            aria-invalid={props.quantityError ? true : undefined}
            aria-describedby={props.quantityError ? 'extra-quantity-error' : undefined}
            onChange={(e) => props.onQuantityChange(e.target.value)}
          />
        </label>
        <label className="field">
          Unità
          <select className="input" value={props.unit} onChange={(e) => props.onUnitChange(e.target.value as Unit)}>
            {UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {UNIT_LABELS[unit]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {props.quantityError && !isQb && (
        <span id="extra-quantity-error" role="alert" className="error">
          {props.quantityError}
        </span>
      )}

      <label className="field">
        Reparto
        <select className="input" value={props.aisle} onChange={(e) => props.onAisleChange(e.target.value as Aisle)}>
          {AISLES.map((aisle) => (
            <option key={aisle} value={aisle}>
              {AISLE_LABELS[aisle]}
            </option>
          ))}
        </select>
      </label>

      <p className="hint">Vale solo per questa settimana. Con “q.b.” la quantità non serve.</p>
    </Dialog>
  );
}
