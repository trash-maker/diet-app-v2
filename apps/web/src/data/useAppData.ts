import { useCallback, useSyncExternalStore } from 'react';
import type { AppData } from '@diet-app/nutrition';
import { getData, getSaveFailed, subscribe, updateData } from './store';

/**
 * Dati dell'app e funzione per cambiarli. `update` riceve una trasformazione pura
 * (es. `(d) => setMeal(d, date, slot, portions)`) e salva il risultato.
 */
export function useAppData() {
  const data = useSyncExternalStore(subscribe, getData, getData);
  const saveFailed = useSyncExternalStore(subscribe, getSaveFailed, getSaveFailed);
  const update = useCallback((change: (data: AppData) => AppData) => updateData(change), []);
  return { data, update, saveFailed };
}
