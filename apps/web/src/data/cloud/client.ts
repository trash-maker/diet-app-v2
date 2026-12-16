import type { SupabaseClient } from '@supabase/supabase-js';
import { cloudConfig } from './config';

let client: Promise<SupabaseClient> | null = null;

/** Client Supabase, caricato solo al primo uso: la demo non scarica questo codice. */
export function getSupabase(): Promise<SupabaseClient> {
  if (!cloudConfig) return Promise.reject(new Error('Supabase non è configurato'));
  const { url, anonKey } = cloudConfig;
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
  );
  return client;
}
