import { SyncEngine, emptySnapshot, type Remote, type SyncSnapshot } from '@diet-app/sync';
import type { DataSource } from '../data-source';
import type { AccountUser } from './auth';
import { getSupabase } from './client';
import { createSupabaseRemote, ensureHousehold } from './supabase-remote';

/** Come sta andando la sincronizzazione, per l'indicatore nell'app. */
export interface CloudSyncState {
  online: boolean;
  syncing: boolean;
  /** Modifiche fatte su questo dispositivo e non ancora confermate dal database. */
  pending: number;
  error: string | null;
  lastSyncedAt: number | null;
}

export interface CloudDataSource extends DataSource {
  getSyncState(): CloudSyncState;
  syncNow(): void;
  /** Ferma timer e ascoltatori. */
  dispose(): void;
  /** Cancella la copia dei dati su questo dispositivo (all'uscita dall'account). */
  clearLocal(): void;
}

interface Stored {
  householdId: string | null;
  snapshot: SyncSnapshot;
}

/** Dopo una modifica si aspetta un attimo, così più modifiche vicine partono insieme. */
const PUSH_DELAY_MS = 1500;
/** Ogni quanto controllare le novità degli altri dispositivi. */
const POLL_MS = 60_000;
const MAX_RETRY_MS = 60_000;

const storageKey = (userId: string) => `diet-app:cloud:${userId}`;

function readStored(key: string): Stored {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Stored>;
      if (parsed.snapshot) return { householdId: parsed.householdId ?? null, snapshot: { ...emptySnapshot(), ...parsed.snapshot } };
    }
  } catch {
    // copia locale illeggibile: si riparte dal database
  }
  return { householdId: null, snapshot: emptySnapshot() };
}

/**
 * Dati dell'account: sempre disponibili sul dispositivo (anche offline) e sincronizzati
 * con Supabase in background, all'avvio, al ritorno online, quando l'app torna in primo piano,
 * poco dopo ogni modifica e ogni minuto. Se un tentativo fallisce riprova con attese crescenti.
 */
export function createCloudDataSource(user: AccountUser): CloudDataSource {
  const key = storageKey(user.id);
  const stored = readStored(key);
  let householdId = stored.householdId;
  let snapshot = stored.snapshot;
  // Dopo l'uscita una sincronizzazione ancora in corso non deve riscrivere la copia locale cancellata.
  let disposed = false;

  const write = () => {
    if (disposed) return true;
    try {
      localStorage.setItem(key, JSON.stringify({ householdId, snapshot } satisfies Stored));
      return true;
    } catch {
      return false;
    }
  };

  let ready: Promise<Remote> | null = null;
  const connect = () =>
    (ready ??= getSupabase()
      .then(async (supabase) => {
        if (!householdId) {
          householdId = await ensureHousehold(supabase);
          write();
        }
        return createSupabaseRemote(supabase, householdId);
      })
      .catch((error: unknown) => {
        ready = null;
        throw error;
      }));

  const remote: Remote = {
    push: async (table, rows) => (await connect()).push(table, rows),
    pull: async (table, since, limit) => (await connect()).pull(table, since, limit),
  };

  const engine = new SyncEngine({
    remote,
    initial: snapshot,
    save: (next) => {
      snapshot = next;
      return write();
    },
  });

  const listeners = new Set<() => void>();
  let state: CloudSyncState = computeState();
  function computeState(): CloudSyncState {
    const status = engine.getStatus();
    return { online: navigator.onLine, syncing: status.syncing, pending: engine.getPendingCount(), error: status.error, lastSyncedAt: status.lastSyncedAt };
  }
  const refresh = () => {
    const next = computeState();
    const changed = (Object.keys(next) as (keyof CloudSyncState)[]).some((k) => next[k] !== state[k]);
    if (changed) state = next;
    listeners.forEach((listener) => listener());
  };
  const unsubscribeEngine = engine.subscribe(refresh);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let needsFull = true;

  const run = async () => {
    clearTimeout(timer);
    if (disposed || !navigator.onLine) return refresh();
    const full = needsFull;
    await engine.sync({ full });
    if (disposed) return;
    if (engine.getStatus().error) {
      failures += 1;
      timer = setTimeout(() => void run(), Math.min(MAX_RETRY_MS, 2000 * 2 ** (failures - 1)));
    } else {
      failures = 0;
      if (full) needsFull = false;
      if (engine.getPendingCount() > 0) timer = setTimeout(() => void run(), PUSH_DELAY_MS);
    }
  };
  const later = (delay: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void run(), delay);
  };

  const onOnline = () => void run();
  const onOffline = () => refresh();
  const onVisible = () => {
    if (document.visibilityState === 'visible') void run();
  };
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  document.addEventListener('visibilitychange', onVisible);
  const poll = setInterval(() => void run(), POLL_MS);
  void run();

  return {
    getData: engine.getData,
    getSaveFailed: engine.getSaveFailed,
    update(change) {
      engine.update(change);
      later(PUSH_DELAY_MS);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSyncState: () => state,
    syncNow: () => void run(),
    dispose() {
      disposed = true;
      clearTimeout(timer);
      clearInterval(poll);
      unsubscribeEngine();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
    },
    clearLocal() {
      try {
        localStorage.removeItem(key);
      } catch {
        // niente da cancellare
      }
    },
  };
}
