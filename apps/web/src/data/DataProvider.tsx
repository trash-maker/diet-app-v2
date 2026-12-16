import { createContext, useCallback, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { todayIso } from '@/lib/dates';
import type { DataSource } from './data-source';
import { createLocalDataSource } from './local-data-source';
import { createSampleData } from './sample-data';
import { DEMO_DATA_KEY, getMode, setMode, subscribeMode, type DataMode } from './session';

export interface DataContextValue {
  mode: DataMode | null;
  /** La sorgente della modalità attiva; `null` finché non se ne sceglie una. */
  source: DataSource | null;
  /** Entra nella demo; se è vuota la riempie con i dati d'esempio. */
  startDemo: () => void;
  /** Riporta la demo ai dati d'esempio. */
  resetDemo: () => void;
  /** Esce dalla modalità attiva; i dati della demo restano nel browser. */
  leave: () => void;
}

export const DataContext = createContext<DataContextValue | null>(null);

let demoSource: DataSource | null = null;
const getDemoSource = () => (demoSource ??= createLocalDataSource(DEMO_DATA_KEY));

/** Sceglie la sorgente dei dati in base alla modalità e la offre a tutta l'app. */
export function DataProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribeMode, getMode, getMode);
  const source = mode === 'demo' ? getDemoSource() : null;

  const startDemo = useCallback(() => {
    const demo = getDemoSource();
    const data = demo.getData();
    if (data.participants.length === 0 && data.recipes.length === 0) demo.update(() => createSampleData(todayIso()));
    setMode('demo');
  }, []);

  const resetDemo = useCallback(() => getDemoSource().update(() => createSampleData(todayIso())), []);
  const leave = useCallback(() => setMode(null), []);

  const value = useMemo(() => ({ mode, source, startDemo, resetDemo, leave }), [mode, source, startDemo, resetDemo, leave]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
