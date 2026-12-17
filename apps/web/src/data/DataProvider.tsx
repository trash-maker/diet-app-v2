import { createContext, useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { AppData } from '@diet-app/nutrition';
import { todayIso } from '@/lib/dates';
import {
  cloudConfig,
  createCloudDataSource,
  getAuth,
  prepareHouseholdSwitch,
  signOut as signOutSupabase,
  subscribeAuth,
  type AccountUser,
  type CloudDataSource,
} from './cloud';
import type { DataSource } from './data-source';
import { createLocalDataSource } from './local-data-source';
import { createSampleData } from './sample-data';
import { DEMO_DATA_KEY, getMode, setMode, subscribeMode, type DataMode } from './session';

export interface DataContextValue {
  mode: DataMode | null;
  /** Vero mentre si legge la sessione dell'account salvata nel browser. */
  loading: boolean;
  /** Vero se questa versione dell'app ha l'accesso con account (Supabase configurato). */
  cloudEnabled: boolean;
  /** L'utente dell'account, in modalità `cloud`. */
  user: AccountUser | null;
  /** La sorgente della modalità attiva; `null` finché non se ne sceglie una. */
  source: DataSource | null;
  /** La stessa sorgente, se è quella dell'account (con lo stato della sincronizzazione). */
  cloud: CloudDataSource | null;
  /** Entra nella demo; se è vuota la riempie con i dati d'esempio. */
  startDemo: () => void;
  /** Riporta la demo ai dati d'esempio. */
  resetDemo: () => void;
  /** Esce dalla demo; i suoi dati restano nel browser. */
  leave: () => void;
  /** Esce dall'account e cancella la copia dei dati su questo dispositivo. */
  signOut: () => Promise<void>;
  /**
   * Dopo essere entrati in un'altra famiglia (o usciti da una): ferma la sincronizzazione,
   * cancella la copia locale e mette da parte `carry`, da unire alla famiglia nuova.
   * Poi l'app va ricaricata.
   */
  prepareHouseholdChange: (carry: AppData | null) => void;
}

export const DataContext = createContext<DataContextValue | null>(null);

let demoSource: DataSource | null = null;
const getDemoSource = () => (demoSource ??= createLocalDataSource(DEMO_DATA_KEY));

let cloudSource: { userId: string; source: CloudDataSource } | null = null;
function getCloudSource(user: AccountUser): CloudDataSource {
  if (cloudSource?.userId !== user.id) {
    cloudSource?.source.dispose();
    cloudSource = { userId: user.id, source: createCloudDataSource(user) };
  }
  return cloudSource.source;
}

/** Sceglie la sorgente dei dati in base alla modalità e la offre a tutta l'app. */
export function DataProvider({ children }: { children: ReactNode }) {
  const demoChosen = useSyncExternalStore(subscribeMode, getMode, getMode);
  const auth = useSyncExternalStore(subscribeAuth, getAuth, getAuth);
  const user = auth.status === 'signedIn' ? auth.user : null;
  const mode: DataMode | null = user ? 'cloud' : demoChosen;
  const cloud = user ? getCloudSource(user) : null;
  const source = cloud ?? (mode === 'demo' ? getDemoSource() : null);

  // Chi accede all'account lascia la demo; chi esce (anche da un'altra scheda) ferma la sincronizzazione.
  useEffect(() => {
    if (user && demoChosen) setMode(null);
  }, [user, demoChosen]);
  useEffect(() => {
    if (auth.status === 'signedOut' && cloudSource) {
      cloudSource.source.dispose();
      cloudSource = null;
    }
  }, [auth.status]);

  const startDemo = useCallback(() => {
    const demo = getDemoSource();
    const data = demo.getData();
    if (data.participants.length === 0 && data.recipes.length === 0) demo.update(() => createSampleData(todayIso()));
    setMode('demo');
  }, []);

  const resetDemo = useCallback(() => getDemoSource().update(() => createSampleData(todayIso())), []);
  const leave = useCallback(() => setMode(null), []);

  const signOut = useCallback(async () => {
    const current = cloudSource;
    await signOutSupabase();
    current?.source.dispose();
    current?.source.clearLocal();
    if (cloudSource === current) cloudSource = null;
  }, []);

  const prepareHouseholdChange = useCallback((carry: AppData | null) => {
    const current = cloudSource;
    if (!current) return;
    current.source.dispose();
    prepareHouseholdSwitch(current.userId, carry);
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      mode,
      loading: auth.status === 'loading',
      cloudEnabled: cloudConfig !== null,
      user,
      source,
      cloud,
      startDemo,
      resetDemo,
      leave,
      signOut,
      prepareHouseholdChange,
    }),
    [mode, auth.status, user, source, cloud, startDemo, resetDemo, leave, signOut, prepareHouseholdChange],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
