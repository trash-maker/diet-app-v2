import { emptyAppData, parseAppData, type AppData } from '@diet-app/nutrition';

/** Legge i dati salvati sotto una chiave di localStorage; vuoti se mancano o non sono leggibili. */
export function readAppData(key: string): AppData {
  try {
    const raw = localStorage.getItem(key);
    return (raw && parseAppData(JSON.parse(raw))) || emptyAppData();
  } catch {
    return emptyAppData();
  }
}

/** Salva i dati; `false` se il browser non li accetta (storage pieno o non disponibile). */
export function writeAppData(key: string, data: AppData): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
