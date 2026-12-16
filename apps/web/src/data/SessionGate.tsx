import { Navigate, Outlet } from 'react-router-dom';
import { DemoBanner } from '@/components/demo-banner';
import { routes } from '@/routes';
import { useSession } from './useSession';

/**
 * Rotta-cornice delle pagine dell'app: senza una modalità scelta riporta alla landing,
 * in demo mostra la striscia che lo ricorda.
 */
export function SessionGate() {
  const { mode, resetDemo, leave } = useSession();
  if (!mode) return <Navigate to={routes.home} replace />;

  const handleReset = () => {
    if (window.confirm('Ripristinare i dati d’esempio? Le modifiche fatte nella demo andranno perse.')) resetDemo();
  };

  return (
    <>
      <DemoBanner onReset={handleReset} onLeave={leave} />
      <Outlet />
    </>
  );
}
