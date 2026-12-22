import type { SaveProblemReason } from '@/lib/save-problem';

const PROBE_KEY = 'diet-app:probe';

/**
 * Spazio occupato in localStorage da questo sito: caratteri di chiavi e valori, la stessa misura
 * del limite dei browser (circa 5 milioni, i "5 MB" di cui si parla di solito).
 */
export function localStorageUsage(): number {
  try {
    let chars = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? '';
      chars += key.length + (localStorage.getItem(key)?.length ?? 0);
    }
    return chars;
  } catch {
    return 0;
  }
}

const isQuotaError = (error: unknown) =>
  error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22);

/** Perché un salvataggio non è riuscito: spazio pieno o salvataggio non disponibile. */
export function diagnoseSaveProblem(): SaveProblemReason {
  try {
    localStorage.setItem(PROBE_KEY, '1');
    localStorage.removeItem(PROBE_KEY);
    // Un dato piccolo entra: era quello grande a non starci.
    return 'full';
  } catch (error) {
    return isQuotaError(error) ? 'full' : 'unavailable';
  }
}

/**
 * Chiede al browser di non cancellare i dati del sito quando manca spazio sul dispositivo.
 * Chrome decide da solo (di solito sì per un'app installata o usata spesso), Firefox lo chiede
 * all'utente una volta. Se il browser non lo supporta, o rifiuta, non cambia nulla.
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (!navigator.storage?.persist || (await navigator.storage.persisted())) return;
    await navigator.storage.persist();
  } catch {
    // facoltativo: i dati restano salvati come prima
  }
}
