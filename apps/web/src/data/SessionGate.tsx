import { useEffect } from 'react';
import { Navigate, Outlet, useOutletContext } from 'react-router-dom';
import { AccountBar } from '@/components/account-bar';
import { DemoBanner } from '@/components/demo-banner';
import { DemoImportBanner } from '@/components/demo-import-banner';
import { describeSync } from '@/lib/sync-status';
import { routes } from '@/routes';
import { requestPersistentStorage } from './storage-health';
import { useDemoImport, type DemoImportOffer } from './useDemoImport';
import { useSession } from './useSession';
import { useSyncState } from './useSyncState';

interface SessionGateContext {
  demoImportPending: boolean;
}

/** Vero finché c'è da rispondere all'invito a portare la demo nell'account: gli altri suggerimenti aspettano. */
export const useDemoImportPending = (): boolean => useOutletContext<SessionGateContext | undefined>()?.demoImportPending ?? false;

/**
 * Rotta-cornice delle pagine dell'app: senza una modalità scelta riporta alla landing;
 * in demo mostra la striscia che lo ricorda, con l'account lo stato della sincronizzazione.
 */
export function SessionGate() {
  const { mode, loading, user, cloud, resetDemo, leave, signOut } = useSession();
  const sync = useSyncState(cloud);
  const demoImport = useDemoImport();
  // Scelta una modalità ci sono dati da tenere: si chiede di non cancellarli quando manca spazio.
  useEffect(() => {
    if (mode) void requestPersistentStorage();
  }, [mode]);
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
      {demoImport.offer && (
        <DemoImportBanner summary={describeOffer(demoImport.offer)} onAccept={demoImport.accept} onDismiss={demoImport.dismiss} />
      )}
      <Outlet context={{ demoImportPending: demoImport.pending } satisfies SessionGateContext} />
    </>
  );
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "3 persone, 13 ricette e 7 giorni pianificati". */
function describeOffer({ participants, recipes, days }: DemoImportOffer): string {
  const parts = [
    participants && count(participants, 'persona', 'persone'),
    recipes && count(recipes, 'ricetta', 'ricette'),
    days && count(days, 'giorno pianificato', 'giorni pianificati'),
  ].filter((part): part is string => Boolean(part));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}` : (parts[0] ?? '');
}
