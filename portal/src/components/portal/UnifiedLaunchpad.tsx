import { Cue } from '../Cue';
import { suggestedApps, suggestionLabel } from '../../utils/continuity';
import {
  ArrowRight,
  Compass,
  FolderPlus,
  Grid2x2,
  Info,
  Layers,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useHub } from '../../context/HubContext';
import { getAppById, getPublicApps } from '../../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../../i18n/portalTranslations';
import { pickText } from '../../i18n/translations';
import type {
  AppDefinition,
  ExternalSite,
  PortalLauncherTab,
  PortalLauncherView,
  PortalStarterPresetId,
} from '../../types/hub';
import { getStarterSitesForPreset, STARTER_PRESETS } from '../../utils/presets';
import { AppIcon } from '../AppIcon';
import { SiteFavicon } from '../SiteFavicon';
import { MobileSiteActionSheet } from './MobileSiteActionSheet';

function getDomainLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '');
  }
}

function triggerHiddenAnchor(url: string, openInNewTab: boolean) {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = url;
  if (openInNewTab) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

type LaunchableEntry =
  | { kind: 'site'; site: ExternalSite }
  | { kind: 'app'; app: AppDefinition };

export function UnifiedLaunchpad() {
  const {
    state, profile,
    dict,
    locale,
    portalPrefs,
    updatePortalPrefs,
    setActiveContextId,
    navigate,
    launchApp,
    recordSiteVisit,
    launchExternalUrl,
    setStarterPreset,
    dismissStarterBanner,
    adoptStarterSites,
    adoptSingleStarterSite,
    reorderPinnedSitesById,
    reorderPinnedAppsById,
    toggleSitePinned,
    togglePinned,
    addCustomBoard,
    toggleAppInBoard,
    openSiteModal,
    setInspectedAppId,
    commandOpen,
    customizeDrawerOpen,
    startPageModalOpen,
    shortcutsModalOpen,
    siteModal,
    utilitiesDrawerTab,
    inspectedAppId,
    pendingTransfer,
  } = useHub();

  const pt = PORTAL_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const openTarget = portalPrefs.openLinksInNewTab ? '_blank' : '_self';

  const websitesEnabled = portalPrefs.enabledModules.websites !== false;
  const appsEnabled = portalPrefs.enabledModules.apps !== false;

  const [filterQuery, setFilterQuery] = useState('');
  const [dragItem, setDragItem] = useState<{ kind: 'site' | 'app'; id: string } | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const [selectedBoardId, setSelectedBoardId] = useState<string>('all');
  const [creatingBoard, setCreatingBoard] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [linkingAppsBoardId, setLinkingAppsBoardId] = useState<string | null>(null);
  const [actionSheetSite, setActionSheetSite] = useState<ExternalSite | null>(null);
  const [shiftHeld, setShiftHeld] = useState(false);

  const viewMode: PortalLauncherView = portalPrefs.launcherView ?? 'grid';
  const storedTab: PortalLauncherTab = portalPrefs.launcherTab ?? 'favorites';

  const activeTab: PortalLauncherTab = useMemo(() => {
    if (!websitesEnabled && appsEnabled) return 'apps';
    if (!appsEnabled && storedTab === 'apps') return 'favorites';
    return storedTab;
  }, [appsEnabled, storedTab, websitesEnabled]);

  const setActiveTab = (tab: PortalLauncherTab) => {
    updatePortalPrefs({ launcherTab: tab });
    setFilterQuery('');
  };

  const setViewMode = (view: PortalLauncherView) => {
    updatePortalPrefs({ launcherView: view });
  };

  const allApps = useMemo(() => getPublicApps(), []);
  const hasSavedSites = (state.externalSites ?? []).length > 0;
  const showStarterMode = !hasSavedSites && !portalPrefs.starterBannerDismissed;
  const activePreset: PortalStarterPresetId = portalPrefs.starterPreset ?? 'general';
  const customBoards = portalPrefs.customBoards ?? [];
  const activeWorkspaces = useMemo(
    () => state.workspaces.filter((w) => !w.archived),
    [state.workspaces]
  );

  // Resolve lightweight contextual switcher (board:<id> or ws:<id> or null)
  const activeContextId = portalPrefs.activeContextId ?? null;
  const activeContext = useMemo(() => {
    if (!activeContextId) return null;
    if (activeContextId.startsWith('board:')) {
      const id = activeContextId.slice('board:'.length);
      const board = customBoards.find((b) => b.id === id);
      return board ? { kind: 'board' as const, id: board.id, name: board.name, board } : null;
    }
    if (activeContextId.startsWith('ws:')) {
      const id = activeContextId.slice('ws:'.length);
      const workspace = activeWorkspaces.find((w) => w.id === id);
      return workspace ? { kind: 'ws' as const, id: workspace.id, name: workspace.name, workspace } : null;
    }
    return null;
  }, [activeContextId, customBoards, activeWorkspaces]);



  // Uncapped favorites / pinned websites (scoped when a context is active)
  const favoriteSites = useMemo<ExternalSite[]>(() => {
    if (!websitesEnabled) return [];
    if (activeContext?.kind === 'board') {
      return (state.externalSites ?? []).filter((s) => s.boardId === activeContext.id);
    }
    if (activeContext?.kind === 'ws') {
      const wsSites = (state.externalSites ?? []).filter((s) => s.workspaceId === activeContext.id);
      const existingUrls = new Set(wsSites.map((s) => s.url.trim().toLowerCase()));
      const extraLinks: ExternalSite[] = activeContext.workspace.links
        .filter((l) => !existingUrls.has(l.url.trim().toLowerCase()))
        .map((l) => ({
          id: `wslink_${l.id}`,
          name: l.label,
          url: l.url,
          kind: 'portal',
          description: l.note,
          workspaceId: activeContext.id,
          tags: [],
          pinned: true,
          openInNewTab: true,
          createdAt: activeContext.workspace.createdAt,
        }));
      return [...wsSites, ...extraLinks];
    }
    if (hasSavedSites) {
      const pinned = state.externalSites.filter((s) => s.pinned || s.favorite);
      return pinned.length > 0 ? pinned : state.externalSites;
    }
    if (showStarterMode) {
      return getStarterSitesForPreset(activePreset, locale);
    }
    return [];
  }, [websitesEnabled, activeContext, hasSavedSites, state.externalSites, showStarterMode, activePreset, locale]);

  // Uncapped pinned THIEPN apps (scoped when a context is active)
  const pinnedApps = useMemo(() => {
    if (!appsEnabled) return [];
    if (activeContext?.kind === 'board') {
      return (activeContext.board.appIds ?? [])
        .map((id) => getAppById(id))
        .filter((a): a is AppDefinition => Boolean(a));
    }
    if (activeContext?.kind === 'ws') {
      return activeContext.workspace.appIds
        .map((id) => getAppById(id))
        .filter((a): a is AppDefinition => Boolean(a));
    }
    const ids =
      state.pinnedAppIds.length > 0
        ? state.pinnedAppIds
        : STARTER_PRESETS[activePreset].pinnedAppIds;
    return ids
      .map((id) => getAppById(id))
      .filter((a): a is AppDefinition => Boolean(a));
  }, [appsEnabled, activeContext, state.pinnedAppIds, activePreset]);

  const suggestions = suggestedApps(state, pinnedApps.map(app => app.id),profile.recommendations);
  const queryLower = filterQuery.trim().toLowerCase();

  const filteredFavoriteSites = useMemo(() => {
    if (!queryLower) return favoriteSites;
    return favoriteSites.filter(
      (s) =>
        s.name.toLowerCase().includes(queryLower) ||
        s.url.toLowerCase().includes(queryLower) ||
        (s.description ?? '').toLowerCase().includes(queryLower)
    );
  }, [favoriteSites, queryLower]);

  const filteredPinnedApps = useMemo(() => {
    if (!queryLower) return pinnedApps;
    return pinnedApps.filter(
      (a) =>
        a.name.toLowerCase().includes(queryLower) ||
        pickText(a.shortDescription, locale).toLowerCase().includes(queryLower) ||
        a.tags.some((t) => t.toLowerCase().includes(queryLower))
    );
  }, [pinnedApps, queryLower, locale]);

  const filteredAllApps = useMemo(() => {
    if (!queryLower) return allApps;
    return allApps.filter(
      (a) =>
        a.name.toLowerCase().includes(queryLower) ||
        pickText(a.shortDescription, locale).toLowerCase().includes(queryLower) ||
        a.category.toLowerCase().includes(queryLower) ||
        a.tags.some((t) => t.toLowerCase().includes(queryLower))
    );
  }, [allApps, queryLower, locale]);

  const visibleBoards = useMemo(() => {
    if (selectedBoardId === 'all') return customBoards;
    return customBoards.filter((b) => b.id === selectedBoardId);
  }, [customBoards, selectedBoardId]);

  const ungroupedSites = useMemo(() => {
    const sites = hasSavedSites ? state.externalSites : [];
    const list = sites.filter((s) => !s.boardId);
    if (!queryLower) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(queryLower) ||
        s.url.toLowerCase().includes(queryLower)
    );
  }, [hasSavedSites, state.externalSites, queryLower]);

  // Flat top-9 visible destinations for Alt+1..9 direct keyboard launch
  const quickLaunchItems = useMemo<LaunchableEntry[]>(() => {
    if (activeTab === 'apps') {
      return filteredAllApps.slice(0, 9).map((app) => ({ kind: 'app', app }));
    }
    if (activeTab === 'favorites') {
      return [
        ...filteredFavoriteSites.map((site) => ({ kind: 'site' as const, site })),
        ...filteredPinnedApps.map((app) => ({ kind: 'app' as const, app })),
      ].slice(0, 9);
    }
    // Collections tab
    const entries: LaunchableEntry[] = [];
    for (const board of visibleBoards) {
      const bSites = (state.externalSites ?? []).filter(
        (s) =>
          s.boardId === board.id &&
          (!queryLower || s.name.toLowerCase().includes(queryLower) || s.url.toLowerCase().includes(queryLower))
      );
      for (const s of bSites) {
        entries.push({ kind: 'site', site: s });
        if (entries.length >= 9) return entries;
      }
      for (const id of board.appIds ?? []) {
        const app = getAppById(id);
        if (app && (!queryLower || app.name.toLowerCase().includes(queryLower))) {
          entries.push({ kind: 'app', app });
          if (entries.length >= 9) return entries;
        }
      }
    }
    if (selectedBoardId === 'all') {
      for (const s of ungroupedSites) {
        entries.push({ kind: 'site', site: s });
        if (entries.length >= 9) return entries;
      }
    }
    return entries;
  }, [
    activeTab,
    filteredAllApps,
    filteredFavoriteSites,
    filteredPinnedApps,
    visibleBoards,
    state.externalSites,
    queryLower,
    selectedBoardId,
    ungroupedSites,
  ]);

  const badgeIndexByKey = useMemo(() => {
    const map = new Map<string, number>();
    quickLaunchItems.forEach((entry, idx) => {
      const key = entry.kind === 'site' ? `site:${entry.site.id}` : `app:${entry.app.id}`;
      if (!map.has(key)) map.set(key, idx + 1);
    });
    return map;
  }, [quickLaunchItems]);

  const hasBlockingOverlay = Boolean(
    commandOpen ||
      customizeDrawerOpen ||
      startPageModalOpen ||
      shortcutsModalOpen ||
      siteModal.open ||
      utilitiesDrawerTab ||
      inspectedAppId ||
      pendingTransfer ||
      creatingBoard ||
      actionSheetSite
  );

  // Conflict-free 1..9 quick launch (zero OS/browser tab-switch conflict) + Shift badge preview
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hasBlockingOverlay) {
        if (shiftHeld) setShiftHeld(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(target?.isContentEditable);
      if (isTyping) return;

      if (e.key === 'Shift' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setShiftHeld(true);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (!/^[1-9]$/.test(e.key)) return;

      const digit = Number(e.key);
      const entry = quickLaunchItems[digit - 1];
      if (!entry) return;
      e.preventDefault();
      if (entry.kind === 'app') {
        launchApp(entry.app);
        triggerHiddenAnchor(entry.app.url, portalPrefs.openLinksInNewTab);
      } else {
        if (hasSavedSites && !entry.site.id.startsWith('wslink_')) {
          recordSiteVisit(entry.site);
        } else {
          launchExternalUrl(entry.site.name, entry.site.url, 'resource_open');
        }
        const openNew = entry.site.openInNewTab === false ? false : portalPrefs.openLinksInNewTab;
        triggerHiddenAnchor(entry.site.url, openNew);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false);
    };
    const onBlur = () => setShiftHeld(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    hasBlockingOverlay,
    shiftHeld,
    quickLaunchItems,
    launchApp,
    recordSiteVisit,
    launchExternalUrl,
    hasSavedSites,
    portalPrefs.openLinksInNewTab,
  ]);

  if (!websitesEnabled && !appsEnabled) return null;

  // Adaptive 4-column mobile icon grid for both 'grid' and 'tiles' so 8-12 items fit cleanly above the fold
  const gridClass = 'studio-grid ' + (
    viewMode === 'grid'
      ? 'grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2'
      : viewMode === 'tiles'
      ? 'grid grid-cols-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-2.5'
      : 'grid grid-cols-1 md:grid-cols-2 gap-1.5');

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    const id = addCustomBoard(newBoardName);
    if (id) {
      setNewBoardName('');
      setCreatingBoard(false);
      setSelectedBoardId(id);
    }
  };

  const renderAltBadge = (key: string) => {
    const num = badgeIndexByKey.get(key);
    if(!shiftHeld && profile.badges==='yes' && state.preferences.recordHistory){
      const event=state.activityHistory.find(e=>e.appId && key==='app:'+e.appId && (e.workspaceId??null)===(activeContext?.kind==='ws'?activeContext.id:null));
      const count=event?.visits??state.externalSites.find(s=>key==='site:'+s.id)?.visitCount;
      if(count)return <span className="studio-badge">{count}</span>;
    }
    if (!shiftHeld || !num) return null;
    return (
      <span
        aria-hidden="true"
        className="hidden sm:inline-flex items-center justify-center absolute top-1 left-1 z-10 w-5 h-5 rounded-md bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] font-mono text-[10px] font-bold shadow-sm pointer-events-none"
      >
        {num}
      </span>
    );
  };

  const renderSiteItem = (site: ExternalSite, draggableEnabled: boolean) => {
    const tileKey = `site:${site.id}`;
    const isDragging = dragItem?.kind === 'site' && dragItem.id === site.id;
    const isDropTarget =
      dragOverKey === tileKey && dragItem?.kind === 'site' && dragItem.id !== site.id;
    const domain = getDomainLabel(site.url);
    const isPersistedSite = hasSavedSites && !site.id.startsWith('wslink_');

    const dragProps =
      profile.lock!=='yes' && draggableEnabled && isPersistedSite
        ? {
            draggable: true,
            onDragStart: (e: React.DragEvent) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', site.id);
              setDragItem({ kind: 'site', id: site.id });
            },
            onDragOver: (e: React.DragEvent) => {
              if (dragItem?.kind !== 'site') return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverKey !== tileKey) setDragOverKey(tileKey);
            },
            onDragLeave: () => {
              if (dragOverKey === tileKey) setDragOverKey(null);
            },
            onDrop: (e: React.DragEvent) => {
              if (dragItem?.kind !== 'site') return;
              e.preventDefault();
              reorderPinnedSitesById(dragItem.id, site.id);
              setDragItem(null);
              setDragOverKey(null);
            },
            onDragEnd: () => {
              setDragItem(null);
              setDragOverKey(null);
            },
          }
        : {};

    const handleClick = () => {
      if (isPersistedSite) {
        recordSiteVisit(site);
      } else {
        launchExternalUrl(site.name, site.url, 'resource_open');
      }
    };

    const desktopActionButtons = isPersistedSite ? (
      <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openSiteModal({ editingSite: site });
          }}
          title={pt.ultimate.dockEditSite}
          aria-label={`${pt.ultimate.dockEditSite}: ${site.name}`}
          className="p-1 rounded-md bg-[var(--hub-surface)]/95 border border-[var(--hub-border)] text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
        >
          <Pencil className="w-2.5 h-2.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSitePinned(site.id);
          }}
          title={site.pinned ? pt.ultimate.dockUnpinSite : pt.ultimate.dockQuickPin}
          aria-label={`${site.pinned ? pt.ultimate.dockUnpinSite : pt.ultimate.dockQuickPin}: ${site.name}`}
          className="p-1 rounded-md bg-[var(--hub-surface)]/95 border border-[var(--hub-border)] text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
        >
          {site.pinned ? (
            <PinOff className="w-2.5 h-2.5" aria-hidden="true" />
          ) : (
            <Pin className="w-2.5 h-2.5" aria-hidden="true" />
          )}
        </button>
      </div>
    ) : !hasSavedSites ? (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          adoptSingleStarterSite(site);
        }}
        title={pt.ultimate.dockQuickPin}
        aria-label={`${pt.ultimate.dockQuickPin}: ${site.name}`}
        className="hidden sm:inline-flex p-1 rounded-md bg-[var(--hub-surface)]/95 border border-[var(--hub-border)] text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity cursor-pointer"
      >
        <Pin className="w-2.5 h-2.5" aria-hidden="true" />
      </button>
    ) : null;

    // Mobile >=44px touch action sheet trigger (replaces cramped hover/pin icons on phones)
    const mobileMoreButton = isPersistedSite ? (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setActionSheetSite(site);
        }}
        aria-label={`${ct.launchpad.moreActions}: ${site.name}`}
        className="sm:hidden inline-flex items-start justify-end p-1 w-11 h-11 text-[#64748B] active:text-[#2563EB] cursor-pointer"
      >
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[var(--hub-bg)]/90 border border-[var(--hub-border)]">
          <MoreHorizontal className="w-3 h-3" aria-hidden="true" />
        </span>
      </button>
    ) : null;

    const frameClasses = `group relative rounded-xl border bg-[var(--hub-surface)] transition-all duration-150 sm:hover:-translate-y-0.5 active:scale-[0.98] ${
      isDropTarget
        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/30'
        : 'border-[var(--hub-border)] hover:border-[#2563EB]/60 dark:hover:border-[#3B82F6]/60 hover:shadow-xs'
    } ${isDragging ? 'opacity-50 scale-[0.98]' : ''}`;

    if (viewMode === 'list') {
      return (
        <div
          key={site.id}
          {...dragProps}
          className={`${frameClasses} flex items-center justify-between gap-2 pl-3 pr-1 sm:pr-3 min-h-[48px] sm:min-h-[44px]`}
        >
          {renderAltBadge(tileKey)}
          <a
            title={site.name} aria-label={site.name} href={site.url}
            target={site.openInNewTab === false ? '_self' : openTarget}
            rel={site.openInNewTab === false || openTarget === '_self' ? undefined : 'noopener noreferrer'}
            onClick={handleClick}
            className="flex items-center gap-2.5 min-w-0 flex-1 py-2"
          >
            <SiteFavicon url={site.url} name={site.name} color={site.iconColor} badge={site.icon} size="sm" />
            <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate">
              {site.name}
            </span>
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] truncate hidden sm:inline">
              {domain}
            </span>
          </a>
          <div className="shrink-0 flex items-center">
            {desktopActionButtons}
            {isPersistedSite && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActionSheetSite(site);
                }}
                aria-label={`${ct.launchpad.moreActions}: ${site.name}`}
                className="sm:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      );
    }

    if (viewMode === 'tiles') {
      return (
        <div key={site.id} {...dragProps} className={frameClasses}>
          {renderAltBadge(tileKey)}
          <a
            title={site.name} aria-label={site.name} href={site.url}
            target={site.openInNewTab === false ? '_self' : openTarget}
            rel={site.openInNewTab === false || openTarget === '_self' ? undefined : 'noopener noreferrer'}
            onClick={handleClick}
            className="flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-1.5 sm:gap-3 px-1 sm:px-3 py-2.5 sm:py-3 min-h-[76px] sm:min-h-[60px] text-center sm:text-left"
          >
            <SiteFavicon url={site.url} name={site.name} color={site.iconColor} badge={site.icon} size="md" />
            <div className="min-w-0 w-full sm:flex-1">
              <div className="text-[10.5px] leading-tight sm:text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate">
                {site.name}
              </div>
              <div className="hidden sm:block text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                {site.description || domain}
              </div>
            </div>
          </a>
          <div className="hidden sm:block absolute top-1.5 right-1.5">{desktopActionButtons}</div>
          {mobileMoreButton && (
            <div className="sm:hidden absolute top-0 right-0">{mobileMoreButton}</div>
          )}
        </div>
      );
    }

    return (
      <div key={site.id} {...dragProps} className={frameClasses}>
        {renderAltBadge(tileKey)}
        <a
          title={site.name} aria-label={site.name} href={site.url}
          target={site.openInNewTab === false ? '_self' : openTarget}
          rel={site.openInNewTab === false || openTarget === '_self' ? undefined : 'noopener noreferrer'}
          onClick={handleClick}
          className="flex flex-col items-center justify-center gap-1.5 px-1 sm:px-2 py-2.5 sm:py-3 min-h-[76px] text-center"
        >
          <SiteFavicon url={site.url} name={site.name} color={site.iconColor} badge={site.icon} size="md" />
          <span className="text-[10.5px] leading-tight sm:text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate w-full">
            {site.name}
          </span>
        </a>
        <div className="hidden sm:block absolute top-1 right-1">{desktopActionButtons}</div>
        {mobileMoreButton && (
          <div className="sm:hidden absolute top-0 right-0">{mobileMoreButton}</div>
        )}
      </div>
    );
  };

  const renderAppItem = (
    app: NonNullable<ReturnType<typeof getAppById>>,
    options?: { draggable?: boolean; showPinToggle?: boolean }
  ) => {
    const tileKey = `app:${app.id}`;
    const isDragging = dragItem?.kind === 'app' && dragItem.id === app.id;
    const isDropTarget =
      dragOverKey === tileKey && dragItem?.kind === 'app' && dragItem.id !== app.id;
    const isPinned = state.pinnedAppIds.includes(app.id);
    const shortDesc = pickText(app.shortDescription, locale);

    const dragProps = profile.lock!=='yes' && options?.draggable
      ? {
          draggable: true,
          onDragStart: (e: React.DragEvent) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', app.id);
            setDragItem({ kind: 'app', id: app.id });
          },
          onDragOver: (e: React.DragEvent) => {
            if (dragItem?.kind !== 'app') return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dragOverKey !== tileKey) setDragOverKey(tileKey);
          },
          onDragLeave: () => {
            if (dragOverKey === tileKey) setDragOverKey(null);
          },
          onDrop: (e: React.DragEvent) => {
            if (dragItem?.kind !== 'app') return;
            e.preventDefault();
            reorderPinnedAppsById(dragItem.id, app.id);
            setDragItem(null);
            setDragOverKey(null);
          },
          onDragEnd: () => {
            setDragItem(null);
            setDragOverKey(null);
          },
        }
      : {};

    const frameClasses = `group relative rounded-xl border bg-[#F8FAFF] dark:bg-[#141B29] transition-all duration-150 sm:hover:-translate-y-0.5 active:scale-[0.98] ${
      isDropTarget
        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/30'
        : 'border-[#DCE6F7] dark:border-[#24324A] hover:border-[#2563EB]/70 dark:hover:border-[#3B82F6]/70 hover:shadow-xs'
    } ${isDragging ? 'opacity-50 scale-[0.98]' : ''}`;

    const actionButtons = (
      <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
        {options?.showPinToggle && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              togglePinned(app.id);
            }}
            title={isPinned ? ct.launchpad.unpinApp : ct.launchpad.pinApp}
            aria-label={`${isPinned ? ct.launchpad.unpinApp : ct.launchpad.pinApp}: ${app.name}`}
            className={`p-1 rounded-md bg-[var(--hub-surface)]/95 border border-[var(--hub-border)] cursor-pointer ${
              isPinned
                ? 'text-[#2563EB] dark:text-[#60A5FA]'
                : 'text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA]'
            }`}
          >
            {isPinned ? (
              <PinOff className="w-2.5 h-2.5" aria-hidden="true" />
            ) : (
              <Pin className="w-2.5 h-2.5" aria-hidden="true" />
            )}
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setInspectedAppId(app.id);
          }}
          title={ct.launchpad.inspectApp}
          aria-label={`${ct.launchpad.inspectApp}: ${app.name}`}
          className="p-1 rounded-md bg-[var(--hub-surface)]/95 border border-[var(--hub-border)] text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
        >
          <Info className="w-2.5 h-2.5" aria-hidden="true" />
        </button>
      </div>
    );

    if (viewMode === 'list') {
      return (
        <div key={app.id} {...dragProps} className={`${frameClasses} flex items-center justify-between gap-2 px-3 min-h-[44px]`}>
          {renderAltBadge(tileKey)}
          <a
            title={app.name} aria-label={app.name} href={app.url}
            target={openTarget}
            rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
            onClick={() => launchApp(app)}
            className="flex items-center gap-2.5 min-w-0 flex-1 py-2"
          >
            <span data-category={app.category} className="app-mark w-7 h-7 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#DBEAFE] dark:border-[#262F3D] flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA] shrink-0">
              <AppIcon name={app.iconName} className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate">
              {app.name}
            </span>
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate hidden sm:inline">
              {shortDesc}
            </span>
          </a>
          <div className="shrink-0">{actionButtons}</div>
        </div>
      );
    }

    if (viewMode === 'tiles') {
      return (
        <div key={app.id} {...dragProps} className={frameClasses}>
          {renderAltBadge(tileKey)}
          <a
            title={app.name} aria-label={app.name} href={app.url}
            target={openTarget}
            rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
            onClick={() => launchApp(app)}
            className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 px-1 sm:px-3 py-2.5 sm:py-3 min-h-[76px] sm:min-h-[60px] text-center sm:text-left"
          >
            <span data-category={app.category} className="app-mark w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#DBEAFE] dark:border-[#262F3D] flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA] shrink-0">
              <AppIcon name={app.iconName} className="w-4 h-4" />
            </span>
            <div className="min-w-0 w-full sm:flex-1">
              <div className="text-[10.5px] leading-tight sm:text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate">
                {app.name}
              </div>
              <div className="hidden sm:block text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                {shortDesc}
              </div>
            </div>
          </a>
          <div className="hidden sm:block absolute top-1.5 right-1.5">{actionButtons}</div>
        </div>
      );
    }

    return (
      <div key={app.id} {...dragProps} className={frameClasses}>
        {renderAltBadge(tileKey)}
        <a
          title={app.name} aria-label={app.name} href={app.url}
          target={openTarget}
          rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
          onClick={() => launchApp(app)}
          className="flex flex-col items-center justify-center gap-1.5 px-1 sm:px-2 py-2.5 sm:py-3 min-h-[76px] text-center"
        >
          <span data-category={app.category} className="app-mark w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#DBEAFE] dark:border-[#262F3D] flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA]">
            <AppIcon name={app.iconName} className="w-4 h-4" />
          </span>
          <span className="text-[10.5px] leading-tight sm:text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate w-full">
            {app.name}
          </span>
        </a>
        <div className="hidden sm:block absolute top-1 right-1">{actionButtons}</div>
      </div>
    );
  };

  const tabs: Array<{ id: PortalLauncherTab; label: string; count: number; show: boolean }> = [
    {
      id: 'favorites',
      label: ct.launchpad.tabFavorites,
      count: favoriteSites.length + pinnedApps.length,
      show: websitesEnabled,
    },
    {
      id: 'collections',
      label: ct.launchpad.tabCollections,
      count: customBoards.length,
      show: websitesEnabled,
    },
    {
      id: 'apps',
      label: ct.launchpad.tabAllApps,
      count: allApps.length,
      show: appsEnabled,
    },
  ];

  return (
    <section aria-labelledby="portal-launchpad-heading" className="space-y-3">
      {/* Header Row: Title + Tabs + Filter + View Switcher + Add Site */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <h2
            id="portal-launchpad-heading"
            className="font-display text-sm font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {ct.launchpad.title}
          </h2>

          {/* Inline Launchpad Tabs (calm segmented track so + Add Site stays the single primary CTA) */}
          <div
            role="tablist"
            aria-label={ct.launchpad.title}
            className="hub-choices items-center gap-0.5 p-0.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface-subtle)]"
          >
            {tabs
              .filter((t) => t.show)
              .map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[var(--hub-surface)] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Cue name={tab.id} /><span>{tab.label}</span>
                    <span className="font-mono text-[10px] opacity-70 tabular-nums">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Right Controls: Quick Filter, View Switcher, Add Site */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={ct.launchpad.filterPlaceholder}
              aria-label={ct.launchpad.filterPlaceholder}
              className="w-36 sm:w-44 pl-8 pr-6 h-8 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#64748B]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label={ct.launchpad.clearFilter}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Grid | Tiles | List View Mode Switcher */}
          <div
            role="group"
            aria-label={ct.customize.launcherViewHeading}
            className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)]"
          >
            {(
              [
                ['grid', ct.launchpad.viewGrid, Grid2x2],
                ['tiles', ct.launchpad.viewTiles, LayoutGrid],
                ['list', ct.launchpad.viewList, List],
              ] as const
            ).map(([mode, label, Icon]) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  title={label}
                  aria-label={label}
                  onClick={() => setViewMode(mode)}
                  className={`inline-flex items-center gap-1 px-2 h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {websitesEnabled && (
            <button
              type="button"
              onClick={() =>
                openSiteModal({
                  defaultBoardId: activeContext?.kind === 'board' ? activeContext.id : undefined,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pt.ribbonAddSite}</span>
            </button>
          )}
        </div>
      </div>

      {/* Lightweight Contextual Switcher (scopes Launchpad, Today tasks & Continue in 1 click) */}
      {activeTab === 'favorites' && (
        <div
          role="group"
          aria-label={ct.launchpad.contextSpacesLabel}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] shrink-0 mr-1">
            <Layers className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">{ct.launchpad.contextSpacesLabel}:</span>
          </span>
          <button
            type="button"
            aria-pressed={!activeContext}
            onClick={() => setActiveContextId(null)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              !activeContext
                ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {ct.launchpad.contextAll}
          </button>
          <button type="button" className="shrink-0 text-xs text-blue-600 dark:text-blue-400 hover:underline"
            onClick={() => navigate(activeContext?.kind === 'ws' ? '/workspaces/' + activeContext.id : '/workspaces')}>
            <Cue name="workspaces" />{dict.modes.workspace} <ArrowRight size={14} className="inline" aria-hidden="true" />
          </button>
          {customBoards.map((board) => {
            const ctxKey = `board:${board.id}`;
            const selected = activeContextId === ctxKey;
            return (
              <button
                key={ctxKey}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveContextId(selected ? null : ctxKey)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selected
                    ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                    : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Cue name="boards" />{board.name}
              </button>
            );
          })}
          {activeWorkspaces.map((ws) => {
            const ctxKey = `ws:${ws.id}`;
            const selected = activeContextId === ctxKey;
            return (
              <button
                key={ctxKey}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveContextId(selected ? null : ctxKey)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selected
                    ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                    : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Cue name="workspace" />{ws.name}
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: FAVORITES (Uncapped Pinned Sites + Uncapped Pinned THIEPN Apps) */}
      {activeTab === 'favorites' && (
        <div className="space-y-3">
          {/* Starter Preset Strip (only shown for new visitors before saving their own sites) */}
          {showStarterMode && !activeContext && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs">
              <div className="hub-presets flex flex-wrap items-center gap-x-1 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  <Compass className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>{pt.ultimate.dockStarterLabel}:</span>
                </span>
                {(
                  [
                    ['general', pt.ultimate.presetGeneral],
                    ['student', pt.ultimate.presetStudent],
                    ['developer', pt.ultimate.presetDeveloper],
                  ] as Array<[PortalStarterPresetId, string]>
                ).map(([pid, label]) => {
                  const active = activePreset === pid;
                  return (
                    <button
                      key={pid} aria-pressed={active}
                      type="button"
                      onClick={() => setStarterPreset(pid)}
                      className={`font-medium transition-colors cursor-pointer ${
                        active
                          ? 'text-[#2563EB] dark:text-[#60A5FA]'
                          : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Cue name={pid} />{label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => adoptStarterSites(activePreset)}
                  className="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {pt.ultimate.dockAdoptPreset}
                </button>
                <button
                  type="button"
                  onClick={dismissStarterBanner}
                  className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  {pt.ultimate.dockDismissStarter}
                </button>
              </div>
            </div>
          )}

          {filteredFavoriteSites.length === 0 && filteredPinnedApps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--hub-border)] bg-[var(--hub-surface)] p-6 text-center space-y-2.5">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {filterQuery ? ct.launchpad.emptyFilter : ct.launchpad.emptyCollection}
              </p>
              <div className="flex items-center justify-center gap-2">
                {activeContext && (
                  <button
                    type="button"
                    onClick={() => setActiveContextId(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                  >
                    {ct.launchpad.contextReturnAll}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    openSiteModal({
                      defaultBoardId: activeContext?.kind === 'board' ? activeContext.id : undefined,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pt.ribbonAddSite}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className={gridClass}>
              {filteredFavoriteSites.map((site) => renderSiteItem(site, hasSavedSites && !activeContext))}
              {filteredPinnedApps.map((app) =>
                renderAppItem(app, { draggable: !activeContext, showPinToggle: true })
              )}
            </div>
          )}

          {!activeContext && appsEnabled && !queryLower && suggestions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                <Cue name="favorites" />{suggestionLabel(locale)}
              </h3>
              <div className={gridClass}>
                {suggestions.map(id => renderAppItem(getAppById(id)!, {showPinToggle:true}))}
              </div>
            </div>
          )}

          {/* Subtle bottom bar linking to all sites & suite */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <div className="flex items-center gap-3">
              <span>
                {hasSavedSites && filteredFavoriteSites.length >= 2 && !activeContext && profile.lock!=='yes'
                  ? pt.ultimate.dockDragHint
                  : `${filteredFavoriteSites.length} ${ct.launchpad.sitesCountSuffix} · ${filteredPinnedApps.length} ${ct.launchpad.appsCountSuffix}`}
              </span>
              <span className="shortcut-hint hidden lg:inline font-mono text-[11px] opacity-75">
                · {ct.launchpad.altLaunchHint}
              </span>
            </div>
            <div className="flex items-center gap-4 font-medium">
              <button
                type="button"
                onClick={() => navigate('/boards')}
                className="text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                {ct.launchpad.manageBoards}
              </button>
              {appsEnabled && (
                <button
                  type="button"
                  onClick={() => setActiveTab('apps')}
                  className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <span>{ct.launchpad.tabAllApps}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COLLECTIONS (Mixed Websites + Linked THIEPN Apps) */}
      {activeTab === 'collections' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedBoardId('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  selectedBoardId === 'all'
                    ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                    : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {ct.launchpad.allCollections}
              </button>
              {customBoards.map((board) => (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => setSelectedBoardId(board.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    selectedBoardId === board.id
                      ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                      : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {board.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCreatingBoard((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pt.ultimate.boardCreateBtn}</span>
            </button>
          </div>

          {creatingBoard && (
            <form
              onSubmit={handleCreateBoard}
              className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-[var(--hub-border)] bg-[var(--hub-surface)]"
            >
              <input
                type="text"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder={pt.ultimate.boardNewPlaceholder}
                aria-label={pt.ultimate.boardNewPlaceholder}
                className="flex-1 min-w-[180px] px-3 h-9 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <button
                type="submit"
                className="px-3 h-9 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
              >
                {pt.ultimate.boardCreateBtn}
              </button>
            </form>
          )}

          {customBoards.length === 0 && ungroupedSites.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--hub-border)] bg-[var(--hub-surface)] p-6 text-center space-y-2">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {ct.launchpad.emptyCollection}
              </p>
              <button
                type="button"
                onClick={() => setCreatingBoard(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pt.ultimate.boardCreateBtn}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleBoards.map((board) => {
                const boardSites = (state.externalSites ?? []).filter(
                  (s) =>
                    s.boardId === board.id &&
                    (!queryLower ||
                      s.name.toLowerCase().includes(queryLower) ||
                      s.url.toLowerCase().includes(queryLower))
                );
                const boardApps = (board.appIds ?? [])
                  .map((id) => getAppById(id))
                  .filter((a): a is NonNullable<typeof a> => {
                    if (!a) return false;
                    return !queryLower || a.name.toLowerCase().includes(queryLower);
                  });
                const isPickingApps = linkingAppsBoardId === board.id;

                return (
                  <div
                    key={board.id}
                    className="rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {board.name}
                        </h3>
                        {board.description && (
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                            {board.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => openSiteModal({ defaultBoardId: board.id })}
                          className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{pt.ribbonAddSite}</span>
                        </button>
                        {appsEnabled && (
                          <button
                            type="button"
                            onClick={() =>
                              setLinkingAppsBoardId(isPickingApps ? null : board.id)
                            }
                            className="text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                          >
                            {ct.launchpad.toggleAppInBoard}
                          </button>
                        )}
                      </div>
                    </div>

                    {isPickingApps && (
                      <div className="p-3 rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                          <span>{ct.launchpad.mixedAppsLabel}</span>
                          <button
                            type="button"
                            onClick={() => setLinkingAppsBoardId(null)}
                            className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {allApps.map((app) => {
                            const linked = (board.appIds ?? []).includes(app.id);
                            return (
                              <button
                                key={app.id}
                                type="button"
                                aria-pressed={linked}
                                onClick={() => toggleAppInBoard(board.id, app.id)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                                  linked
                                    ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                                    : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]'
                                }`}
                              >
                                <AppIcon name={app.iconName} className="w-3.5 h-3.5" />
                                <span>{app.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {boardSites.length === 0 && boardApps.length === 0 ? (
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {ct.launchpad.emptyCollection}
                      </p>
                    ) : (
                      <div className={gridClass}>
                        {boardSites.map((site) => renderSiteItem(site, false))}
                        {boardApps.map((app) =>
                          renderAppItem(app, { draggable: false, showPinToggle: true })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {selectedBoardId === 'all' && ungroupedSites.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                      {ct.launchpad.uncategorized}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/boards')}
                      className="text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {ct.launchpad.manageBoards}
                    </button>
                  </div>
                  <div className={gridClass}>
                    {ungroupedSites.map((site) => renderSiteItem(site, true))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ALL 14 THIEPN APPS (Immediate Uncapped Suite Access) */}
      {activeTab === 'apps' && appsEnabled && (
        <div className="space-y-3">
          {filteredAllApps.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4 text-center">
              {ct.appSwitcher.noMatches}
            </p>
          ) : (
            <div className={gridClass}>
              {filteredAllApps.map((app) =>
                renderAppItem(app, { draggable: false, showPinToggle: true })
              )}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>
                {allApps.length} {ct.launchpad.appsCountSuffix}
              </span>
            </span>
            <button
              type="button"
              onClick={() => navigate('/apps')}
              className="inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>{ct.launchpad.openSuite}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Thumb-friendly Mobile Action Sheet */}
      <MobileSiteActionSheet
        site={actionSheetSite}
        onClose={() => setActionSheetSite(null)}
      />
    </section>
  );
}
