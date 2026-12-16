import type { AppData } from '@diet-app/nutrition';
import { DATA_STORAGE_KEY, readAppData, writeAppData } from './storage';

/**
 * Archivio unico dei dati: vive in memoria, si salva in localStorage a ogni modifica
 * e si aggiorna se un'altra scheda del browser cambia i dati.
 */
let current: AppData | null = null;
let saveFailed = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export function getData(): AppData {
  current ??= readAppData();
  return current;
}

export function getSaveFailed(): boolean {
  return saveFailed;
}

export function updateData(change: (data: AppData) => AppData): void {
  current = change(getData());
  saveFailed = !writeAppData(current);
  emit();
}

export function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

function onStorage(event: StorageEvent) {
  if (event.key !== DATA_STORAGE_KEY && event.key !== null) return;
  current = readAppData();
  emit();
}
