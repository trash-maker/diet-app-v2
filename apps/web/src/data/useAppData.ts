import { useCallback, useSyncExternalStore } from 'react';
import type { AppData } from '@diet-app/nutrition';
import { useSession } from './useSession';

/**
 * Dati dell'app e funzione per cambiarli, dalla sorgente della modalità attiva.
 * `update` riceve una trasformazione pura (es. `(d) => setMeal(d, date, slot, portions)`).
 * Va usato nelle pagine protette da `<SessionGate>`, che garantisce una modalità scelta.
 */
export function useAppData() {
  const { source } = useSession();
  if (!source) throw new Error('useAppData richiede una modalità attiva (<SessionGate>)');
  const data = useSyncExternalStore(source.subscribe, source.getData, source.getData);
  const saveFailed = useSyncExternalStore(source.subscribe, source.getSaveFailed, source.getSaveFailed);
  const update = useCallback((change: (data: AppData) => AppData) => source.update(change), [source]);
  return { data, update, saveFailed };
}
