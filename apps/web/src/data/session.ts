/**
 * Modalità d'uso scelta nel browser. Per ora c'è solo la demo, con i dati in localStorage;
 * l'account sincronizzato si aggiungerà come seconda modalità.
 */
export type DataMode = 'demo';

export const MODE_STORAGE_KEY = 'diet-app:mode';
export const DEMO_DATA_KEY = 'diet-app:demo:data';
/** Dove stavano i dati prima delle modalità: si spostano nella demo al primo avvio. */
const LEGACY_DATA_KEY = 'diet-app:data';

let mode: DataMode | null | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function readMode(): DataMode | null {
  try {
    migrateLegacyData();
    return localStorage.getItem(MODE_STORAGE_KEY) === 'demo' ? 'demo' : null;
  } catch {
    return null;
  }
}

/** Chi aveva già dei dati li ritrova nella demo, senza dover scegliere di nuovo. */
function migrateLegacyData() {
  const legacy = localStorage.getItem(LEGACY_DATA_KEY);
  if (legacy === null) return;
  if (localStorage.getItem(DEMO_DATA_KEY) === null) {
    localStorage.setItem(DEMO_DATA_KEY, legacy);
    localStorage.setItem(MODE_STORAGE_KEY, 'demo');
  }
  localStorage.removeItem(LEGACY_DATA_KEY);
}

export function getMode(): DataMode | null {
  if (mode === undefined) mode = readMode();
  return mode;
}

export function setMode(next: DataMode | null): void {
  mode = next;
  try {
    if (next) localStorage.setItem(MODE_STORAGE_KEY, next);
    else localStorage.removeItem(MODE_STORAGE_KEY);
  } catch {
    // localStorage non disponibile: la scelta vale solo per questa visita.
  }
  emit();
}

const onStorage = (event: StorageEvent) => {
  if (event.key !== MODE_STORAGE_KEY && event.key !== null) return;
  mode = readMode();
  emit();
};

export function subscribeMode(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}
