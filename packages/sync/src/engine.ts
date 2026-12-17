import type { AppData } from '@diet-app/nutrition';
import { acknowledge, changeId, diffRows, enqueue, type Change, type Outbox } from './changes';
import type { Remote, RemoteRow } from './remote';
import { TABLES, emptyRowSet, fromRows, rowKey, toRows, type Row, type RowSet, type Table } from './rows';

/** Tutto ciò che il motore salva sul dispositivo per ripartire anche offline. */
export interface SyncSnapshot {
  rows: RowSet;
  outbox: Outbox;
  /** Revisione più alta già scaricata, per tabella. */
  cursors: Readonly<Record<Table, number>>;
  nextSeq: number;
}

export const emptySnapshot = (): SyncSnapshot => ({
  rows: emptyRowSet(),
  outbox: {},
  cursors: { participants: 0, recipes: 0, meals: 0, shopping_checks: 0, shopping_extras: 0 },
  nextSeq: 1,
});

/** Uno stato salvato prima che esistesse una tabella non ne ha righe né cursore: partono vuoti. */
function withAllTables(snapshot: SyncSnapshot): SyncSnapshot {
  const empty = emptySnapshot();
  return { ...snapshot, rows: { ...empty.rows, ...snapshot.rows }, cursors: { ...empty.cursors, ...snapshot.cursors } };
}

export interface SyncStatus {
  syncing: boolean;
  /** Messaggio dell'ultimo tentativo fallito; `null` se è andato bene. */
  error: string | null;
  /** Quando è finita l'ultima sincronizzazione riuscita (ms). */
  lastSyncedAt: number | null;
}

export interface SyncEngineOptions {
  remote: Remote;
  initial?: SyncSnapshot | null;
  /** Salva lo stato sul dispositivo; `false` se non ci è riuscito. */
  save: (snapshot: SyncSnapshot) => boolean;
  /** Righe per richiesta. */
  pageSize?: number;
  now?: () => number;
}

/**
 * Dati locali sempre disponibili più una coda di modifiche da inviare.
 * `update` agisce subito in locale; `sync` invia la coda e poi scarica le novità.
 * Se una riga ha una modifica locale in coda, quella scaricata viene ignorata:
 * vince l'ultima scrittura arrivata al database, riga per riga.
 */
export class SyncEngine {
  private state: SyncSnapshot;
  private data: AppData;
  private saveFailed = false;
  private status: SyncStatus = { syncing: false, error: null, lastSyncedAt: null };
  private readonly listeners = new Set<() => void>();
  private running: Promise<void> | null = null;
  private rerun: { full: boolean } | null = null;
  private readonly remote: Remote;
  private readonly save: (snapshot: SyncSnapshot) => boolean;
  private readonly pageSize: number;
  private readonly now: () => number;

  constructor(options: SyncEngineOptions) {
    this.remote = options.remote;
    this.save = options.save;
    this.pageSize = options.pageSize ?? 500;
    this.now = options.now ?? Date.now;
    this.state = withAllTables(options.initial ?? emptySnapshot());
    this.data = fromRows(this.state.rows);
  }

  getData = (): AppData => this.data;
  getSaveFailed = (): boolean => this.saveFailed;
  getStatus = (): SyncStatus => this.status;
  getSnapshot = (): SyncSnapshot => this.state;
  getPendingCount = (): number => Object.keys(this.state.outbox).length;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Applica una trasformazione pura ai dati e mette in coda le righe cambiate. */
  update = (change: (data: AppData) => AppData): void => {
    const rows = toRows(change(this.data));
    const changes = diffRows(this.state.rows, rows, this.state.nextSeq);
    this.state = { ...this.state, rows, outbox: enqueue(this.state.outbox, changes), nextSeq: this.state.nextSeq + changes.length };
    this.data = fromRows(rows);
    this.persist();
  };

  /**
   * Riparte da zero: dati, coda e cursori vuoti. Serve quando l'account passa a un'altra
   * famiglia: righe e modifiche di quella vecchia non vanno mescolate alla nuova.
   */
  reset = (): void => {
    this.state = emptySnapshot();
    this.data = fromRows(this.state.rows);
    this.persist();
  };

  /**
   * Invia la coda e scarica le novità. Con `full` riscarica tutto (all'avvio, per sicurezza).
   * Se è già in corso, ne accoda un'altra al termine. Non lancia: l'errore finisce nello stato.
   */
  sync = (options: { full?: boolean } = {}): Promise<void> => {
    const full = options.full ?? false;
    if (this.running) {
      this.rerun = { full: full || (this.rerun?.full ?? false) };
      return this.running;
    }
    this.running = this.run(full).finally(() => {
      this.running = null;
      const again = this.rerun;
      this.rerun = null;
      if (again) void this.sync(again);
    });
    return this.running;
  };

  private async run(full: boolean) {
    this.setStatus({ syncing: true });
    try {
      await this.push();
      await this.pull(full);
      this.setStatus({ syncing: false, error: null, lastSyncedAt: this.now() });
    } catch (error) {
      this.setStatus({ syncing: false, error: error instanceof Error ? error.message : String(error) });
    }
  }

  private async push() {
    const queued = Object.values(this.state.outbox).sort((a, b) => a.seq - b.seq);
    for (const table of TABLES) {
      const changes = queued.filter((c) => c.table === table);
      for (let start = 0; start < changes.length; start += this.pageSize) {
        const batch: Change[] = changes.slice(start, start + this.pageSize);
        await this.remote.push(table, batch.map((c) => ({ row: c.row, deleted: c.deleted })));
        this.state = { ...this.state, outbox: acknowledge(this.state.outbox, batch) };
        this.persist();
      }
    }
  }

  private async pull(full: boolean) {
    for (const table of TABLES) {
      let since = full ? 0 : this.state.cursors[table];
      for (;;) {
        const page = await this.remote.pull(table, since, this.pageSize);
        if (page.length > 0) {
          since = Math.max(since, ...page.map((r) => r.rev));
          this.apply(table, page, since);
        }
        if (page.length < this.pageSize) break;
      }
    }
  }

  private apply(table: Table, page: readonly RemoteRow[], cursor: number) {
    const rows: Record<string, Row> = { ...this.state.rows[table] };
    for (const remote of page) {
      const key = rowKey(table, remote.row);
      if (changeId(table, key) in this.state.outbox) continue;
      if (remote.deleted) delete rows[key];
      else rows[key] = remote.row;
    }
    const nextRows = { ...this.state.rows, [table]: rows };
    this.state = { ...this.state, rows: nextRows, cursors: { ...this.state.cursors, [table]: cursor } };
    this.data = fromRows(nextRows);
    this.persist();
  }

  private persist() {
    this.saveFailed = !this.save(this.state);
    this.emit();
  }

  private setStatus(patch: Partial<SyncStatus>) {
    this.status = { ...this.status, ...patch };
    this.emit();
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }
}
