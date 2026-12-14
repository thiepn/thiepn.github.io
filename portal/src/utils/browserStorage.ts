export const LIVE_CACHE_KEY = 'thiepn_portal_live_cache_v1';

export function browserStorage(): Storage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}
