export type SaveProblemReason = 'full' | 'unavailable';

export interface SaveProblem {
  reason: SaveProblemReason;
  /** Spazio occupato in localStorage da questo sito (caratteri, che il browser conta come byte). */
  usedBytes: number;
  mode: 'demo' | 'cloud';
}

/** "4,9 MB" o "820 KB". */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toLocaleString('it-IT', { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** L'avviso da mostrare quando il browser non ha salvato l'ultima modifica. */
export function describeSaveProblem({ reason, usedBytes, mode }: SaveProblem): string {
  if (reason === 'unavailable') {
    return mode === 'cloud'
      ? 'Questo browser non permette di salvare dati (navigazione privata o salvataggio disattivato): le modifiche vengono inviate all’account, ma su questo dispositivo restano solo finché la pagina è aperta.'
      : 'Questo browser non permette di salvare dati (navigazione privata o salvataggio disattivato): le modifiche della demo restano solo finché la pagina è aperta.';
  }
  const used = `${formatBytes(usedBytes)} occupati`;
  return mode === 'cloud'
    ? `Lo spazio del browser è pieno (${used}): l’ultima modifica non è salvata su questo dispositivo, ma viene inviata all’account appena sei online. Non chiudere la pagina finché non risulta sincronizzata.`
    : `Lo spazio del browser è pieno (${used}): l’ultima modifica della demo resta solo finché la pagina è aperta. Libera spazio nel browser o passa a un account per non perderla.`;
}
