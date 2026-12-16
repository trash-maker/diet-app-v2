import { DB_SCHEMA, cloudConfig } from './config';

async function create(url: string, anonKey: string) {
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, anonKey, {
    db: { schema: DB_SCHEMA },
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}

/** Il client Supabase dell'app, sullo schema `diet_app`. */
export type AppSupabase = Awaited<ReturnType<typeof create>>;

let client: Promise<AppSupabase> | null = null;

/** Client Supabase, caricato solo al primo uso: la demo non scarica questo codice. */
export function getSupabase(): Promise<AppSupabase> {
  if (!cloudConfig) return Promise.reject(new Error('Supabase non è configurato'));
  client ??= create(cloudConfig.url, cloudConfig.anonKey);
  return client;
}
