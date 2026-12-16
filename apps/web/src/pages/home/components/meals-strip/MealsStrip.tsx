import styles from './MealsStrip.module.css';

export interface MealsStripProps {
  /** Nomi dei pasti della giornata, in ordine. */
  meals: readonly string[];
}

/** Sezione che presenta i pasti in cui è divisa ogni giornata. */
export function MealsStrip({ meals }: MealsStripProps) {
  return (
    <section className={styles.section} aria-labelledby="pasti-title">
      <div className={styles.inner}>
        <div className={styles.text}>
          <h2 id="pasti-title" className={styles.title}>
            Cinque momenti, ogni giorno
          </h2>
          <p className={styles.lead}>
            Ogni giornata è divisa nei pasti della dieta: per ciascuno scegli una ricetta tra quelle ammesse per quel
            giorno e per chi la mangia.
          </p>
        </div>
        <ol className={styles.list}>
          {meals.map((meal, i) => (
            <li key={meal} className={styles.item}>
              <span className={styles.number}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.name}>{meal}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
