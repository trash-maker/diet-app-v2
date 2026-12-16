import type { Participant } from '@diet-app/nutrition';
import styles from './PersonFilter.module.css';

export interface PersonFilterProps {
  participants: readonly Participant[];
  /** Persona scelta, o `null` per vedere tutti. */
  value: string | null;
  onChange: (participantId: string | null) => void;
}

/** Filtro per vedere il piano di tutti o di una sola persona. */
export function PersonFilter({ participants, value, onChange }: PersonFilterProps) {
  const options = [{ id: null, name: 'Tutti' }, ...participants.map((p) => ({ id: p.id, name: p.name }))];
  return (
    <div role="radiogroup" aria-label="Mostra il piano di" className={styles.filter}>
      {options.map((option) => (
        <button key={option.id ?? 'all'} type="button" role="radio" aria-checked={value === option.id} className="chip" onClick={() => onChange(option.id)}>
          {option.name}
        </button>
      ))}
    </div>
  );
}
