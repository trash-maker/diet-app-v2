import { cloudConfig, loginRedirectUrl } from './config';
import { getSupabase } from './client';

export interface AccountUser {
  id: string;
  email: string;
}

/**
 * Stato dell'accesso. `disabled`: Supabase non configurato; `loading`: si sta leggendo
 * la sessione salvata (non serve la rete); poi `signedOut` o `signedIn`.
 */
export type AuthState =
  | { status: 'disabled' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: AccountUser };

let state: AuthState = cloudConfig ? { status: 'loading' } : { status: 'disabled' };
let started = false;
const listeners = new Set<() => void>();

const set = (next: AuthState) => {
  const same = next.status === state.status && (next.status !== 'signedIn' || (state.status === 'signedIn' && state.user.id === next.user.id));
  state = next;
  if (!same) listeners.forEach((listener) => listener());
};

export const getAuth = (): AuthState => state;

export function subscribeAuth(listener: () => void): () => void {
  listeners.add(listener);
  start();
  return () => listeners.delete(listener);
}

/** Legge la sessione salvata e segue i cambi (login dal link, uscita, altre schede). */
function start() {
  if (started || !cloudConfig) return;
  started = true;
  void getSupabase()
    .then((supabase) => {
      supabase.auth.onAuthStateChange((_event, session) => {
        const user = session?.user;
        set(user ? { status: 'signedIn', user: { id: user.id, email: user.email ?? '' } } : { status: 'signedOut' });
      });
    })
    .catch(() => set({ status: 'signedOut' }));
}

/** Manda il link di accesso; l'account si crea al primo accesso. */
export async function sendLoginLink(email: string): Promise<void> {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: loginRedirectUrl(), shouldCreateUser: true } });
  if (error) throw error;
}

/** Esce su questo dispositivo (la sessione sugli altri resta). */
export async function signOut(): Promise<void> {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: 'local' });
}
