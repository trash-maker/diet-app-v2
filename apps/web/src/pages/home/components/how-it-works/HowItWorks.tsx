import styles from './HowItWorks.module.css';

export interface HowItWorksStep {
  title: string;
  text: string;
}

export interface HowItWorksProps {
  id: string;
  steps: readonly HowItWorksStep[];
}

/** Sezione "Come funziona": i passi numerati per iniziare. */
export function HowItWorks({ id, steps }: HowItWorksProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        Come funziona
      </h2>
      <ol className={styles.steps}>
        {steps.map((step, i) => (
          <li key={step.title} className={styles.step}>
            <span className={styles.number} aria-hidden="true">
              {i + 1}
            </span>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.stepText}>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
