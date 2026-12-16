import styles from './WeekHeader.module.css';

export interface WeekHeaderProps {
  title: string;
  /** "14 – 20 dicembre". */
  range: string;
  /** Mostra "Torna a oggi" quando la settimana non è quella corrente. */
  showToday: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

/** Titolo della settimana con le frecce per passare alla precedente o alla successiva. */
export function WeekHeader({ title, range, showToday, onPrevious, onNext, onToday }: WeekHeaderProps) {
  return (
    <div className={styles.header}>
      <button type="button" className={`btn ${styles.arrow}`} aria-label="Settimana precedente" onClick={onPrevious}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </button>
      <div className={styles.text}>
        <h1>{title}</h1>
        <p className={styles.range}>
          {range}
          {showToday && (
            <>
              {' · '}
              <button type="button" className={styles.today} onClick={onToday}>
                Torna a oggi
              </button>
            </>
          )}
        </p>
      </div>
      <button type="button" className={`btn ${styles.arrow}`} aria-label="Settimana successiva" onClick={onNext}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
