/**
 * Suggerimento "imposta una password", per utente e solo su questo dispositivo: `show` dopo un
 * accesso con il link via email, `done` quando è stato chiuso o la password è stata impostata.
 * L'app non può sapere se una password esiste già: Supabase non lo dice.
 */
const keyOf = (userId: string) => `diet-app:password-hint:${userId}`;

function read(userId: string): string | null {
  try {
    return localStorage.getItem(keyOf(userId));
  } catch {
    return null;
  }
}

function write(userId: string, value: 'show' | 'done'): void {
  try {
    localStorage.setItem(keyOf(userId), value);
  } catch {
    // senza salvataggio il suggerimento semplicemente non si ricorda
  }
}

/** Dopo un accesso con il link: mostra il suggerimento, se non è già stato chiuso. */
export function markLinkLogin(userId: string): void {
  if (read(userId) !== 'done') write(userId, 'show');
}

export const shouldHintPassword = (userId: string): boolean => read(userId) === 'show';

/** Non mostrare più il suggerimento a questo utente su questo dispositivo. */
export const closePasswordHint = (userId: string): void => write(userId, 'done');
