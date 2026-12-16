import { emptyAppData, parseAppData, type AppData } from '@diet-app/nutrition';

/** Chiave in localStorage dei dati dell'app. */
export const DATA_STORAGE_KEY = 'diet-app:data';

export function readAppData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    return (raw && parseAppData(JSON.parse(raw))) || emptyAppData();
  } catch {
    return emptyAppData();
  }
}

/** Salva i dati; `false` se il browser non li accetta (storage pieno o non disponibile). */
export function writeAppData(data: AppData): boolean {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
