/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Indirizzo del progetto Supabase; senza, l'app offre solo la demo. */
  readonly VITE_SUPABASE_URL?: string;
  /** Chiave pubblica (anon/publishable) del progetto: è protetta dalle regole RLS del database. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
