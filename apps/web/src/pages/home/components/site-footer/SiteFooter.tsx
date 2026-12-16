import styles from './SiteFooter.module.css';

/** Piè di pagina della landing. */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>Diet App · pianificazione dei pasti</div>
    </footer>
  );
}
