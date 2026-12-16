import { Link } from 'react-router-dom';
import { routes } from '@/routes';
import styles from './PlanningPage.module.css';

/** Segnaposto: qui arriverà la pianificazione della settimana corrente. */
export function PlanningPage() {
  return (
    <main className={styles.page}>
      <h1>Pianificazione</h1>
      <p className={styles.lead}>La pianificazione settimanale è in arrivo.</p>
      <p>
        <Link to={routes.home}>Torna alla home</Link>
      </p>
    </main>
  );
}
