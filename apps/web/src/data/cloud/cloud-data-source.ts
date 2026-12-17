import { mergeAppData, type AppData } from '@diet-app/nutrition';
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
/** Dati da portare nella famiglia dopo esserci entrati con un invito. */
const pendingMergeKey = (userId: string) => `diet-app:cloud:${userId}:pending-merge`;

/**
 * Prepara l'ingresso in un'altra famiglia: mette da parte i dati attuali, da unire a quelli
 * della famiglia nuova alla prima sincronizzazione, e cancella la copia locale.
 * Dopo serve ricaricare l'app, così la sorgente riparte dalla famiglia nuova.
 */
export function prepareHouseholdSwitch(userId: string, carry: AppData | null): void {
  if (carry) localStorage.setItem(pendingMergeKey(userId), JSON.stringify(carry));
  localStorage.removeItem(storageKey(userId));
}

function readPendingMerge(userId: string): AppData | null {
  try {
    const raw = localStorage.getItem(pendingMergeKey(userId));
    return raw ? (JSON.parse(raw) as AppData) : null;
  } catch {
    return null;
  }
}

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

  // La famiglia si controlla una volta per avvio (e di nuovo dopo un errore): l'account può
  // essere entrato in un'altra famiglia, o esserne stato tolto, da un altro dispositivo.
  let ready: Promise<Remote> | null = null;
  const connect = () =>
    (ready ??= getSupabase()
      .then(async (supabase) => {
        const current = await ensureHousehold(supabase);
        if (householdId && current !== householdId) {
          engine.reset();
          needsFull = true;
        }
        householdId = current;
        write();
        return createSupabaseRemote(supabase, current);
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
  // Vero mentre si controlla la famiglia, prima della sincronizzazione vera e propria.
  let checking = false;
  let state: CloudSyncState = computeState();
  function computeState(): CloudSyncState {
    const status = engine.getStatus();
    return { online: navigator.onLine, syncing: status.syncing || checking, pending: engine.getPendingCount(), error: status.error, lastSyncedAt: status.lastSyncedAt };
  }
  const refresh = () => {
    const next = computeState();
    const changed = (Object.keys(next) as (keyof CloudSyncState)[]).some((k) => next[k] !== state[k]);
    if (changed) state = next;
    listeners.forEach((listener) => listener());
  };
  const unsubscribeEngine = engine.subscribe(refresh);

  const applyPendingMerge = () => {
    const carry = readPendingMerge(user.id);
    if (!carry) return;
    engine.update((data) => mergeAppData(data, carry));
    try {
      localStorage.removeItem(pendingMergeKey(user.id));
    } catch {
      // al prossimo avvio l'unione non cambia nulla: non sovrascrive dati presenti
    }
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let needsFull = true;

  const run = async () => {
    clearTimeout(timer);
    if (disposed || !navigator.onLine) return refresh();
    // prima la famiglia: se è cambiata il motore riparte vuoto (l'errore lo segnala sync)
    checking = true;
    refresh();
    await connect().catch(() => undefined);
    checking = false;
    if (disposed) return;
    const full = needsFull;
    await engine.sync({ full });
    if (disposed) return;
    if (engine.getStatus().error) {
      ready = null;
      failures += 1;
      timer = setTimeout(() => void run(), Math.min(MAX_RETRY_MS, 2000 * 2 ** (failures - 1)));
    } else {
      failures = 0;
      if (full) needsFull = false;
      applyPendingMerge();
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
    if (document.visibilityState !== 'visible') return;
    ready = null; // al ritorno nell'app si ricontrolla anche la famiglia
    void run();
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
        localStorage.removeItem(pendingMergeKey(user.id));
      } catch {
        // niente da cancellare
      }
    },
  };
}
