import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { AppData } from '@diet-app/nutrition';
import { describeSaveProblem } from '@/lib/save-problem';
import { diagnoseSaveProblem, localStorageUsage } from './storage-health';
import { useSession } from './useSession';

/**
 * Dati dell'app e funzione per cambiarli, dalla sorgente della modalità attiva.
 * `update` riceve una trasformazione pura (es. `(d) => setMeal(d, date, slot, portions)`).
 * `saveAlert` è l'avviso da mostrare se il browser non ha salvato l'ultima modifica.
 * Va usato nelle pagine protette da `<SessionGate>`, che garantisce una modalità scelta.
 */
export function useAppData() {
  const { source, mode } = useSession();
  if (!source) throw new Error('useAppData richiede una modalità attiva (<SessionGate>)');
  const data = useSyncExternalStore(source.subscribe, source.getData, source.getData);
  const saveFailed = useSyncExternalStore(source.subscribe, source.getSaveFailed, source.getSaveFailed);
  const update = useCallback((change: (data: AppData) => AppData) => source.update(change), [source]);
  // Si ricalcola a ogni nuovo dato: lo spazio usato cambia con le modifiche.
  const saveAlert = useMemo(
    () => (saveFailed ? describeSaveProblem({ reason: diagnoseSaveProblem(), usedBytes: localStorageUsage(), mode: mode ?? 'demo' }) : null),
    [saveFailed, mode, data],
  );
  return { data, update, saveAlert };
}
