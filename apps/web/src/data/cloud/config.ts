/** Configurazione di Supabase, dalle variabili di build. `null` se l'app è solo demo. */
export const cloudConfig: { url: string; anonKey: string } | null =
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    ? { url: import.meta.env.VITE_SUPABASE_URL, anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY }
    : null;

/** Schema Postgres con le tabelle dell'app (va esposto nelle impostazioni Data API di Supabase). */
export const DB_SCHEMA = 'diet_app';

/** Indirizzo a cui torna il link di accesso ricevuto via email. */
export const loginRedirectUrl = () => `${window.location.origin}${import.meta.env.BASE_URL}accedi`;
