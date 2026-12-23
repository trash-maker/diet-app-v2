import { cloudConfig, loginRedirectUrl } from './config';
import { getSupabase } from './client';
import { markLinkLogin } from '../password-hint';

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
  // Va letto prima che Supabase tolga la sessione dall'indirizzo.
  let fromLink = new URLSearchParams(window.location.hash.slice(1)).has('access_token');
  void getSupabase()
    .then((supabase) => {
      supabase.auth.onAuthStateChange((_event, session) => {
        const user = session?.user;
        if (user && fromLink) markLinkLogin(user.id);
        fromLink = false;
        set(user ? { status: 'signedIn', user: { id: user.id, email: user.email ?? '' } } : { status: 'signedOut' });
      });
    })
    .catch(() => set({ status: 'signedOut' }));
}

const errorCode = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';

const isRateLimited = (error: unknown): boolean =>
  errorCode(error).startsWith('over_') || (error instanceof Error && /rate limit/i.test(error.message));

/** Perché non è partito il link: indirizzo non abilitato, troppe richieste o altro. */
export type LoginLinkProblem = 'notAllowed' | 'rateLimited' | 'other';

/**
 * Classifica l'errore di `sendLoginLink`. Con le iscrizioni chiuse su Supabase un indirizzo
 * mai invitato riceve `otp_disabled` / `signup_disabled` ("Signups not allowed for otp").
 */
export function loginLinkProblem(error: unknown): LoginLinkProblem {
  const code = errorCode(error);
  const message = error instanceof Error ? error.message : '';
  if (code === 'otp_disabled' || code === 'signup_disabled' || /signups? not allowed/i.test(message)) return 'notAllowed';
  if (isRateLimited(error)) return 'rateLimited';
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

/** Accede con email e password; la password si imposta dall'app, dopo un accesso con il link. */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Perché l'accesso con password non è riuscito. */
export type PasswordLoginProblem = 'invalid' | 'rateLimited' | 'other';

/** Classifica l'errore di `signInWithPassword`. Supabase non dice se l'indirizzo esiste: neanche l'app. */
export function passwordLoginProblem(error: unknown): PasswordLoginProblem {
  if (['invalid_credentials', 'email_not_confirmed'].includes(errorCode(error))) return 'invalid';
  return isRateLimited(error) ? 'rateLimited' : 'other';
}

/** Imposta o cambia la password dell'utente collegato. */
export async function setPassword(password: string): Promise<void> {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.updateUser({ password });
  // Riscrivere la password che si ha già non è un errore per chi usa l'app.
  if (error && errorCode(error) !== 'same_password') throw error;
}

/**
 * Perché la password non è stata salvata. `loginAgain`: Supabase vuole un accesso recente,
 * o la sessione non vale più.
 */
export type SetPasswordProblem = 'weak' | 'loginAgain' | 'rateLimited' | 'other';

/** Classifica l'errore di `setPassword`. */
export function setPasswordProblem(error: unknown): SetPasswordProblem {
  const code = errorCode(error);
  if (code === 'weak_password') return 'weak';
  if (code.startsWith('reauthentication') || code.startsWith('session_') || (error instanceof Error && error.name === 'AuthSessionMissingError')) return 'loginAgain';
  return isRateLimited(error) ? 'rateLimited' : 'other';
}

/** Esce su questo dispositivo (la sessione sugli altri resta). */
export async function signOut(): Promise<void> {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: 'local' });
}
