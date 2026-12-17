/**
 * Codice d'invito aperto prima di aver fatto l'accesso: si ricorda qui, così dopo il link
 * via email l'app torna alla pagina per unirsi alla famiglia.
 */
const KEY = 'diet-app:join-code';

export function getPendingJoinCode(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setPendingJoinCode(code: string | null): void {
  try {
    if (code) localStorage.setItem(KEY, code);
    else localStorage.removeItem(KEY);
  } catch {
    // vale solo per questa visita
  }
}
