import { TABLES, sameRow, type Row, type RowSet, type Table } from './rows';

/**
 * Una modifica da inviare al database. Anche le cancellazioni portano la riga
 * (con `deleted`), così il database può registrarle pure se la riga non l'aveva mai vista.
 */
export interface Change {
  table: Table;
  key: string;
  row: Row;
  deleted: boolean;
  /** Ordine delle modifiche locali: serve per capire se, dopo un invio, ne è arrivata una più recente. */
  seq: number;
}

/** Coda delle modifiche non ancora confermate dal database, una per riga (l'ultima vince). */
export type Outbox = Readonly<Record<string, Change>>;

export const changeId = (table: Table, key: string) => `${table}:${key}`;

/** Le differenze tra due insiemi di righe, numerate a partire da `nextSeq`. */
export function diffRows(before: RowSet, after: RowSet, nextSeq: number): Change[] {
  const changes: Change[] = [];
  let seq = nextSeq;
  for (const table of TABLES) {
    const old = before[table];
    const now = after[table];
    for (const [key, row] of Object.entries(now)) {
      if (!sameRow(old[key], row)) changes.push({ table, key, row, deleted: false, seq: seq++ });
    }
    for (const [key, row] of Object.entries(old)) {
      if (!(key in now)) changes.push({ table, key, row, deleted: true, seq: seq++ });
    }
  }
  return changes;
}

/** Aggiunge modifiche alla coda: per ogni riga resta solo la più recente. */
export function enqueue(outbox: Outbox, changes: readonly Change[]): Outbox {
  if (changes.length === 0) return outbox;
  const next: Record<string, Change> = { ...outbox };
  for (const change of changes) next[changeId(change.table, change.key)] = change;
  return next;
}

/** Toglie dalla coda le modifiche confermate, ma non quelle nel frattempo sostituite da una più recente. */
export function acknowledge(outbox: Outbox, sent: readonly Change[]): Outbox {
  const next: Record<string, Change> = { ...outbox };
  for (const change of sent) {
    const id = changeId(change.table, change.key);
    if (next[id]?.seq === change.seq) delete next[id];
  }
  return next;
}
