import type { RequestSync } from '../utils/accountSync';

export type AccountSyncMode = 'local' | 'cloud';

// Fail closed: account data stays in this browser unless cloud sync is
// explicitly enabled after the production RPC migrations are installed.
export function resolveAccountSyncMode(value: unknown): AccountSyncMode {
  return value === 'cloud' ? 'cloud' : 'local';
}

export const ACCOUNT_SYNC_MODE = resolveAccountSyncMode(import.meta.env.VITE_ACCOUNT_SYNC_MODE);

/** Keep the RPC boundary closed in local mode, even if a caller regresses. */
export function guardAccountRequest(mode: AccountSyncMode, request: RequestSync): RequestSync {
  return (uid, revision, data) => {
    if (mode !== 'cloud') return Promise.reject(new Error('Cloud account operations are unavailable in local-only mode.'));
    return request(uid, revision, data);
  };
}
