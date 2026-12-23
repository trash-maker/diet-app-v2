import { useCallback, useState, useSyncExternalStore } from 'react';
import { isEmptyAppData, mergeAppData, type AppData } from '@diet-app/nutrition';
import { clearDemo, getDemoSource } from './demo';
import { useSession } from './useSession';
import { useSyncState } from './useSyncState';

const dismissedKey = (userId: string) => `diet-app:demo-import:${userId}`;

function readDismissed(userId: string | undefined): boolean {
  if (!userId) return false;
  try {
    return localStorage.getItem(dismissedKey(userId)) === 'dismissed';
  } catch {
    return false;
  }
}

export interface DemoImportOffer {
  participants: number;
  recipes: number;
  /** Giorni con almeno un pasto pianificato. */
  days: number;
}

/**
 * Invito a portare nell'account i dati della demo di questo dispositivo. Compare solo dopo
 * la prima sincronizzazione riuscita, così l'unione non scavalca dati già presenti online.
 */
export function useDemoImport() {
  const { mode, user, cloud } = useSession();
  const sync = useSyncState(cloud);
  const demo = getDemoSource();
  const demoData = useSyncExternalStore(demo.subscribe, demo.getData, demo.getData);
  // L'utente può arrivare dopo il primo render: la scelta si rilegge per l'utente corrente.
  const [dismissedNow, setDismissedNow] = useState<string | null>(null);
  const dismissed = user ? dismissedNow === user.id || readDismissed(user.id) : false;

  // C'è una demo su cui decidere: vero anche prima che l'invito compaia, in attesa della sincronizzazione.
  const pending = mode === 'cloud' && cloud !== null && !dismissed && !isEmptyAppData(demoData);
  const offer: DemoImportOffer | null = pending && sync.lastSyncedAt !== null ? summarize(demoData) : null;

  const accept = useCallback(() => {
    if (!cloud) return;
    const incoming = getDemoSource().getData();
    cloud.update((data) => mergeAppData(data, incoming));
    clearDemo();
  }, [cloud]);

  const dismiss = useCallback(() => {
    if (!user) return;
    try {
      localStorage.setItem(dismissedKey(user.id), 'dismissed');
    } catch {
      // vale solo per questa visita
    }
    setDismissedNow(user.id);
  }, [user]);

  return { offer, pending, accept, dismiss };
}

function summarize(data: AppData): DemoImportOffer {
  return { participants: data.participants.length, recipes: data.recipes.length, days: Object.keys(data.meals).length };
}
