import { useCallback, useEffect, useState } from 'react';
import {
  createInvite,
  familyProblem,
  fetchInvites,
  fetchMembers,
  leaveHousehold,
  removeMember,
  revokeInvite,
  type FamilyInvite,
  type FamilyMember,
} from '@/data';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; members: FamilyMember[]; invites: FamilyInvite[] };

/** Messaggio per chi usa l'app, mai il testo tecnico del database. */
export function familyErrorMessage(error: unknown): string {
  if (!navigator.onLine) return 'Sei offline: per gestire la famiglia serve la connessione.';
  switch (familyProblem(error)) {
    case 'not_owner':
      return 'Solo il titolare della famiglia può farlo.';
    case 'owner_cannot_leave':
      return 'Il titolare non può uscire dalla sua famiglia.';
    case 'cannot_remove_self':
      return 'Il titolare non può togliersi dalla famiglia.';
    default:
      return 'Operazione non riuscita: riprova tra poco.';
  }
}

/** Membri e inviti della famiglia, letti dal database (non sono nei dati sincronizzati). */
export function useFamily(enabled: boolean) {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const members = await fetchMembers();
      const isOwner = members.some((m) => m.isMe && m.role === 'owner');
      const invites = isOwner ? await fetchInvites() : [];
      setLoad({ status: 'ready', members, invites });
    } catch {
      setLoad({ status: 'error' });
    }
  }, []);

  useEffect(() => {
    if (enabled) void reload();
  }, [enabled, reload]);

  /** Esegue un'azione e ricarica; `false` se è fallita (il messaggio va in `error`). */
  const act = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T | undefined> => {
      setError(null);
      try {
        const result = await action();
        await reload();
        return result;
      } catch (e) {
        setError(familyErrorMessage(e));
        return undefined;
      }
    },
    [reload],
  );

  const members = load.status === 'ready' ? load.members : [];
  const me = members.find((m) => m.isMe) ?? null;

  return {
    load,
    error,
    me,
    isOwner: me?.role === 'owner',
    retry: () => {
      setLoad({ status: 'loading' });
      void reload();
    },
    invite: () => act(createInvite),
    revoke: (code: string) => act(() => revokeInvite(code)),
    remove: (userId: string) => act(() => removeMember(userId)),
    /** Esce dalla famiglia; `true` se ci è riuscito. */
    leave: async () => {
      setError(null);
      try {
        await leaveHousehold();
        return true;
      } catch (e) {
        setError(familyErrorMessage(e));
        return false;
      }
    },
  };
}
