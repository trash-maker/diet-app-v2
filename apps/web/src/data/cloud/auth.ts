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

/** Perché non è partito il link: indirizzo non abilitato, troppe richieste o altro. */
export type LoginLinkProblem = 'notAllowed' | 'rateLimited' | 'other';

/**
 * Classifica l'errore di `sendLoginLink`. Con le iscrizioni chiuse su Supabase un indirizzo
 * mai invitato riceve `otp_disabled` / `signup_disabled` ("Signups not allowed for otp").
 */
export function loginLinkProblem(error: unknown): LoginLinkProblem {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  const message = error instanceof Error ? error.message : '';
  if (code === 'otp_disabled' || code === 'signup_disabled' || /signups? not allowed/i.test(message)) return 'notAllowed';
  if (code.startsWith('over_') || /rate limit/i.test(message)) return 'rateLimited';
  return 'other';
}

/**
 * Manda il link di accesso. Se le iscrizioni sono aperte su Supabase l'account si crea al primo
 * accesso; se sono chiuse, entra solo chi è stato invitato (lo decide il server, non l'app).
 */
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
