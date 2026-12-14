import { LIVE_CACHE_KEY } from './browserStorage';
import type { HubState } from '../types/hub';
import { HUB_STORAGE_KEY } from './store';
import { validateHubBackupJson } from './validation';

export type CrossTabWriteResult =
  | { status: 'saved'; serialized: string }
  | { status: 'conflict'; externalSerialized: string; externalState: HubState }
  | { status: 'error'; quota?: boolean };

/**
 * Checks whether localStorage was modified by another tab since this tab's last
 * read or write. Prevents silent cross-tab overwrites while remaining 100%
 * compatible with the single-key `thiepn_hub_v1_state` storage contract.
 */
export function reconcileCrossTabWrite(params: {
  nextState: HubState;
  lastKnownSerialized: string | null;
  storage?: Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;
  force?: boolean;
}): CrossTabWriteResult {
  const { nextState, lastKnownSerialized, storage, force = false } = params;
  if (!storage) return { status: 'error' };

  let retried = false;
  while (true) {
    try {
      const current = storage.getItem(HUB_STORAGE_KEY);
      const serialized = JSON.stringify(nextState);
      if (current === serialized) return { status: 'saved', serialized };
      if (!force && current !== null && current !== lastKnownSerialized) {
        const validated = validateHubBackupJson(current, { preserveRunningFocus: true });
        if (!validated.ok) return { status: 'error' };
        return { status: 'conflict', externalSerialized: current, externalState: validated.state };
      }
      storage.setItem(HUB_STORAGE_KEY, serialized);
      return { status: 'saved', serialized };
    } catch (error) {
      if ((error as Error)?.name !== 'QuotaExceededError') return { status: 'error' };
      // Only evict disposable responses. Recheck for concurrent edits before retrying.
      try {
        if (retried || !storage.removeItem || storage.getItem(LIVE_CACHE_KEY) === null) {
          return { status: 'error', quota: true };
        }
        storage.removeItem(LIVE_CACHE_KEY);
        retried = true;
      } catch {
        return { status: 'error' };
      }
    }
  }
}

export function parseExternalStorageEvent(params: {
  key: string | null;
  newValue: string | null;
  lastKnownSerialized: string | null;
}): { ok: true; state: HubState; serialized: string } | { ok: false } {
  const { key, newValue, lastKnownSerialized } = params;
  if (key !== HUB_STORAGE_KEY || !newValue || newValue === lastKnownSerialized) {
    return { ok: false };
  }
  const validated = validateHubBackupJson(newValue, { preserveRunningFocus: true });
  if (!validated.ok) return { ok: false };
  return { ok: true, state: validated.state, serialized: newValue };
}
