import type {
  ExternalSite,
  HubState,
  OmniboxEnterBehavior,
  PortalAtmosphereId,
  PortalBoard,
  PortalBriefTopic,
  PortalDensityPreset,
  PortalFeedSource,
  PortalLauncherView,
  SavedArticleItem,
} from '../types/hub';
import type { LiveFeedArticle } from './liveFeeds';
import { createDefaultPortalPreferences } from './store';
import {
  validateHubBackupPayload,
  isSafeUrl,
  isValidAppId,
  VALID_EXTERNAL_SITE_CATEGORIES,
  VALID_EXTERNAL_SITE_KINDS,
  VALID_PORTAL_ATMOSPHERES,
} from './validation';

export const TRANSFER_PAYLOAD_VERSION = 'thiepn-xfer-v1';
export const MAX_TRANSFER_ENCODED_CHARS = 90000;
export const MAX_TRANSFER_DECODED_BYTES = 65536;

export interface PortableTransferPayload {
  version: typeof TRANSFER_PAYLOAD_VERSION;
  exportedAt: string;
  counts?: number[];
  externalSites: ExternalSite[];
  customBoards: PortalBoard[];
  pinnedAppIds: string[];
  customFeeds: PortalFeedSource[];
  briefTopics: PortalBriefTopic[];
  briefIncludeCustomRss: boolean;
  mutedNewsKeywords: string[];
  readLater: SavedArticleItem[];
  densityPreset: PortalDensityPreset;
  launcherView: PortalLauncherView;
  atmosphere: PortalAtmosphereId;
  openLinksInNewTab: boolean;
  omniboxEnterBehavior?: OmniboxEnterBehavior;
}

export type TransferDecodeResult =
  | { ok: true; payload: PortableTransferPayload }
  | { ok: false; error: string };

const VALID_BRIEF_TOPICS: readonly PortalBriefTopic[] = ['top', 'tech', 'science'];
const VALID_DENSITY: readonly PortalDensityPreset[] = ['focus', 'balanced', 'command'];
const VALID_LAUNCHER_VIEWS: readonly PortalLauncherView[] = ['grid', 'tiles', 'list'];
const VALID_OMNIBOX_ENTER: readonly OmniboxEnterBehavior[] = ['smart', 'web'];

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array | null {
  const clean = b64url.trim().replace(/\s+/g, '');
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean)) return null;
  const padLen = (4 - (clean.length % 4)) % 4;
  const b64 = clean.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  try {
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
      }
      return out;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  } catch {
    return null;
  }
}

export function buildPortableTransferPayload(state: HubState): PortableTransferPayload {
  const defaults = createDefaultPortalPreferences();
  const portal = state.preferences.portal ?? defaults;
  const payload: PortableTransferPayload = {
    version: TRANSFER_PAYLOAD_VERSION,
    exportedAt: new Date().toISOString(),
    externalSites: (state.externalSites ?? []).map(({workspaceId,visitCount,lastVisitedAt,...site})=>site),
    customBoards: portal.customBoards ?? [],
    pinnedAppIds: state.pinnedAppIds ?? [],
    customFeeds: portal.customFeeds ?? [],
    briefTopics: portal.briefTopics ?? ['top','tech'],
    briefIncludeCustomRss: portal.briefIncludeCustomRss !== false,
    mutedNewsKeywords: portal.mutedNewsKeywords ?? [],
    readLater: portal.readLater ?? [],
    densityPreset: portal.densityPreset ?? defaults.densityPreset ?? 'balanced',
    launcherView: portal.launcherView ?? defaults.launcherView ?? 'tiles',
    atmosphere: portal.atmosphere ?? defaults.atmosphere ?? 'nordic',
    openLinksInNewTab: portal.openLinksInNewTab ?? true,
    omniboxEnterBehavior: portal.omniboxEnterBehavior ?? defaults.omniboxEnterBehavior ?? 'smart',
  };
  return {...payload, counts: counts(payload)};
}

