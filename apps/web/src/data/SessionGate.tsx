import { Navigate, Outlet } from 'react-router-dom';
import { AccountBar } from '@/components/account-bar';
import { DemoBanner } from '@/components/demo-banner';
import { describeSync } from '@/lib/sync-status';
import { routes } from '@/routes';
import { useSession } from './useSession';
import { useSyncState } from './useSyncState';

/**
 * Rotta-cornice delle pagine dell'app: senza una modalità scelta riporta alla landing;
 * in demo mostra la striscia che lo ricorda, con l'account lo stato della sincronizzazione.
 */
export function SessionGate() {
  const { mode, loading, user, cloud, resetDemo, leave, signOut } = useSession();
  const sync = useSyncState(cloud);
  if (loading) return null;
  if (!mode) return <Navigate to={routes.home} replace />;

  if (mode === 'demo') {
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

  const { label, tone } = describeSync(sync);
  const handleSignOut = () => {
    const warning =
      sync.pending > 0
        ? `Ci sono modifiche non ancora inviate (${sync.pending}): uscendo andranno perse. Uscire comunque?`
        : 'Uscire dall’account? I dati restano salvati e li ritrovi al prossimo accesso.';
    if (window.confirm(warning)) void signOut();
  };

  return (
    <>
      <AccountBar
        email={user?.email ?? ''}
        status={label}
        tone={tone}
        onRetry={sync.error && sync.online ? () => cloud?.syncNow() : undefined}
        familyTo={routes.family}
        passwordTo={routes.password}
        onSignOut={handleSignOut}
      />
      <Outlet />
    </>
  );
}
