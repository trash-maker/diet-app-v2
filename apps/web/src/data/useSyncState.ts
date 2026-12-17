import { useSyncExternalStore } from 'react';
import type { CloudDataSource, CloudSyncState } from './cloud';

const IDLE: CloudSyncState = { online: true, syncing: false, pending: 0, error: null, lastSyncedAt: null };
const noop = () => () => {};

/** Stato della sincronizzazione dell'account, per l'indicatore; neutro fuori dall'account. */
export function useSyncState(cloud: CloudDataSource | null): CloudSyncState {
  return useSyncExternalStore(cloud?.subscribe ?? noop, () => cloud?.getSyncState() ?? IDLE, () => IDLE);
}