const lists = ['externalSites','customBoards','pinnedAppIds','customFeeds','briefTopics','mutedNewsKeywords','readLater'] as const;
function counts(payload: PortableTransferPayload) {
  return lists.map(key => payload[key].length);
}

function validRecords(payload: PortableTransferPayload) {
  for (const list of [payload.externalSites,payload.customBoards,payload.customFeeds,payload.readLater]) {
    const seen = new Set<string>();
    for (const {id} of list) {
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || id in Object.prototype || seen.has(id)) return false;
      seen.add(id);
    }
  }
  const boards = new Set(payload.customBoards.map(b=>b.id));
  return payload.externalSites.every(s=>!s.boardId || boards.has(s.boardId));
}

export function estimateTransferByteSize(payload: PortableTransferPayload): number {
  return new TextEncoder().encode(JSON.stringify(payload)).byteLength;
}

export function encodeTransferCode(payload: PortableTransferPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > MAX_TRANSFER_DECODED_BYTES) {
    throw new Error('Transfer payload exceeds maximum portable size (64 KB).');
  }
  return `${TRANSFER_PAYLOAD_VERSION}.${bytesToBase64Url(bytes)}`;
}

export function extractTransferCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  const hashIdx = trimmed.indexOf('#transfer=');
  if (hashIdx !== -1) {
    const rest = trimmed.slice(hashIdx + '#transfer='.length);
    const ampIdx = rest.indexOf('&');
    const token = ampIdx === -1 ? rest : rest.slice(0, ampIdx);
    try {
      return decodeURIComponent(token).trim();
    } catch {
      return token.trim();
    }
  }
  if (trimmed.startsWith('transfer=')) {
    try {
      return decodeURIComponent(trimmed.slice('transfer='.length)).trim();
    } catch {
      return trimmed.slice('transfer='.length).trim();
    }
  }
  return trimmed;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function decodeAndValidateTransferCode(rawInput: string): TransferDecodeResult {
  const extracted = extractTransferCode(rawInput);
  if (!extracted) {
    return { ok: false, error: 'Empty transfer code.' };
  }
  if (extracted.length > MAX_TRANSFER_ENCODED_CHARS) {
    return { ok: false, error: 'Transfer code exceeds maximum allowed length.' };
  }

  let encodedBody = extracted;
  if (extracted.startsWith(`${TRANSFER_PAYLOAD_VERSION}.`)) {
    encodedBody = extracted.slice(TRANSFER_PAYLOAD_VERSION.length + 1);
  }

  const bytes = base64UrlToBytes(encodedBody);
  if (!bytes || bytes.byteLength === 0) {
    return { ok: false, error: 'Transfer code is malformed.' };
  }
  if (bytes.byteLength > MAX_TRANSFER_DECODED_BYTES) {
    return { ok: false, error: 'Transfer code exceeds maximum decoded size (64 KB).' };
  }

  let parsed: unknown;
  try {
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Transfer code could not be parsed as JSON.' };
  }

  if (!isPlainObject(parsed) || parsed.version !== TRANSFER_PAYLOAD_VERSION) {
    return { ok: false, error: 'Unsupported transfer code version.' };
  }

  for (const key of ['externalSites','customBoards','customFeeds','readLater']) {
    const list = parsed[key];
    if (Array.isArray(list) && list.some(record => typeof record?.id !== 'string' || record.id !== record.id.trim())) {
      return {ok:false,error:'Invalid record ID.'};
    }
  }
  if (!Array.isArray(parsed.externalSites)) {
    return { ok: false, error: 'Invalid externalSites list in transfer code.' };
  }
  const externalSites: ExternalSite[] = [];
  for (let i = 0; i < parsed.externalSites.length; i++) {
    const s = parsed.externalSites[i];
    if (
      !isPlainObject(s) ||
      typeof s.id !== 'string' ||
      !s.id.trim() ||
      typeof s.name !== 'string' ||
      !s.name.trim() ||
      !isSafeUrl(s.url)
    ) {
      return { ok: false, error: `Unsafe or invalid site at index ${i}.` };
    }
    if (s.searchTemplateUrl !== undefined && s.searchTemplateUrl !== '' && !isSafeUrl(s.searchTemplateUrl)) {
      return { ok: false, error: `Unsafe search template URL at site index ${i}.` };
    }
    const kind =
      typeof s.kind === 'string' && (VALID_EXTERNAL_SITE_KINDS as readonly string[]).includes(s.kind)
        ? (s.kind as ExternalSite['kind'])
        : 'portal';
    const category =
      typeof s.category === 'string' &&
      (VALID_EXTERNAL_SITE_CATEGORIES as readonly string[]).includes(s.category)
        ? (s.category as ExternalSite['category'])
        : undefined;
    externalSites.push({
      id: s.id.trim(),
      name: s.name.trim(),
      url: s.url.trim(),
      kind,
      category,
      boardId: typeof s.boardId === 'string' && s.boardId.trim() ? s.boardId.trim() : undefined,
      description: typeof s.description === 'string' ? s.description : undefined,
      tags: Array.isArray(s.tags)
        ? s.tags.filter((t): t is string => typeof t === 'string')
        : [],
      pinned: Boolean(s.pinned),
      favorite: Boolean(s.favorite),
      icon: typeof s.icon === 'string' ? s.icon.trim().slice(0, 4) || undefined : undefined,
      searchBang:
        typeof s.searchBang === 'string' && s.searchBang.trim()
          ? s.searchBang.trim().slice(0, 18)
          : undefined,
      searchTemplateUrl: isSafeUrl(s.searchTemplateUrl) ? s.searchTemplateUrl.trim() : undefined,
      openInNewTab: typeof s.openInNewTab === 'boolean' ? s.openInNewTab : undefined,
      createdAt:
        typeof s.createdAt === 'string' && s.createdAt.trim()
          ? s.createdAt
          : new Date().toISOString(),
    });
  }

  if (!Array.isArray(parsed.customBoards)) {
    return { ok: false, error: 'Invalid customBoards list in transfer code.' };
  }
  const customBoards: PortalBoard[] = [];
  for (let i = 0; i < parsed.customBoards.length; i++) {
    const b = parsed.customBoards[i];
    if (!isPlainObject(b) || typeof b.id !== 'string' || !b.id.trim() || typeof b.name !== 'string' || !b.name.trim()) {
      return { ok: false, error: `Invalid collection at index ${i}.` };
    }
    const appIds: string[] = [];
    if (b.appIds !== undefined) {
      if (!Array.isArray(b.appIds)) {
        return { ok: false, error: `Invalid appIds in collection index ${i}.` };
      }
      for (const appId of b.appIds) {
        if (!isValidAppId(appId)) {
          return { ok: false, error: `Unknown THIEPN app ID "${String(appId)}" in collection.` };
        }
        if (!appIds.includes(appId)) appIds.push(appId);
      }
    }
    customBoards.push({
      id: b.id.trim(),
      name: b.name.trim(),
      description: typeof b.description === 'string' ? b.description.trim() || undefined : undefined,
      appIds,
      createdAt:
        typeof b.createdAt === 'string' && b.createdAt.trim()
          ? b.createdAt
          : new Date().toISOString(),
    });
  }

  if (!Array.isArray(parsed.pinnedAppIds)) {
    return { ok: false, error: 'Invalid pinnedAppIds in transfer code.' };
  }
  const pinnedAppIds: string[] = [];
  for (const id of parsed.pinnedAppIds) {
    if (!isValidAppId(id)) {
      return { ok: false, error: `Unknown THIEPN app ID "${String(id)}".` };
    }
    if (!pinnedAppIds.includes(id)) pinnedAppIds.push(id);
  }

  const customFeeds: PortalFeedSource[] = [];
  if (parsed.customFeeds !== undefined) {
    if (!Array.isArray(parsed.customFeeds)) {
      return { ok: false, error: 'Invalid customFeeds in transfer code.' };
    }
    for (let i = 0; i < parsed.customFeeds.length; i++) {
      const f = parsed.customFeeds[i];
      if (!isPlainObject(f) || typeof f.id !== 'string' || !f.id.trim() || typeof f.name !== 'string' || !f.name.trim() || !isSafeUrl(f.url)) {
        return { ok: false, error: `Unsafe or invalid RSS feed at index ${i}.` };
      }
      customFeeds.push({
        id: f.id.trim(),
        name: f.name.trim(),
        url: f.url.trim(),
        enabled: f.enabled !== false,
      });
    }
  }

  const readLater: SavedArticleItem[] = [];
  if (parsed.readLater !== undefined) {
    if (!Array.isArray(parsed.readLater)) {
      return { ok: false, error: 'Invalid readLater list in transfer code.' };
    }
    for (let i = 0; i < parsed.readLater.length; i++) {
      const a = parsed.readLater[i];
      if (!isPlainObject(a) || typeof a.id !== 'string' || !a.id.trim() || typeof a.title !== 'string' || !a.title.trim() || !isSafeUrl(a.url) || typeof a.source !== 'string' || !a.source.trim()) {
        return { ok: false, error: `Unsafe or invalid saved article at index ${i}.` };
      }
      if (a.imageUrl !== undefined && a.imageUrl !== '' && !isSafeUrl(a.imageUrl)) {
        return { ok: false, error: `Unsafe imageUrl in saved article at index ${i}.` };
      }
      readLater.push({
        id: a.id.trim(),
        title: a.title.trim(),
        url: a.url.trim(),
        source: a.source.trim(),
        summary: typeof a.summary === 'string' ? a.summary.trim() || undefined : undefined,
        imageUrl: isSafeUrl(a.imageUrl) ? a.imageUrl.trim() : undefined,
        savedAt: typeof a.savedAt === 'string' && a.savedAt.trim() ? a.savedAt : new Date().toISOString(),
      });
    }
  }

  const briefTopics: PortalBriefTopic[] = [];
  if (Array.isArray(parsed.briefTopics)) {
    for (const topic of parsed.briefTopics) {
      if (typeof topic === 'string' && (VALID_BRIEF_TOPICS as readonly string[]).includes(topic)) {
        if (!briefTopics.includes(topic as PortalBriefTopic)) {
          briefTopics.push(topic as PortalBriefTopic);
        }
      }
    }
  }
  if (briefTopics.length === 0) {
    briefTopics.push('top', 'tech');
  }

  const mutedNewsKeywords: string[] = [];
  if (Array.isArray(parsed.mutedNewsKeywords)) {
    for (const kw of parsed.mutedNewsKeywords) {
      if (typeof kw === 'string') {
        const clean = kw.trim().toLowerCase();
        if (clean && !mutedNewsKeywords.includes(clean)) {
          mutedNewsKeywords.push(clean);
        }
      }

    }
  }

  const densityPreset: PortalDensityPreset =
    typeof parsed.densityPreset === 'string' &&
    (VALID_DENSITY as readonly string[]).includes(parsed.densityPreset)
      ? (parsed.densityPreset as PortalDensityPreset)
      : 'balanced';

  const launcherView: PortalLauncherView =
    typeof parsed.launcherView === 'string' &&
    (VALID_LAUNCHER_VIEWS as readonly string[]).includes(parsed.launcherView)
      ? (parsed.launcherView as PortalLauncherView)
      : 'tiles';

  const atmosphere: PortalAtmosphereId =
    typeof parsed.atmosphere === 'string' &&
    (VALID_PORTAL_ATMOSPHERES as readonly string[]).includes(parsed.atmosphere)
      ? (parsed.atmosphere as PortalAtmosphereId)
      : 'nordic';

  const omniboxEnterBehavior: OmniboxEnterBehavior =
    typeof parsed.omniboxEnterBehavior === 'string' &&
    (VALID_OMNIBOX_ENTER as readonly string[]).includes(parsed.omniboxEnterBehavior)
      ? (parsed.omniboxEnterBehavior as OmniboxEnterBehavior)
      : 'smart';

  const payload: PortableTransferPayload = {
      version: TRANSFER_PAYLOAD_VERSION,
      exportedAt:
        typeof parsed.exportedAt === 'string' && parsed.exportedAt.trim()
          ? parsed.exportedAt
          : new Date().toISOString(),
      externalSites,
      customBoards,
      pinnedAppIds,
      customFeeds,
      briefTopics,
      briefIncludeCustomRss: parsed.briefIncludeCustomRss !== false,
      mutedNewsKeywords,
      readLater,
      densityPreset,
      launcherView,
      atmosphere,
      openLinksInNewTab: parsed.openLinksInNewTab !== false,
      omniboxEnterBehavior,
  };
  if (!validRecords(payload)) return {ok:false,error:'Invalid record identifier or collection reference.'};
  // Legacy v1 codes may have been truncated. Only allow non-destructive merge.
  if (parsed.counts !== undefined) {
    if (!lists.every(key => Array.isArray(parsed[key]) && parsed[key].length === payload[key].length)
        || JSON.stringify(parsed.counts) !== JSON.stringify(counts(payload))
        || ['densityPreset','launcherView','atmosphere','openLinksInNewTab','briefIncludeCustomRss','omniboxEnterBehavior']
          .some(k => parsed[k] !== payload[k as keyof PortableTransferPayload])) {
      return {ok:false,error:'Incomplete portal transfer.'};
    }
    payload.counts = counts(payload);
  }
  return {ok:true,payload};
}

