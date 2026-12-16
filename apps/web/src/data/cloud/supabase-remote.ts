import type { SupabaseClient } from '@supabase/supabase-js';
import { KEY_COLUMNS, type PushRow, type Remote, type RemoteRow, type Row, type Table } from '@diet-app/sync';

/** Oltre questo tempo una richiesta si considera fallita: con rete scarsa si riprova più tardi. */
const TIMEOUT_MS = 10_000;

const SERVICE_COLUMNS = new Set(['household_id', 'rev', 'deleted', 'updated_at']);

const withTimeout = () => AbortSignal.timeout(TIMEOUT_MS);

/** Il database del motore di sincronizzazione, sulle tabelle Supabase della famiglia. */
export function createSupabaseRemote(supabase: SupabaseClient, householdId: string): Remote {
  return {
    async push(table: Table, rows: readonly PushRow[]) {
      const payload = rows.map(({ row, deleted }) => ({ ...row, household_id: householdId, deleted }));
      const { error } = await supabase
        .from(table)
        .upsert(payload, { onConflict: ['household_id', ...KEY_COLUMNS[table]].join(',') })
        .abortSignal(withTimeout());
      if (error) throw new Error(error.message);
    },

    async pull(table: Table, sinceRev: number, limit: number): Promise<RemoteRow[]> {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('household_id', householdId)
        .gt('rev', sinceRev)
        .order('rev', { ascending: true })
        .limit(limit)
        .abortSignal(withTimeout());
      if (error) throw new Error(error.message);
      return (data ?? []).map((record: Record<string, unknown>) => {
        const row: Record<string, unknown> = {};
        for (const [column, value] of Object.entries(record)) if (!SERVICE_COLUMNS.has(column)) row[column] = value;
        return { row: row as Row, deleted: record.deleted === true, rev: Number(record.rev) };
      });
    },
  };
}

/** La famiglia dell'utente: la crea al primo accesso. */
export async function ensureHousehold(supabase: SupabaseClient): Promise<string> {
  const { data, error } = await supabase.rpc('ensure_household').abortSignal(withTimeout());
  if (error) throw new Error(error.message);
  if (typeof data !== 'string') throw new Error('Famiglia non trovata');
  return data;
}
