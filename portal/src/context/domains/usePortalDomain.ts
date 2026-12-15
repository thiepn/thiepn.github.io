import { manualChange } from '../../studio/model';
import { withContext } from '../../utils/store';
import { workspaceScope } from '../../utils/continuity';
import { useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';
import { getAppById } from '../../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../../i18n/convergenceTranslations';
import type { Dictionary } from '../../i18n/translations';
import type {
  ExternalSite,
  ExternalSiteCategory,
  ExternalSiteKind,
  HubState,
  Locale,
  PortalAtmosphereId,
  PortalBoard,
  PortalBriefTopic,
  PortalDensityPreset,
  PortalFeedSource,
  PortalModuleId,
  PortalPreferences,
  PortalStarterPresetId,
  SavedArticleItem,
} from '../../types/hub';
import type { applyTransferPayload, PortableTransferPayload } from '../../utils/transfer';
import { getStarterSitesForPreset, STARTER_PRESETS } from '../../utils/presets';
import {
  createExternalSiteRecord,
  CURATED_WEB_STARTER_PACK,
  normalizeExternalUrl,
  parseBookmarksImport,
} from '../../utils/sites';
import {
  createDefaultPortalPreferences,
  createId,
  createShortcutRecord,
  getDensityPresetPatch,
  recordActivity,
  reorderItemsById,
  reorderList,
  reorderStringIds,
  toggleInList,
} from '../../utils/store';

interface UsePortalDomainParams {
  state: HubState;
  setState: Dispatch<SetStateAction<HubState>>;
  locale: Locale;
  dict: Dictionary;
  showToast: (message: string, onUndo?: () => void) => void;
}

export function usePortalDomain({
  state,
  setState,
  locale,
  dict,
  showToast,
}: UsePortalDomainParams) {
  const portalPrefs = useMemo<PortalPreferences>(() => {
    const defaults = createDefaultPortalPreferences();
    const raw = state.preferences.portal;
    if (!raw) return defaults;
    return {
      ...defaults,
      ...raw,
      enabledModules: {
        ...defaults.enabledModules,
        ...(raw.enabledModules ?? {}),
      },
      moduleOrder:
        Array.isArray(raw.moduleOrder) && raw.moduleOrder.length > 0
          ? raw.moduleOrder
          : defaults.moduleOrder,
      worldClocks: Array.isArray(raw.worldClocks) ? raw.worldClocks : defaults.worldClocks,
      customFeeds: Array.isArray(raw.customFeeds) ? raw.customFeeds : defaults.customFeeds,
      customBoards: Array.isArray(raw.customBoards) ? raw.customBoards : defaults.customBoards,
      starterPreset: raw.starterPreset ?? defaults.starterPreset,
      starterBannerDismissed: raw.starterBannerDismissed ?? defaults.starterBannerDismissed,
      atmosphere: raw.atmosphere ?? defaults.atmosphere,
      scratchpad: typeof raw.scratchpad === 'string' ? raw.scratchpad : defaults.scratchpad,
      readLater: Array.isArray(raw.readLater) ? raw.readLater : defaults.readLater,
      densityPreset: raw.densityPreset ?? defaults.densityPreset,
      launcherView: raw.launcherView ?? defaults.launcherView,
      launcherTab: raw.launcherTab ?? defaults.launcherTab,
      newsCompact: raw.newsCompact ?? defaults.newsCompact,
      autoFocusOmnibox: raw.autoFocusOmnibox ?? defaults.autoFocusOmnibox,
      activeContextId: raw.activeContextId?.startsWith('board:') ? raw.activeContextId :
        workspaceScope(state) ? 'ws:' + workspaceScope(state) : null,
      omniboxHintsDismissed: raw.omniboxHintsDismissed ?? false,
      briefTopics:
        Array.isArray(raw.briefTopics) && raw.briefTopics.length > 0
          ? raw.briefTopics
          : defaults.briefTopics,
      briefIncludeCustomRss: raw.briefIncludeCustomRss ?? true,
      mutedNewsKeywords: Array.isArray(raw.mutedNewsKeywords) ? raw.mutedNewsKeywords : [],
      lastBackupAt: raw.lastBackupAt,
      showContinueStrip: raw.showContinueStrip ?? true,
    };
  }, [state.preferences.portal, state.activeWorkspaceId, state.workspaces]);

  const updatePortalPrefs = useCallback(
    (patch: Partial<PortalPreferences>) => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        const scope=workspaceScope(prev);
        const studio=manualChange(prev.preferences.studio,scope,{launcher:patch.launcherView,search:patch.searchProvider});
        const effective={...patch};
        const local=studio?.spaces.find(([id])=>id===scope)?.[1];
        if(local?.launcher && local.launcher!=='inherit')delete effective.launcherView;
        if(local?.search && local.search!=='inherit')delete effective.searchProvider;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            studio,
            portal: {
              ...defaults,
              ...current,
              ...effective,
              enabledModules: {
                ...defaults.enabledModules,
                ...(current.enabledModules ?? {}),
                ...(patch.enabledModules ?? {}),
              },
            },
          },
        };
      });
    },
    [setState]
  );

  const applyDensityPreset = useCallback(
    (preset: PortalDensityPreset) => {
      const patch = getDensityPresetPatch(preset);
      updatePortalPrefs(patch);
    },
    [updatePortalPrefs]
  );

  const setAtmosphere = useCallback(
    (atmosphere: PortalAtmosphereId) => {
      updatePortalPrefs({ atmosphere });
    },
    [updatePortalPrefs]
  );

  const toggleReadLater = useCallback(
    (article: {
      title: string;
      url: string;
      source: string;
      summary?: string;
      imageUrl?: string;
    }): boolean => {
      const normalized = normalizeExternalUrl(article.url);
      if (!normalized) return false;
      const cleanUrl = normalized.url;
      const key = cleanUrl.toLowerCase();
      const currentList = portalPrefs.readLater ?? [];
      const willBeSaved = !currentList.some((a) => a.url.toLowerCase() === key);

      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        const list = current.readLater ?? [];
        const exists = list.some((a) => a.url.toLowerCase() === key);
        let nextList: SavedArticleItem[];
        if (exists) {
          nextList = list.filter((a) => a.url.toLowerCase() !== key);
        } else {
          const safeImg =
            article.imageUrl && /^https:\/\//i.test(article.imageUrl)
              ? article.imageUrl
              : undefined;
          const entry: SavedArticleItem = {
            id: createId('read'),
            title: article.title.trim().slice(0, 180),
            url: cleanUrl,
            source: article.source.trim().slice(0, 60) || 'Web',
            summary: article.summary?.trim().slice(0, 180),
            imageUrl: safeImg,
            savedAt: new Date().toISOString(),
          };
          nextList = [entry, ...list];
        }
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              readLater: nextList,
            },
          },
        };
      });
      return willBeSaved;
    },
    [portalPrefs.readLater, setState]
  );

  const removeReadLater = useCallback(
    (articleId: string) => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              readLater: (current.readLater ?? []).filter((a) => a.id !== articleId),
            },
          },
        };
      });
    },
    [setState]
  );

  const clearReadLater = useCallback(() => {
    updatePortalPrefs({ readLater: [] });
  }, [updatePortalPrefs]);

  const setStarterPreset = useCallback(
    (presetId: PortalStarterPresetId) => {
      updatePortalPrefs({ starterPreset: presetId, starterBannerDismissed: false });
    },
    [updatePortalPrefs]
  );

  const dismissStarterBanner = useCallback(() => {
    updatePortalPrefs({ starterBannerDismissed: true });
  }, [updatePortalPrefs]);

  const adoptStarterSites = useCallback(
    (presetId?: PortalStarterPresetId): number => {
      const targetPreset = presetId ?? portalPrefs.starterPreset ?? 'general';
      const starterSites = getStarterSitesForPreset(targetPreset, locale);
      const presetApps = STARTER_PRESETS[targetPreset].pinnedAppIds;
      const existing = new Set(
        (state.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
      );
      const toAdd: ExternalSite[] = [];
      for (const item of starterSites) {
        const key = item.url.trim().toLowerCase().replace(/\/+$/, '');
        if (existing.has(key)) continue;
        const rec = createExternalSiteRecord({
          name: item.name,
          url: item.url,
          kind: item.kind,
          category: item.category,
          description: item.description,
          boardId: item.boardId,
          searchBang: item.searchBang,
          searchTemplateUrl: item.searchTemplateUrl,
          icon: item.icon,
          pinned: item.pinned,
          favorite: item.favorite,
          openInNewTab: item.openInNewTab,
        });
        if (rec) {
          existing.add(key);
          toAdd.push(rec);
        }
      }

      setState((prev) => {
        const prevExisting = new Set(
          (prev.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
        );
        const deduped = toAdd.filter(
          (rec) => !prevExisting.has(rec.url.trim().toLowerCase().replace(/\/+$/, ''))
        );
        const mergedApps =
          prev.pinnedAppIds.length > 0
            ? prev.pinnedAppIds
            : presetApps.filter((id) => Boolean(getAppById(id)));
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          externalSites: [...deduped, ...(prev.externalSites ?? [])],
          pinnedAppIds: mergedApps,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              starterPreset: targetPreset,
              starterBannerDismissed: true,
            },
          },
        };
      });
      if (toAdd.length > 0) {
        showToast(`${dict.toasts.siteSaved} (${toAdd.length})`);
      }
      return toAdd.length;
    },
    [dict.toasts.siteSaved, locale, portalPrefs.starterPreset, setState, showToast, state.externalSites]
  );

  const adoptSingleStarterSite = useCallback(
    (item: ExternalSite) => {
      const rec = createExternalSiteRecord({
        name: item.name,
        url: item.url,
        kind: item.kind,
        category: item.category,
        description: item.description,
        boardId: item.boardId,
        searchBang: item.searchBang,
        searchTemplateUrl: item.searchTemplateUrl,
        icon: item.icon,
        pinned: true,
        favorite: item.favorite,
        openInNewTab: item.openInNewTab,
      });
      if (!rec) return;
      setState((prev) => {
        const key = rec.url.toLowerCase().replace(/\/+$/, '');
        if ((prev.externalSites ?? []).some((s) => s.url.toLowerCase().replace(/\/+$/, '') === key)) {
          return prev;
        }
        return {
          ...prev,
          externalSites: [rec, ...(prev.externalSites ?? [])],
        };
      });
      showToast(`${dict.toasts.siteSaved}: "${rec.name}"`);
    },
    [dict.toasts.siteSaved, setState, showToast]
  );

  const reorderPinnedSitesById = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      setState((prev) => ({
        ...prev,
        externalSites: reorderItemsById(prev.externalSites ?? [], sourceId, targetId),
      }));
    },
    [setState]
  );

  const reorderPinnedAppsById = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      setState((prev) => {
        const presetId = prev.preferences.portal?.starterPreset ?? 'general';
        const baseIds =
          prev.pinnedAppIds.length > 0
            ? prev.pinnedAppIds
            : STARTER_PRESETS[presetId].pinnedAppIds.filter((id) => Boolean(getAppById(id)));
        return {
          ...prev,
          pinnedAppIds: reorderStringIds(baseIds, sourceId, targetId),
        };
      });
    },
    [setState]
  );

  const addCustomBoard = useCallback(
    (name: string, description?: string): string | null => {
      const cleanName = name.trim();
      if (!cleanName) return null;
      const board: PortalBoard = {
        id: createId('board'),
        name: cleanName.slice(0, 48),
        description: description?.trim().slice(0, 140) || undefined,
        appIds: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              customBoards: [...(current.customBoards ?? []), board],
            },
          },
        };
      });
      const ct = CONVERGENCE_TRANSLATIONS[locale];
      showToast(`${ct.launchpad.boardCreatedToast}: "${board.name}"`);
      return board.id;
    },
    [locale, setState, showToast]
  );

  const removeCustomBoard = useCallback(
    (boardId: string) => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          externalSites: (prev.externalSites ?? []).map((s) =>
            s.boardId === boardId ? { ...s, boardId: undefined } : s
          ),
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              customBoards: (current.customBoards ?? []).filter((b) => b.id !== boardId),
            },
          },
        };
      });
    },
    [setState]
  );

  const toggleAppInBoard = useCallback(
    (boardId: string, appId: string) => {
      if (!getAppById(appId)) return;
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              customBoards: (current.customBoards ?? []).map((b) =>
                b.id === boardId
                  ? { ...b, appIds: toggleInList(b.appIds ?? [], appId) }
                  : b
              ),
            },
          },
        };
      });
    },
    [setState]
  );

  const togglePortalModule = useCallback(
    (moduleId: PortalModuleId) => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        const enabled = current.enabledModules?.[moduleId] ?? true;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              enabledModules: {
                ...defaults.enabledModules,
                ...(current.enabledModules ?? {}),
                [moduleId]: !enabled,
              },
            },
          },
        };
      });
    },
    [setState]
  );

  const movePortalModule = useCallback(
    (moduleId: PortalModuleId, direction: 'up' | 'down') => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        const order = [...(current.moduleOrder?.length ? current.moduleOrder : defaults.moduleOrder)];
        const idx = order.indexOf(moduleId);
        if (idx === -1) return prev;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= order.length) return prev;
        const nextOrder = reorderList(order, idx, targetIdx);
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              moduleOrder: nextOrder,
            },
          },
        };
      });
    },
    [setState]
  );

  const resetPortalPrefs = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        portal: createDefaultPortalPreferences(),
      },
    }));
    showToast(dict.toasts.prefsReset);
  }, [dict.toasts.prefsReset, setState, showToast]);

  const addCustomFeed = useCallback(
    (name: string, url: string): boolean => {
      const norm = normalizeExternalUrl(url);
      if (!norm) return false;
      const feed: PortalFeedSource = {
        id: createId('feed'),
        name: name.trim() || norm.hostname,
        url: norm.url,
        enabled: true,
      };
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              customFeeds: [feed, ...(current.customFeeds ?? [])],
            },
          },
        };
      });
      showToast(`${dict.toasts.siteSaved}: "${feed.name}"`);
      return true;
    },
    [dict.toasts.siteSaved, setState, showToast]
  );

  const removeCustomFeed = useCallback(
    (feedId: string) => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              customFeeds: (current.customFeeds ?? []).filter((f) => f.id !== feedId),
            },
          },
        };
      });
    },
    [setState]
  );

  const addExternalSite = useCallback(
    (params: {
      name: string;
      url: string;
      kind?: ExternalSiteKind;
      category?: ExternalSiteCategory;
      description?: string;
      workspaceId?: string;
      boardId?: string;
      searchBang?: string;
      searchTemplateUrl?: string;
      pinned?: boolean;
      favorite?: boolean;
      icon?: string;
      iconColor?: string;
      openInNewTab?: boolean;
    }): string | null => {
      const site = createExternalSiteRecord(params);
      if (!site) return null;
      setState((prev) => ({
        ...prev,
        externalSites: [site, ...(prev.externalSites ?? [])],
      }));
      showToast(`${dict.toasts.siteSaved}: "${site.name}"`);
      return site.id;
    },
    [dict.toasts.siteSaved, setState, showToast]
  );

  const updateExternalSite = useCallback(
    (siteId: string, patch: Partial<Omit<ExternalSite, 'id' | 'createdAt'>>) => {
      setState((prev) => ({
        ...prev,
        externalSites: (prev.externalSites ?? []).map((s) => {
          if (s.id !== siteId) return s;
          let nextUrl = s.url;
          if (patch.url !== undefined) {
            const norm = normalizeExternalUrl(patch.url);
            if (norm) nextUrl = norm.url;
          }
          return {
            ...s,
            ...patch,
            url: nextUrl,
            name: patch.name !== undefined ? patch.name.trim() || s.name : s.name,
            icon: patch.icon !== undefined ? patch.icon.trim().slice(0, 3) || undefined : s.icon,
          };
        }),
      }));
    },
    [setState]
  );

  const toggleSitePinned = useCallback(
    (siteId: string) => {
      setState((prev) => ({
        ...prev,
        externalSites: (prev.externalSites ?? []).map((s) =>
          s.id === siteId ? { ...s, pinned: !s.pinned } : s
        ),
      }));
    },
    [setState]
  );

  const toggleSiteFavorite = useCallback(
    (siteId: string) => {
      setState((prev) => ({
        ...prev,
        externalSites: (prev.externalSites ?? []).map((s) =>
          s.id === siteId ? { ...s, favorite: !s.favorite } : s
        ),
      }));
    },
    [setState]
  );

  const reorderExternalSites = useCallback(
    (fromIndex: number, toIndex: number) => {
      setState((prev) => ({
        ...prev,
        externalSites: reorderList(prev.externalSites ?? [], fromIndex, toIndex),
      }));
    },
    [setState]
  );

  const recordSiteVisit = useCallback(
    (site: ExternalSite) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const updated = {
          ...prev,
          externalSites: (prev.externalSites ?? []).map((s) =>
            s.id === site.id
              ? { ...s, visitCount: (s.visitCount ?? 0) + 1, lastVisitedAt: now }
              : s
          ),
        };
        return recordActivity(updated, {
          kind: 'resource_open',
          title: site.name,
          subtitle: site.url.replace(/^https?:\/\//, ''),
          targetUrl: site.url,
          workspaceId: site.workspaceId,
        });
      });
    },
    [setState]
  );

  const importBookmarks = useCallback(
    (raw: string): { added: number; skipped: number } => {
      const parsed = parseBookmarksImport(raw);
      if (parsed.length === 0) return { added: 0, skipped: 0 };
      const existingUrls = new Set(
        (state.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
      );
      const toAdd: ExternalSite[] = [];
      let skippedCount = 0;
      for (const item of parsed) {
        const key = item.url.trim().toLowerCase().replace(/\/+$/, '');
        if (existingUrls.has(key)) {
          skippedCount++;
          continue;
        }
        const rec = createExternalSiteRecord({
          name: item.name,
          url: item.url,
          category: item.category ?? 'personal',
          description: item.description,
        });
        if (rec) {
          existingUrls.add(key);
          toAdd.push(rec);
        }
      }
      if (toAdd.length > 0) {
        setState((prev) => {
          const prevExisting = new Set(
            (prev.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
          );
          const fresh = toAdd.filter(
            (r) => !prevExisting.has(r.url.trim().toLowerCase().replace(/\/+$/, ''))
          );
          if (fresh.length === 0) return prev;
          return {
            ...prev,
            externalSites: [...fresh, ...(prev.externalSites ?? [])],
          };
        });
        showToast(`${dict.toasts.siteSaved} (${toAdd.length})`);
      }
      return { added: toAdd.length, skipped: skippedCount };
    },
    [dict.toasts.siteSaved, setState, showToast, state.externalSites]
  );

  const addCuratedStarterSites = useCallback((): number => {
    const existing = new Set(
      (state.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
    );
    const next: ExternalSite[] = [];
    for (const item of CURATED_WEB_STARTER_PACK) {
      const key = item.url.trim().toLowerCase().replace(/\/+$/, '');
      if (existing.has(key)) continue;
      const rec = createExternalSiteRecord({
        name: item.name,
        url: item.url,
        kind: item.kind,
        category: item.category,
        description: item.description,
        icon: item.icon,
        pinned: item.name === 'Wikipedia' || item.name === 'GitHub' || item.name === 'DeepL',
      });
      if (rec) {
        existing.add(key);
        next.push(rec);
      }
    }
    if (next.length > 0) {
      setState((prev) => {
        const prevExisting = new Set(
          (prev.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
        );
        const fresh = next.filter(
          (r) => !prevExisting.has(r.url.trim().toLowerCase().replace(/\/+$/, ''))
        );
        if (fresh.length === 0) return prev;
        return {
          ...prev,
          externalSites: [...fresh, ...(prev.externalSites ?? [])],
        };
      });
      showToast(`${dict.toasts.siteSaved} (${next.length})`);
    }
    return next.length;
  }, [dict.toasts.siteSaved, setState, showToast, state.externalSites]);

  const removeExternalSite = useCallback(
    (siteId: string) => {
      const removedSite = (state.externalSites ?? []).find((s) => s.id === siteId);
      setState((prev) => ({
        ...prev,
        externalSites: (prev.externalSites ?? []).filter((s) => s.id !== siteId),
      }));
      if (removedSite) {
        showToast(`${dict.toasts.siteRemoved}: "${removedSite.name}"`, () => {
          setState((curr) => ({
            ...curr,
            externalSites: [removedSite, ...(curr.externalSites ?? [])],
          }));
        });
      }
    },
    [dict.toasts.siteRemoved, setState, showToast, state.externalSites]
  );

  const toggleFavorite = useCallback(
    (appId: string) => {
      setState((prev) => ({
        ...prev,
        favoriteAppIds: toggleInList(prev.favoriteAppIds, appId),
      }));
    },
    [setState]
  );

  const togglePinned = useCallback(
    (appId: string) => {
      setState((prev) => ({
        ...prev,
        pinnedAppIds: toggleInList(prev.pinnedAppIds, appId),
      }));
    },
    [setState]
  );

  const addShortcut = useCallback(
    (label: string, url: string, workspaceId?: string, appId?: string) => {
      if (!label.trim() || !url.trim()) return;
      const record = createShortcutRecord(label, url, workspaceId, appId);
      setState((prev) => ({
        ...prev,
        customShortcuts: [record, ...prev.customShortcuts],
      }));
      showToast(`${dict.toasts.shortcutSaved}: "${record.label}"`);
    },
    [dict.toasts.shortcutSaved, setState, showToast]
  );

  const removeShortcut = useCallback(
    (shortcutId: string) => {
      const removed = state.customShortcuts.find((s) => s.id === shortcutId);
      setState((prev) => ({
        ...prev,
        customShortcuts: prev.customShortcuts.filter((s) => s.id !== shortcutId),
      }));
      if (removed) {
        showToast(`${dict.toasts.shortcutRemoved}: "${removed.label}"`, () => {
          setState((curr) => ({ ...curr, customShortcuts: [removed, ...curr.customShortcuts] }));
        });
      }
    },
    [dict.toasts.shortcutRemoved, setState, showToast, state.customShortcuts]
  );

  const reorderShortcuts = useCallback(
    (fromIndex: number, toIndex: number) => {
      setState((prev) => ({
        ...prev,
        customShortcuts: reorderList(prev.customShortcuts, fromIndex, toIndex),
      }));
    },
    [setState]
  );

  const setActiveContextId = useCallback(
    (contextId: string | null) => {
      setState(prev => withContext(prev, contextId));
    },
    [setState]
  );

  const toggleBriefTopic = useCallback(
    (topic: PortalBriefTopic) => {
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        const currentTopics =
          Array.isArray(current.briefTopics) && current.briefTopics.length > 0
            ? current.briefTopics
            : (['top', 'tech'] as PortalBriefTopic[]);
        const exists = currentTopics.includes(topic);
        const nextTopics = exists
          ? currentTopics.length > 1
            ? currentTopics.filter((t) => t !== topic)
            : currentTopics
          : [...currentTopics, topic];
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              briefTopics: nextTopics,
            },
          },
        };
      });
    },
    [setState]
  );

  const addMutedKeyword = useCallback(
    (keyword: string): boolean => {
      const clean = keyword.trim().toLowerCase().slice(0, 64);
      if (!clean) return false;
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        const list = current.mutedNewsKeywords ?? [];
        if (list.includes(clean) || list.length >= 50) return prev;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              mutedNewsKeywords: [...list, clean],
            },
          },
        };
      });
      return true;
    },
    [setState]
  );

  const removeMutedKeyword = useCallback(
    (keyword: string) => {
      const clean = keyword.trim().toLowerCase();
      setState((prev) => {
        const defaults = createDefaultPortalPreferences();
        const current = prev.preferences.portal ?? defaults;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            portal: {
              ...defaults,
              ...current,
              mutedNewsKeywords: (current.mutedNewsKeywords ?? []).filter((k) => k !== clean),
            },
          },
        };
      });
    },
    [setState]
  );

  const applyDeviceTransfer = useCallback(
    (payload: PortableTransferPayload, mode: 'merge' | 'replace', compose: typeof applyTransferPayload) => {
      try {
        setState(compose(state, payload, mode));
      } catch {
        showToast(CONVERGENCE_TRANSLATIONS[locale].transfer.invalidCodeError);
        return;
      }
      showToast(CONVERGENCE_TRANSLATIONS[locale].transfer.appliedToast);
    },
    [state, locale, setState, showToast]
  );

  const markBackupTimestamp = useCallback(() => {
    updatePortalPrefs({ lastBackupAt: new Date().toISOString() });
  }, [updatePortalPrefs]);

  return {
    portalPrefs,
    updatePortalPrefs,
    applyDensityPreset,
    setAtmosphere,
    setActiveContextId,
    toggleBriefTopic,
    addMutedKeyword,
    removeMutedKeyword,
    applyDeviceTransfer,
    markBackupTimestamp,
    toggleReadLater,
    removeReadLater,
    clearReadLater,
    setStarterPreset,
    dismissStarterBanner,
    adoptStarterSites,
    adoptSingleStarterSite,
    reorderPinnedSitesById,
    reorderPinnedAppsById,
    addCustomBoard,
    removeCustomBoard,
    toggleAppInBoard,
    togglePortalModule,
    movePortalModule,
    resetPortalPrefs,
    addCustomFeed,
    removeCustomFeed,
    addExternalSite,
    updateExternalSite,
    toggleSitePinned,
    toggleSiteFavorite,
    reorderExternalSites,
    recordSiteVisit,
    importBookmarks,
    addCuratedStarterSites,
    removeExternalSite,
    toggleFavorite,
    togglePinned,
    addShortcut,
    removeShortcut,
    reorderShortcuts,
  };
}
