import { joinUrl } from '@/routes';

export type ShareOutcome = 'shared' | 'copied' | 'failed';

/** Messaggio dell'invito, con il link e il codice da scrivere a mano. */
export function inviteText(code: string): string {
  return `Unisciti alla mia famiglia su Diet App: ${joinUrl(code)} (codice ${code})`;
}

export async function copyInvite(code: string): Promise<ShareOutcome> {
  try {
    await navigator.clipboard.writeText(joinUrl(code));
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** Condivide con il menu del telefono; dove non c'è, copia il link. */
export async function shareInvite(code: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Invito in famiglia', text: inviteText(code), url: joinUrl(code) });
      return 'shared';
    } catch (error) {
      // annullato da chi usa l'app: nessun messaggio
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
    }
  }
  return copyInvite(code);
}

/** "scade il 24 dicembre". */
export function expiryLabel(expiresAt: string): string {
  return `scade il ${new Date(expiresAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`;
}
