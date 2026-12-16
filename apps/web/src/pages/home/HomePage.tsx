import { ThemeToggle } from '@/components/theme-toggle';
import { useTheme } from '@/theme';
import styles from './HomePage.module.css';

export function HomePage() {
  const { theme, setTheme } = useTheme();

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Diet App</h1>
        <ThemeToggle value={theme} onChange={setTheme} />
      </header>
      <p className={styles.lead}>Il progetto è pronto: aggiungi le prime pagine in <code>src/pages</code>.</p>
    </main>
  );
}
