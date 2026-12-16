import styles from './CtaBanner.module.css';

export interface CtaBannerProps {
  title: string;
  lead: string;
  actionLabel: string;
  onAction: () => void;
}

/** Invito finale a iniziare la pianificazione. */
export function CtaBanner({ title, lead, actionLabel, onAction }: CtaBannerProps) {
  return (
    <section className={styles.section} aria-labelledby="invito-title">
      <div className={styles.banner}>
        <div className={styles.text}>
          <h2 id="invito-title" className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{lead}</p>
        </div>
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      </div>
    </section>
  );
}