function normalizeUrlKey(url: string): string {
  return new URL(url).href;
}

export function applyTransferPayload(
  state: HubState,
  payload: PortableTransferPayload,
  mode: 'merge' | 'replace'
): HubState {
  const decoded = decodeAndValidateTransferCode(encodeTransferCode(payload));
  if (!decoded.ok || (mode === 'replace' && !decoded.payload.counts)) throw Error('Incomplete transfer');
  const next = compose(state, decoded.payload, mode);
  const check = validateHubBackupPayload(next, {preserveRunningFocus:true});
  if (!check.ok || !validRecords(buildPortableTransferPayload(next))) throw Error('Invalid merged Hub state');
  return next;
}

function compose(state: HubState, payload: PortableTransferPayload, mode: 'merge'|'replace'): HubState {
  const defaults = createDefaultPortalPreferences();
  const currentPortal = state.preferences.portal ?? defaults;

  if (mode === 'replace') {
    return {
      ...state,
      externalSites: payload.externalSites,
      pinnedAppIds: payload.pinnedAppIds,
      preferences: {
        ...state.preferences,
        portal: {
          ...defaults,
          ...currentPortal,
          customBoards: payload.customBoards,
          customFeeds: payload.customFeeds,
          briefTopics: payload.briefTopics,
          briefIncludeCustomRss: payload.briefIncludeCustomRss,
          mutedNewsKeywords: payload.mutedNewsKeywords,
          readLater: payload.readLater,
          densityPreset: payload.densityPreset,
          launcherView: payload.launcherView,
          atmosphere: payload.atmosphere,
          openLinksInNewTab: payload.openLinksInNewTab,
          omniboxEnterBehavior: payload.omniboxEnterBehavior ?? defaults.omniboxEnterBehavior ?? 'smart',
          activeContextId: null,
        },
      },
    };
  }

  function append<T extends {id:string}>(local:T[], incoming:T[], key:(item:T)=>string) {
    const result = [...local];
    // Consume local matches once, preserving distinct incoming records with identical metadata.
    const byKey = new Map<string,string[]>();
    for (const item of local) {
      const identity = key(item);
      const ids = byKey.get(identity) ?? [];
      ids.push(item.id);
      byKey.set(identity,ids);
    }
    const ids = new Set(local.map(item=>item.id));
    const mapping = new Map<string,string>();
    for (const item of incoming) {
      const identity = key(item);
      let id = byKey.get(identity)?.shift();
      if (!id) {
        id = item.id;
        let n = 1;
        while (ids.has(id)) id = item.id.slice(0,110) + '_' + n++;
        ids.add(id);

        result.push({...item,id});
      }
      mapping.set(item.id,id);
    }
    return {result,mapping};
  }
  const {result:mergedBoards,mapping} = append(currentPortal.customBoards ?? [],payload.customBoards,
    b=>JSON.stringify([b.name,b.createdAt,b.description,b.appIds ?? []]));
  const sites = payload.externalSites.map(s=>({...s,boardId:s.boardId ? mapping.get(s.boardId) : undefined}));
  const {result:mergedSites} = append(state.externalSites ?? [],sites,
    s=>JSON.stringify([normalizeUrlKey(s.url),s.boardId]));
  const {result:mergedFeeds} = append(currentPortal.customFeeds ?? [],payload.customFeeds,f=>normalizeUrlKey(f.url));
  const {result:mergedReadLater} = append(currentPortal.readLater ?? [],payload.readLater,r=>normalizeUrlKey(r.url));

  const mergedPinnedApps = Array.from(
    new Set([...(state.pinnedAppIds ?? []), ...payload.pinnedAppIds])
  );

  const mergedMuted = Array.from(
    new Set([...(currentPortal.mutedNewsKeywords ?? []), ...payload.mutedNewsKeywords])
  );

  return {
    ...state,
    externalSites: mergedSites,
    pinnedAppIds: mergedPinnedApps,
    preferences: {
      ...state.preferences,
      portal: {
        ...defaults,
        ...currentPortal,
        customBoards: mergedBoards,
        customFeeds: mergedFeeds,
        briefTopics: Array.from(
          new Set([...(currentPortal.briefTopics ?? ['top', 'tech']), ...payload.briefTopics])
        ) as PortalBriefTopic[],
        briefIncludeCustomRss:
          currentPortal.briefIncludeCustomRss !== false || payload.briefIncludeCustomRss,
        mutedNewsKeywords: mergedMuted,
        readLater: mergedReadLater,
      },
    },
  };
}

