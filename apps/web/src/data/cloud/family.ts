import { getSupabase } from './client';

/** Oltre questo tempo una richiesta si considera fallita. */
const TIMEOUT_MS = 10_000;

export type FamilyRole = 'owner' | 'member';

export interface FamilyMember {
  userId: string;
  email: string;
  role: FamilyRole;
  joinedAt: string;
  isMe: boolean;
}

export interface FamilyInvite {
  code: string;
  createdAt: string;
  expiresAt: string;
}

/** Cosa succederebbe usando un codice d'invito. */
export type InviteStatus = 'ok' | 'unknown' | 'expired' | 'used' | 'already_member' | 'owner_with_members';

export interface InviteInfo {
  status: InviteStatus;
  /** Email del titolare della famiglia (se il codice esiste). */
  ownerEmail: string | null;
  members: number;
}

/** Problemi che il database segnala con un codice, da tradurre per chi usa l'app. */
export type FamilyProblem = Exclude<InviteStatus, 'ok'> | 'not_owner' | 'cannot_remove_self' | 'owner_cannot_leave' | 'other';

const PROBLEMS: readonly FamilyProblem[] = ['unknown', 'expired', 'used', 'already_member', 'owner_with_members', 'not_owner', 'cannot_remove_self', 'owner_cannot_leave'];

/** Il codice del problema in un errore delle funzioni di famiglia. */
export function familyProblem(error: unknown): FamilyProblem {
  const message = error instanceof Error ? error.message : String(error);
  const code = message.replace(/^invite_/, '');
  return (PROBLEMS as readonly string[]).includes(code) ? (code as FamilyProblem) : 'other';
}

async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc(name, args).abortSignal(AbortSignal.timeout(TIMEOUT_MS));
  if (error) throw new Error(error.message);
  return data as T;
}

/** Codice come lo mostra l'app: maiuscolo, con il trattino (K7P-3QMX). */
export function normalizeInviteCode(raw: string): string {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return compact.length === 7 ? `${compact.slice(0, 3)}-${compact.slice(3)}` : compact;
}

export async function fetchMembers(): Promise<FamilyMember[]> {
  const rows = await call<{ user_id: string; email: string; role: FamilyRole; joined_at: string; is_me: boolean }[]>('household_members_list');
  return (rows ?? []).map((r) => ({ userId: r.user_id, email: r.email, role: r.role, joinedAt: r.joined_at, isMe: r.is_me }));
}

export async function fetchInvites(): Promise<FamilyInvite[]> {
  const rows = await call<{ code: string; created_at: string; expires_at: string }[]>('list_invites');
  return (rows ?? []).map((r) => ({ code: r.code, createdAt: r.created_at, expiresAt: r.expires_at }));
}

export async function createInvite(): Promise<FamilyInvite> {
  const rows = await call<{ code: string; expires_at: string }[] | { code: string; expires_at: string }>('create_invite');
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (!row) throw new Error('Invito non creato');
  return { code: row.code, createdAt: new Date().toISOString(), expiresAt: row.expires_at };
}

export const revokeInvite = (code: string) => call<null>('revoke_invite', { invite_code: code });
export const removeMember = (userId: string) => call<null>('remove_member', { member: userId });
export const leaveHousehold = () => call<null>('leave_household');
export const joinHousehold = (code: string) => call<string>('join_household', { invite_code: code });

export async function fetchInviteInfo(code: string): Promise<InviteInfo> {
  const data = await call<{ status: InviteStatus; owner_email?: string | null; members?: number }>('invite_info', { invite_code: code });
  return { status: data.status, ownerEmail: data.owner_email ?? null, members: data.members ?? 0 };
}
