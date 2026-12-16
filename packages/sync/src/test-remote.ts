import type { PushRow, Remote, RemoteRow } from './remote';
import { rowKey, type Row, type Table } from './rows';

/**
 * Database finto per i test: assegna una revisione crescente a ogni scrittura, come il trigger
 * di Postgres, e può fallire a comando o restituire i jsonb con le chiavi riordinate.
 */
export class MemoryRemote implements Remote {
  private rev = 0;
  readonly tables: Record<Table, Map<string, RemoteRow>> = {
    participants: new Map(),
    recipes: new Map(),
    meals: new Map(),
    shopping_checks: new Map(),
    shopping_extras: new Map(),
  };
  offline = false;
  /** Se impostata, `push` aspetta questa promessa prima di scrivere. */
  gate: Promise<void> | null = null;

  async push(table: Table, rows: readonly PushRow[]): Promise<void> {
    if (this.offline) throw new Error('offline');
    if (this.gate) await this.gate;
    for (const { row, deleted } of rows) this.tables[table].set(rowKey(table, row), { row: reverseKeys(row), deleted, rev: ++this.rev });
  }

  async pull(table: Table, sinceRev: number, limit: number): Promise<RemoteRow[]> {
    if (this.offline) throw new Error('offline');
    return [...this.tables[table].values()].filter((r) => r.rev > sinceRev).sort((a, b) => a.rev - b.rev).slice(0, limit);
  }
}

/** Come Postgres con i jsonb: stessi valori, chiavi in un altro ordine. */
function reverseKeys(row: Row): Row {
  const deep = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(deep);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, deep(v)]));
    return value;
  };
  return deep(row) as Row;
}
