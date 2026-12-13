import type { HubState } from '../types/hub';
import { HUB_STORAGE_KEY } from './store';
import { validateHubBackupJson } from './validation';

export type CrossTabWriteResult =
  | { status: 'saved'; serialized: string }
  | { status: 'conflict'; externalSerialized: string; externalState: HubState }
  | { status: 'error' };

/**
 * Checks whether localStorage was modified by another tab since this tab's last
 * read or write. Prevents silent cross-tab overwrites while remaining 100%
 * compatible with the single-key `thiepn_hub_v1_state` storage contract.
 */
export function reconcileCrossTabWrite(params: {
  nextState: HubState;
  lastKnownSerialized: string | null;
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
  force?: boolean;
}): CrossTabWriteResult {
  const { nextState, lastKnownSerialized, storage, force = false } = params;
  if (!storage) return { status: 'error' };

  try {
    const nextSerialized = JSON.stringify(nextState);
    if (!force && lastKnownSerialized !== null) {
      const currentRaw = storage.getItem(HUB_STORAGE_KEY);
      if (currentRaw !== null && currentRaw !== lastKnownSerialized && currentRaw !== nextSerialized) {
        const validated = validateHubBackupJson(currentRaw, { preserveRunningFocus: true });
        if (validated.ok) {
          return {
            status: 'conflict',
            externalSerialized: currentRaw,
            externalState: validated.state,
          };
        }
      }
    }
    storage.setItem(HUB_STORAGE_KEY, nextSerialized);
    return { status: 'saved', serialized: nextSerialized };
  } catch {
    return { status: 'error' };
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
