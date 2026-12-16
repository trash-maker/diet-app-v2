import type { AppData } from '@diet-app/nutrition';
import type { DataSource } from './data-source';
import { readAppData, writeAppData } from './storage';

/**
 * Sorgente che vive solo nel browser: tiene i dati in memoria, li salva in localStorage
 * sotto `key` a ogni modifica e si aggiorna se un'altra scheda li cambia.
 */
export function createLocalDataSource(key: string): DataSource {
  let current: AppData | null = null;
  let saveFailed = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  const getData = () => {
    current ??= readAppData(key);
    return current;
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    current = readAppData(key);
    emit();
  };

  return {
    getData,
    getSaveFailed: () => saveFailed,
    update(change) {
      current = change(getData());
      saveFailed = !writeAppData(key, current);
      emit();
    },
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener('storage', onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', onStorage);
      };
    },
  };
}
