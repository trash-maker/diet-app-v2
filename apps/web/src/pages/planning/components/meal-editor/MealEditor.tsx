import type { Tone } from '@diet-app/nutrition';
import { Dialog } from '@/components/dialog';
import { PersonBadge } from '@/components/person-badge';
import { StockChoice } from '../stock-choice';
import styles from './MealEditor.module.css';

export interface RecipeOption {
  id: string;
  name: string;
  /** Falso per la scelta attuale quando non è più ammessa: resta visibile ma segnalata. */
  allowed: boolean;
}

export interface MealEditorPerson {
  id: string;
  name: string;
  tone: Tone;
  eats: boolean;
  recipeId: string | null;
  options: RecipeOption[];
  /** Il suo piatto è già in casa. */
  atHome: boolean;
  error?: string;
}

export interface MealEditorProps {
  /** Nome del pasto. */
  title: string;
  /** Giorno. */
  eyebrow: string;
  mode: 'shared' | 'split';
  people: readonly MealEditorPerson[];
  shared: { recipeId: string | null; options: RecipeOption[]; hint: string; atHome: boolean; error?: string };
  /** Descrizione facoltativa del pasto. */
  description: string;
  /** Persona di cui copiare il piatto per tutti, nel modo per persona. */
  copyFrom?: { id: string; name: string };
  canClear: boolean;
  onModeChange: (mode: 'shared' | 'split') => void;
  onToggleEats: (participantId: string) => void;
  onPickShared: (recipeId: string | null) => void;
  onPickPerson: (participantId: string, recipeId: string | null) => void;
  onSharedAtHomeChange: (atHome: boolean) => void;
  onPersonAtHomeChange: (participantId: string, atHome: boolean) => void;
  onDescriptionChange: (description: string) => void;
  /** Apre l'elenco delle ricette: per tutti (`null`) o per una persona. */
  onBrowse: (participantId: string | null) => void;
  onCopyToAll: () => void;
  onClear: () => void;
  onSave: () => void;
  onClose: () => void;
}

interface RecipeSelectProps {
  id: string;
  label: string;
  value: string | null;
  options: readonly RecipeOption[];
  error?: string;
  hint?: string;
  onChange: (recipeId: string | null) => void;
  onBrowse: () => void;
}

function RecipeSelect({ id, label, value, options, error, hint, onChange, onBrowse }: RecipeSelectProps) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="input" value={value ?? ''} aria-invalid={error ? true : undefined} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">Scegli una ricetta…</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.allowed ? option.name : `${option.name} (non ammessa)`}
          </option>
        ))}
      </select>
      {hint && (
        <span id={`${id}-hint`} className="hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="error">
          {error}
        </span>
      )}
      <button type="button" className={`btnLink ${styles.browse}`} onClick={onBrowse}>
        Sfoglia le ricette ammesse →
      </button>
    </div>
  );
}

/** Finestra per comporre un pasto: un piatto per tutti o uno per persona. */
export function MealEditor(props: MealEditorProps) {
  const { mode, people } = props;
  const nobody = people.every((p) => !p.eats);
  return (
    <Dialog
      title={props.title}
      eyebrow={props.eyebrow}
      onClose={props.onClose}
      onSubmit={props.onSave}
      footer={
        <>
          {props.canClear && (
            <button type="button" className={`btn btnDanger ${styles.clear}`} onClick={props.onClear}>
              Svuota pasto
            </button>
          )}
          <button type="button" className="btn" onClick={props.onClose}>
            Annulla
          </button>
          <button type="submit" className="btn btnPrimary">
            Salva
          </button>
        </>
      }
    >
      <div role="radiogroup" aria-label="Come comporre il pasto" className={styles.modes}>
        <button type="button" role="radio" aria-checked={mode === 'shared'} className={styles.mode} onClick={() => props.onModeChange('shared')}>
          Stesso piatto per tutti
        </button>
        <button type="button" role="radio" aria-checked={mode === 'split'} className={styles.mode} onClick={() => props.onModeChange('split')}>
          Un piatto per persona
        </button>
      </div>

      {mode === 'shared' ? (
        <>
          <RecipeSelect
            id="meal-shared"
            label="Ricetta"
            value={props.shared.recipeId}
            options={props.shared.options}
            hint={props.shared.hint}
            error={props.shared.error}
            onChange={props.onPickShared}
            onBrowse={() => props.onBrowse(null)}
          />
          <fieldset className={styles.eaters}>
            <legend className={styles.legend}>Chi lo mangia</legend>
            {people.map((person) => (
              <label key={person.id} className={styles.eater}>
                <input type="checkbox" className="checkbox" checked={person.eats} onChange={() => props.onToggleEats(person.id)} />
                <PersonBadge name={person.name} tone={person.tone} decorative />
                {person.name}
              </label>
            ))}
          </fieldset>
          {!nobody && (
            <div className={styles.stock}>
              <span className={styles.legend} aria-hidden="true">
                Ingredienti
              </span>
              <StockChoice label="Ingredienti" atHome={props.shared.atHome} onChange={props.onSharedAtHomeChange} />
              {props.shared.atHome && <span className="hint">Gli ingredienti di questo piatto non entrano nella lista della spesa.</span>}
            </div>
          )}
        </>
      ) : (
        <>
          <ul className={styles.people}>
            {people.map((person) => (
              <li key={person.id} className={styles.person}>
                <div className={styles.personHead}>
                  <PersonBadge name={person.name} tone={person.tone} decorative />
                  <span className={styles.personName}>{person.name}</span>
                  <label className={styles.eats}>
                    <input type="checkbox" className="checkbox" checked={person.eats} onChange={() => props.onToggleEats(person.id)} />
                    Mangia questo pasto
                  </label>
                </div>
                {person.eats && (
                  <RecipeSelect
                    id={`meal-${person.id}`}
                    label={`Ricetta per ${person.name} · ${person.options.filter((o) => o.allowed).length} ammesse`}
                    value={person.recipeId}
                    options={person.options}
                    error={person.error}
                    onChange={(recipeId) => props.onPickPerson(person.id, recipeId)}
                    onBrowse={() => props.onBrowse(person.id)}
                  />
                )}
                {person.eats && (
                  <StockChoice label={`Ingredienti per ${person.name}`} atHome={person.atHome} onChange={(atHome) => props.onPersonAtHomeChange(person.id, atHome)} />
                )}
              </li>
            ))}
          </ul>
          {props.copyFrom && (
            <button type="button" className={`btn ${styles.copy}`} onClick={props.onCopyToAll}>
              Usa il piatto di {props.copyFrom.name} per tutti
            </button>
          )}
        </>
      )}

      <div className="field">
        <label htmlFor="meal-description">
          Descrizione <span className={styles.optional}>(facoltativa)</span>
        </label>
        <textarea
          id="meal-description"
          className="input"
          rows={2}
          maxLength={200}
          value={props.description}
          aria-describedby="meal-description-hint"
          onChange={(e) => props.onDescriptionChange(e.target.value)}
        />
        <span id="meal-description-hint" className="hint">
          Es. avanzi, porzione ridotta, da preparare la sera prima, cena fuori.
        </span>
      </div>

      {nobody && (
        <p className="hint">
          {props.description.trim() ? 'Nessuno mangia questo pasto: salvando resta solo la descrizione.' : 'Nessuno mangia questo pasto: salvando, il pasto resta vuoto.'}
        </p>
      )}
    </Dialog>
  );
}
