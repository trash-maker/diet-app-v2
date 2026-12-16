import { AISLES, AISLE_LABELS, UNITS, UNIT_LABELS, type Aisle, type Unit } from '@diet-app/nutrition';
import type { IngredientDraft } from '../../lib/draft';
import styles from './IngredientRows.module.css';

export interface IngredientRowsProps {
  rows: readonly IngredientDraft[];
  /** Nomi già usati, suggeriti mentre si scrive. */
  suggestions: readonly string[];
  /** Errori per chiave di riga. */
  errors: Readonly<Record<string, string>>;
  onChange: (key: string, patch: Partial<Omit<IngredientDraft, 'key'>>) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
}

/** Righe modificabili degli ingredienti: nome, quantità, unità e reparto. */
export function IngredientRows({ rows, suggestions, errors, onChange, onAdd, onRemove }: IngredientRowsProps) {
  return (
    <div className={styles.wrap}>
      <div className={`${styles.row} ${styles.head}`} aria-hidden="true">
        <span>Ingrediente</span>
        <span>Quantità</span>
        <span>Unità</span>
        <span>Reparto</span>
        <span />
      </div>
      <ul className={styles.list}>
        {rows.map((row, index) => {
          const label = row.name.trim() || `ingrediente ${index + 1}`;
          const error = errors[row.key];
          return (
            <li key={row.key} className={styles.item}>
              <div className={styles.row}>
                <input
                  className={`input ${styles.name}`}
                  aria-label={`Nome dell’ingrediente ${index + 1}`}
                  list="known-ingredients"
                  placeholder="Es. Pasta integrale"
                  value={row.name}
                  onChange={(e) => onChange(row.key, { name: e.target.value })}
                />
                <input
                  className={`input ${styles.quantity}`}
                  inputMode="decimal"
                  aria-label={`Quantità di ${label}`}
                  aria-invalid={error ? true : undefined}
                  disabled={row.unit === 'qb'}
                  value={row.unit === 'qb' ? '' : row.quantity}
                  onChange={(e) => onChange(row.key, { quantity: e.target.value })}
                />
                <select className="input" aria-label={`Unità di ${label}`} value={row.unit} onChange={(e) => onChange(row.key, { unit: e.target.value as Unit })}>
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {UNIT_LABELS[unit]}
                    </option>
                  ))}
                </select>
                <select className={`input ${styles.aisle}`} aria-label={`Reparto di ${label}`} value={row.aisle} onChange={(e) => onChange(row.key, { aisle: e.target.value as Aisle })}>
                  {AISLES.map((aisle) => (
                    <option key={aisle} value={aisle}>
                      {AISLE_LABELS[aisle]}
                    </option>
                  ))}
                </select>
                <button type="button" className={`btn btnDanger ${styles.remove}`} aria-label={`Togli ${label}`} onClick={() => onRemove(row.key)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                  </svg>
                </button>
              </div>
              {error && (
                <span role="alert" className="error">
                  {error}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <datalist id="known-ingredients">
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <button type="button" className={`btn ${styles.add}`} onClick={onAdd}>
        + Aggiungi ingrediente
      </button>
    </div>
  );
}
