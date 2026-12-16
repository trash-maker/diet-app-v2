import { FeatureIcon, type FeatureIconName } from '../feature-icon';
import styles from './FeatureGrid.module.css';

export interface FeatureGridItem {
  icon: FeatureIconName;
  title: string;
  text: string;
}

export interface FeatureGridProps {
  id: string;
  features: readonly FeatureGridItem[];
}

/** Sezione delle funzionalità: una scheda per ciascuna. */
export function FeatureGrid({ id, features }: FeatureGridProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.intro}>
        <h2 id={`${id}-title`} className={styles.title}>
          Tutto quello che serve per seguire la dieta
        </h2>
        <p className={styles.lead}>Dalle ricette al carrello, ogni passaggio è collegato al successivo.</p>
      </div>
      <ul className={styles.grid}>
        {features.map((feature) => (
          <li key={feature.title} className={styles.card}>
            <span className={styles.icon}>
              <FeatureIcon name={feature.icon} />
            </span>
            <h3 className={styles.cardTitle}>{feature.title}</h3>
            <p className={styles.cardText}>{feature.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
