export type SyncTone = 'ok' | 'busy' | 'pending' | 'offline' | 'error';

export interface SyncStatusInput {
  online: boolean;
  syncing: boolean;
  pending: number;
  error: string | null;
}

const changes = (n: number) => (n === 1 ? '1 modifica da inviare' : `${n} modifiche da inviare`);

/** Frase breve e colore dell'indicatore di sincronizzazione. */
export function describeSync({ online, syncing, pending, error }: SyncStatusInput): { label: string; tone: SyncTone } {
  if (!online) return { label: pending ? `Offline · ${changes(pending)}` : 'Offline · i dati sono su questo dispositivo', tone: 'offline' };
  if (syncing) return { label: 'Sincronizzazione…', tone: 'busy' };
  if (error) return { label: pending ? `Non sincronizzato · ${changes(pending)}` : 'Non sincronizzato · riprovo tra poco', tone: 'error' };
  if (pending) return { label: changes(pending), tone: 'pending' };
  return { label: 'Sincronizzato', tone: 'ok' };
}
