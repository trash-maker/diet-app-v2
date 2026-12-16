import type { Tone } from '@diet-app/nutrition';
import { PersonBadge } from '@/components/person-badge';
import styles from './ParticipantCard.module.css';

export interface ParticipantCardProps {
  name: string;
  tone: Tone;
  /** "18 ricette ammesse". */
  summary: string;
  /** "Colazione, Pranzo, Cena". */
  meals: string;
  onEdit: () => void;
}

/** Scheda di una persona che segue la dieta. */
export function ParticipantCard({ name, tone, summary, meals, onEdit }: ParticipantCardProps) {
  return (
    <article className={`card ${styles.card}`}>
      <div className={styles.head}>
        <PersonBadge name={name} tone={tone} size="lg" decorative />
        <div className={styles.text}>
          <h2 className={styles.name}>{name}</h2>
          <span className={styles.summary}>{summary}</span>
        </div>
      </div>
      <p className={styles.meals}>
        <span className={styles.label}>Pasti abituali:</span> {meals}
      </p>
      <button type="button" className="btn" onClick={onEdit} aria-label={`Modifica ${name}`}>
        Modifica
      </button>
    </article>
  );
}