/**
 * Pure composer for the customizable "My Brief" digest:
 * - Interleaves articles across selected topic feeds & custom RSS so no single source dominates
 * - Deduplicates by normalized URL
 * - Filters out any story matching muted keywords (case-insensitive across title, summary, source)
 */
export function buildMyBriefArticles(
  sources: Array<LiveFeedArticle[] | { items: LiveFeedArticle[]; topicLabel?: string }>,
  mutedKeywords: string[],
  limit = 12
): { articles: LiveFeedArticle[]; filteredCount: number } {
  const normalizedMute = mutedKeywords
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  const normalizedSources = sources.map((s) =>
    Array.isArray(s) ? { items: s, topicLabel: undefined } : s
  );

  const interleaved: LiveFeedArticle[] = [];
  const maxLen = normalizedSources.reduce((acc, s) => Math.max(acc, s.items.length), 0);
  for (let idx = 0; idx < maxLen; idx++) {
    for (const src of normalizedSources) {
      const item = src.items[idx];
      if (item) {
        interleaved.push(
          src.topicLabel && !item.meta
            ? { ...item, meta: src.topicLabel }
            : item
        );
      }
    }
  }

  const seenUrls = new Set<string>();
  const articles: LiveFeedArticle[] = [];
  let filteredCount = 0;

  for (const item of interleaved) {
    const urlKey = normalizeUrlKey(item.url);
    if (!urlKey || seenUrls.has(urlKey)) continue;
    seenUrls.add(urlKey);

    if (normalizedMute.length > 0) {
      const haystack = `${item.title} ${item.summary ?? ''} ${item.source}`.toLowerCase();
      if (normalizedMute.some((kw) => haystack.includes(kw))) {
        filteredCount++;
        continue;
      }
    }

    articles.push(item);
    if (articles.length >= limit) break;
  }

  return { articles, filteredCount };
}
