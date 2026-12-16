import type { Row, Table } from './rows';

/** Una riga come arriva dal database, con il suo numero di revisione. */
export interface RemoteRow {
  row: Row;
  deleted: boolean;
  /** Cresce a ogni scrittura sul database: serve per chiedere solo le novità. */
  rev: number;
}

export interface PushRow {
  row: Row;
  deleted: boolean;
}

/** Ciò che il motore chiede al database. L'implementazione con Supabase sta nella webapp. */
export interface Remote {
  /** Scrive (o aggiorna) le righe; le cancellazioni restano come righe con `deleted`. */
  push(table: Table, rows: readonly PushRow[]): Promise<void>;
  /** Righe con revisione maggiore di `sinceRev`, in ordine di revisione, al massimo `limit`. */
  pull(table: Table, sinceRev: number, limit: number): Promise<RemoteRow[]>;
}
