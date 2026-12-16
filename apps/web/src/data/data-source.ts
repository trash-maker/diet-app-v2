import type { AppData } from '@diet-app/nutrition';

/**
 * Da dove arrivano e dove finiscono i dati dell'app. Le pagine non sanno quale
 * sorgente stanno usando: oggi la demo in localStorage, domani l'account sincronizzato.
 */
export interface DataSource {
  getData(): AppData;
  /** Vero se l'ultimo salvataggio non è riuscito. */
  getSaveFailed(): boolean;
  /** Applica una trasformazione pura ai dati e la salva. */
  update(change: (data: AppData) => AppData): void;
  /** Avvisa quando i dati cambiano, anche da un'altra scheda; restituisce la funzione per smettere. */
  subscribe(listener: () => void): () => void;
}
