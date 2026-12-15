import { profileFor, provider, validStudio, type Profile, type Layout } from '../studio/model';
import { useStudio } from '../studio/runtime';
import { workspaceScope } from '../utils/continuity';
import { withContext } from '../utils/store';
import {loadLocale} from '../i18n/load';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BUILT_IN_FLOWS, getAppById } from '../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { TRANSLATIONS, type Dictionary } from '../i18n/translations';
import type {
  AppDefinition,
  ExternalSite,
  HubState,
  Locale,
  ParsedRoute,
  ThemeMode,
} from '../types/hub';
import {
  mergeImportedState,
  loadHubStateFromStorage,
  parseHubRoute,
  recordActivity,
  unifyLegacyShortcutsIntoSites,
} from '../utils/store';
import { parseExternalStorageEvent, reconcileCrossTabWrite } from '../utils/sync';
import type { PortableTransferPayload } from '../utils/transfer';
import { browserStorage } from '../utils/browserStorage';
import type { readStartup } from '../startup';
import { validateHubBackupPayload } from '../utils/validation';
import { useFocusTimerDomain } from './domains/useFocusTimerDomain';
import { usePortalDomain } from './domains/usePortalDomain';
import { useProductivityDomain } from './domains/useProductivityDomain';
import {
  useWorkspaceDomain,
  type ActiveFlowRunnerState,
} from './domains/useWorkspaceDomain';

export type { ActiveFlowRunnerState };

