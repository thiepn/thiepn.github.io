import { HUB_STORAGE_KEY } from './utils/store';
import { browserStorage } from './utils/browserStorage';
import type { HubState } from './types/hub';

declare global {
  interface Window { __hubStart?: { raw: string | null; saved?: Partial<HubState> } }
}

// Reuse the locale preload snapshot. Development builds skip that inline script.
export function readStartup() {
  let raw: string | null = null;
  try {
    if (window.__hubStart) return window.__hubStart;
    raw = browserStorage()?.getItem(HUB_STORAGE_KEY) ?? null;
    return { raw, saved: JSON.parse(raw ?? 'null') as Partial<HubState> | null };
  } catch {
    return { raw, saved: null };
  } finally {
    delete window.__hubStart;
  }
}