export interface ToastNotice {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export type UtilityTabId = 'calc' | 'units' | 'currency' | 'clock' | 'text' | 'date';

export interface SiteModalPrefill {
  name: string;
  url: string;
  notice?: string;
}

export interface SiteModalState {
  open: boolean;
  editingSite: ExternalSite | null;
  defaultBoardId?: string;
  prefill?: SiteModalPrefill;
}

type PortalDomainReturn = ReturnType<typeof usePortalDomain>;
type ProductivityDomainReturn = ReturnType<typeof useProductivityDomain>;
type FocusTimerDomainReturn = ReturnType<typeof useFocusTimerDomain>;
type WorkspaceDomainReturn = ReturnType<typeof useWorkspaceDomain>;

export interface HubContextValue
  extends PortalDomainReturn,
    ProductivityDomainReturn,
    FocusTimerDomainReturn,
    WorkspaceDomainReturn {
  profile: Profile;
  layout?: Layout;
  previewProfile: (value:Profile|null)=>void;
  state: HubState;
  route: ParsedRoute;
  locale: Locale;
  dict: Dictionary;
  isOnline: boolean;
  storageWarning: string | null;
  hasSyncConflict: boolean;
  acceptExternalSync: () => void;
  keepLocalSync: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  utilitiesDrawerTab: UtilityTabId | null;
  openUtilitiesDrawer: (tab?: UtilityTabId) => void;
  closeUtilitiesDrawer: () => void;
  customizeDrawerOpen: boolean | 'studio';
  setCustomizeDrawerOpen: (open: boolean | 'studio') => void;
  startPageModalOpen: boolean;
  setStartPageModalOpen: (open: boolean) => void;
  shortcutsModalOpen: boolean;
  setShortcutsModalOpen: (open: boolean) => void;
  pendingTransfer: PortableTransferPayload | null;
  setPendingTransfer: (payload: PortableTransferPayload | null) => void;
  initialOmniboxQuery: string | null;
  setInitialOmniboxQuery: (query: string | null) => void;
  siteModal: SiteModalState;
  openSiteModal: (options?: {
    editingSite?: ExternalSite | null;
    defaultBoardId?: string;
    prefill?: SiteModalPrefill;
  }) => void;
  closeSiteModal: () => void;
  inspectedAppId: string | null;
  setInspectedAppId: (id: string | null) => void;
  activeDocumentId: string | null;
  setActiveDocumentId: (id: string | null) => void;
  activeFlowRunner: ActiveFlowRunnerState | null;
  toast: ToastNotice | null;
  dismissToast: () => void;
  showToast: (message: string, onUndo?: () => void) => void;
  navigate: (path: string) => void;
  launchApp: (app: AppDefinition, deepLinkPath?: string) => void;
  launchExternalUrl: (
    label: string,
    url: string,
    kind?: 'shortcut_launch' | 'resource_open',
    appId?: string
  ) => void;
}

const HubContext = createContext<HubContextValue | null>(null);

export function HubProvider({ children, snapshot, query }: {
  children: React.ReactNode;
  snapshot: ReturnType<typeof readStartup>;
  query: string | null;
}) {
  const lastKnownSerializedRef = useRef(snapshot.raw);
  const pendingExternalSyncRef = useRef<{ state: HubState; serialized: string } | null>(null);
  const [state, setState] = useState<HubState>(() => {
    const prepare = (hub: HubState) => {
      const studio = hub.preferences.studio;
      if(!studio) return hub;
      if(!validStudio(studio)) {
        delete hub.preferences.studio;
        return hub;
      }
      return location.pathname==='/' && !location.search && studio.home && hub.workspaces.some(w=>w.id===studio.home&&!w.archived)
        ? withContext(hub,'ws:'+studio.home) : hub;
    };
    if (snapshot.saved) {
      const strict = validateHubBackupPayload(snapshot.saved, { preserveRunningFocus: true });
      if (strict.ok) return prepare(unifyLegacyShortcutsIntoSites(strict.state));
    }
    const base = loadHubStateFromStorage();
    return prepare(snapshot.saved ? unifyLegacyShortcutsIntoSites(mergeImportedState(base, snapshot.saved)) : base);
  });
  const [preview,previewProfile] = useState<Profile|null>(null);
  const scope=workspaceScope(state);
  const savedProfile=useMemo(()=>profileFor(state.preferences.studio,scope),[state.preferences.studio,scope]);
  const profile=preview??savedProfile;
  const layout=useStudio(profile,state.preferences.theme);
  // Presets only set an idle timer. Switching workspaces must not interrupt a session.
  useEffect(()=>{
    const minutes=savedProfile.focus;
    if(!minutes)return;
    setState(prev=>{
      const f=prev.focusSession;
      if(f.isRunning || f.phase!=='focus'||f.remainingSeconds!==f.durationMinutes*60||f.durationMinutes===minutes)return prev;
      return {...prev,focusSession:{...f,durationMinutes:minutes,remainingSeconds:minutes*60}};
    });
  },[savedProfile.focus,scope]);
  const persistedState = useRef(snapshot.saved ? state : null);
  const unsaved = useRef(false);

  const [route, setRoute] = useState<ParsedRoute>(() => {
    if (typeof window === 'undefined') return parseHubRoute('/');
    const path = window.location.pathname;
    if(path==='/' && !location.search && profile.start && profile.start!=='inherit') return parseHubRoute(profile.start);
    if (path === '/' && state.preferences.defaultStartSurface === 'today') {
      return parseHubRoute('/today');
    }
    return parseHubRoute(path);
  });

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [hasSyncConflict, setHasSyncConflict] = useState(false);
  const [commandOpen, setCommandOpen] = useState(query !== null);
  const [utilitiesDrawerTab, setUtilitiesDrawerTab] = useState<UtilityTabId | null>(null);
  const [customizeDrawerOpen, setCustomizeDrawerOpen] = useState<boolean | 'studio'>(false);
  const [startPageModalOpen, setStartPageModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [pendingTransfer, setPendingTransfer] = useState<PortableTransferPayload | null>(null);
  const [initialOmniboxQuery, setInitialOmniboxQuery] = useState<string | null>(query);
  const [siteModal, setSiteModal] = useState<SiteModalState>({
    open: false,
    editingSite: null,
  });
  const [inspectedAppId, setInspectedAppId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const parsed = parseHubRoute(window.location.pathname);
    return parsed.appId ?? null;
  });
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [activeFlowRunner, setActiveFlowRunner] = useState<ActiveFlowRunnerState | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const requested = state.preferences.locale;
  const [loaded,setLoaded] = useState<Locale>(()=>TRANSLATIONS[requested] ? requested : Object.keys(TRANSLATIONS)[0] as Locale);
  const locale = TRANSLATIONS[requested] ? requested : loaded;
  useEffect(()=>{
    let active = true;
    if (!TRANSLATIONS[requested]) {
      void loadLocale(requested).then(()=>{if(active)setLoaded(requested);})
        .catch(()=>{if(active) setStorageWarning('Language unavailable offline.');});
    }
    return ()=>{active=false;};
  },[requested]);
  const dict = TRANSLATIONS[locale];

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    const id = `toast_${Date.now()}`;
    setToast({ id, message, onUndo });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const openUtilitiesDrawer = useCallback((tab: UtilityTabId = 'calc') => {
    setUtilitiesDrawerTab(tab);
  }, []);

  const closeUtilitiesDrawer = useCallback(() => {
    setUtilitiesDrawerTab(null);
  }, []);

  const openSiteModal = useCallback(
    (options?: {
      editingSite?: ExternalSite | null;
      defaultBoardId?: string;
      prefill?: SiteModalPrefill;
    }) => {
      setSiteModal({
        open: true,
        editingSite: options?.editingSite ?? null,
        defaultBoardId: options?.defaultBoardId,
        prefill: options?.prefill,
      });
    },
    []
  );

  const closeSiteModal = useCallback(() => {
    setSiteModal({ open: false, editingSite: null });
  }, []);

  const navigate = useCallback((path: string) => {
    const parsed = parseHubRoute(path);
    setRoute(parsed);
    setInspectedAppId(parsed.appId ?? null);
    if (typeof window !== 'undefined') {
      try {
        const dest = ['/apps','/directory','/inbox','/flows','/about'].includes(parsed.path)
          ? '/portal' + parsed.path : parsed.workspaceId ? '/workspaces?desk=' + encodeURIComponent(parsed.workspaceId) : parsed.path;
        const url = parsed.section === 'system' ? dest + '/' : dest;
        if (window.location.pathname + window.location.search !== url) window.history.pushState({}, '', url);
      } catch {
        // Ignore history pushState restriction in sandboxed frames
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const launchApp = useCallback(
    (app: AppDefinition, deepLinkPath?: string) => {
      const url = deepLinkPath ? `${app.url}${deepLinkPath}` : app.url;
      setState((prev) =>
        recordActivity(prev, {
          kind: 'app_launch',
          title: deepLinkPath ? `${app.name} (${deepLinkPath})` : app.name,
          subtitle: url.replace(/^https?:\/\//, ''),
          targetUrl: url,
          appId: app.id,
        })
      );
      showToast(`${app.name} → ${url.replace(/^https?:\/\//, '')}`);
    },
    [showToast]
  );

  const launchExternalUrl = useCallback(
    (
      label: string,
      url: string,
      kind: 'shortcut_launch' | 'resource_open' = 'shortcut_launch',
      appId?: string
    ) => {
      setState((prev) =>
        recordActivity(prev, {
          kind,
          title: label,
          subtitle: url.replace(/^https?:\/\//, ''),
          targetUrl: url,
          appId,
        })
      );
      showToast(`${label} → ${url.replace(/^https?:\/\//, '')}`);
    },
    [showToast]
  );

  // Domain slices
  const portalDomain = usePortalDomain({ state, setState, locale, dict, showToast });
  const productivityDomain = useProductivityDomain({ state, setState, locale, dict, showToast });
  const focusTimerDomain = useFocusTimerDomain({
    state,
    setState,
    locale,
    dict,
    navigate,
    showToast,
  });
  const workspaceDomain = useWorkspaceDomain({
    state,
    setState,
    locale,
    dict,
    navigate,
    showToast,
    setActiveDocumentId,
    setActiveFlowRunner,
  });

  // Persist state locally with cross-tab overwrite guard
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Opening a page is not an edit. Do not rewrite legacy or damaged snapshots.
    if (persistedState.current === state) return;
    const res = reconcileCrossTabWrite({
      nextState: state,
      lastKnownSerialized: lastKnownSerializedRef.current,
      storage: snapshot.raw !== null && !snapshot.saved ? undefined : browserStorage(),
    });
    unsaved.current = res.status !== 'saved';
    if (res.status === 'saved') {
      persistedState.current = state;
      lastKnownSerializedRef.current = res.serialized;
      pendingExternalSyncRef.current = null;
      setHasSyncConflict(false);
      setStorageWarning(null);
    } else if (res.status === 'conflict') {
      pendingExternalSyncRef.current = {
        state: res.externalState,
        serialized: res.externalSerialized,
      };
      setHasSyncConflict(true);
    } else {
      setStorageWarning(
        CONVERGENCE_TRANSLATIONS[locale].transfer[res.quota ? 'storageQuotaError' : 'storageBlocked']
      );
    }
  }, [state]);

  // Live cross-tab synchronization via window storage events
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      const parsed = parseExternalStorageEvent({
        key: e.key,
        newValue: e.newValue,
        lastKnownSerialized: lastKnownSerializedRef.current,
      });
      if (!parsed.ok) return;
      if (unsaved.current) {
        pendingExternalSyncRef.current = parsed;
        setHasSyncConflict(true);
        return;
      }
      persistedState.current = parsed.state;
      lastKnownSerializedRef.current = parsed.serialized;
      pendingExternalSyncRef.current = null;
      setHasSyncConflict(false);
      setState(parsed.state);
      setToast({
        id: `toast_sync_${Date.now()}`,
        message: (TRANSLATIONS[parsed.state.preferences.locale] ?? dict).toasts.syncedFromOtherTab,
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const acceptExternalSync = useCallback(() => {
    const pending = pendingExternalSyncRef.current;
    if (!pending) {
      setHasSyncConflict(false);
      return;
    }
    persistedState.current = pending.state;
    unsaved.current = false;
    setStorageWarning(null);
    lastKnownSerializedRef.current = pending.serialized;
    pendingExternalSyncRef.current = null;
    setHasSyncConflict(false);
    setState(pending.state);
    setToast({
      id: `toast_sync_${Date.now()}`,
      message: (TRANSLATIONS[pending.state.preferences.locale] ?? dict).toasts.syncedFromOtherTab,
    });
  }, []);

  const keepLocalSync = useCallback(() => {
    if (typeof window === 'undefined') return;
    const res = reconcileCrossTabWrite({
      nextState: state,
      lastKnownSerialized: lastKnownSerializedRef.current,
      storage: browserStorage(),
      force: true,
    });
    if (res.status === 'saved') {
      persistedState.current = state;
      unsaved.current = false;
      lastKnownSerializedRef.current = res.serialized;
      pendingExternalSyncRef.current = null;
      setHasSyncConflict(false);
      setStorageWarning(null);
    } else if (res.status === 'error') {
      setStorageWarning(CONVERGENCE_TRANSLATIONS[locale].transfer[res.quota ? 'storageQuotaError' : 'storageBlocked']);
    }
  }, [state]);

  // Apply theme, reduced motion, atmosphere & html lang
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.lang = locale;

    root.classList.toggle('reduce-motion', state.preferences.reducedMotion);
    root.dataset.atmosphere = portalDomain.portalPrefs.atmosphere ?? 'nordic';

  }, [
    state.preferences.theme,
    state.preferences.reducedMotion,
    locale,
    portalDomain.portalPrefs.atmosphere,
  ]);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Apply workspace deep links on first load, navigation and browser history.
  useEffect(() => {
    const id = route.workspaceId;
    if (!id) return;
    setState(prev => prev.workspaces.some(w => w.id === id && !w.archived)
      ? withContext(prev, 'ws:' + id) : prev);
  }, [route.workspaceId]);

  // Browser history sync
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseHubRoute(window.location.pathname);
      setRoute(parsed);
      setInspectedAppId(parsed.appId ?? null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global Ctrl+K / Cmd+K, "/" and Escape shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!commandOpen && (e.key === '/' || e.key.toLowerCase() === 'k') && document.querySelector('[aria-modal="true"]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isTypingField =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          Boolean(target?.isContentEditable);
        if (!isTypingField) {
          e.preventDefault();
          const heroInput = document.getElementById('portal-hero-omnibox') as HTMLInputElement | null;
          if (heroInput && heroInput.offsetParent !== null) {
            heroInput.focus();
            heroInput.select();
          } else {
            setCommandOpen(true);
          }
        }
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setInspectedAppId(null);
        setUtilitiesDrawerTab(null);
        setCustomizeDrawerOpen(false);
        setStartPageModalOpen(false);
        setShortcutsModalOpen(false);
        setPendingTransfer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen]);

  useEffect(() => {
    if (!toast) return;
    const handle = window.setTimeout(() => {
      setToast((curr) => (curr?.id === toast.id ? null : curr));
    }, 5000);
    return () => window.clearTimeout(handle);
  }, [toast]);

  useMemo(() => BUILT_IN_FLOWS, []);

  useEffect(() => {
    if (inspectedAppId && !getAppById(inspectedAppId)) {
      setInspectedAppId(null);
    }
  }, [inspectedAppId]);

  const value: HubContextValue = {
    state,
    route,
    locale,
    dict,
    isOnline,
    storageWarning,
    hasSyncConflict,
    acceptExternalSync,
    keepLocalSync,
    commandOpen,
    setCommandOpen,
    utilitiesDrawerTab,
    openUtilitiesDrawer,
    closeUtilitiesDrawer,
    customizeDrawerOpen,
    setCustomizeDrawerOpen,
    startPageModalOpen,
    setStartPageModalOpen,
    shortcutsModalOpen,
    setShortcutsModalOpen,
    pendingTransfer,
    setPendingTransfer,
    initialOmniboxQuery,
    setInitialOmniboxQuery,
    siteModal,
    openSiteModal,
    closeSiteModal,
    inspectedAppId,
    setInspectedAppId,
    activeDocumentId,
    setActiveDocumentId,
    activeFlowRunner,
    toast,
    dismissToast,
    showToast,
    navigate,
    launchApp,
    launchExternalUrl,
    ...portalDomain,
    profile, layout, previewProfile,
    portalPrefs: {
      ...portalDomain.portalPrefs,
      atmosphere:profile.theme || profile.backdrop ? 'nordic':portalDomain.portalPrefs.atmosphere,
      searchProvider: provider(profile) ?? portalDomain.portalPrefs.searchProvider,
      launcherView: profile.launcher === 'icons' ? 'grid' : profile.launcher && profile.launcher!=='inherit' ? profile.launcher as 'grid'|'tiles'|'list' : portalDomain.portalPrefs.launcherView,
    },
    ...productivityDomain,
    ...focusTimerDomain,
    ...workspaceDomain,
  };

  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
}

export function useHub(): HubContextValue {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error('useHub must be used within HubProvider');
  return ctx;
}
