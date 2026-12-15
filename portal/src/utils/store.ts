import { workspaceScope } from './continuity';
import type {
  ActivityEvent,
  CustomShortcut,
  FlowDefinition,
  FocusSessionState,
  HubPreferences,
  HubState,
  InboxItem,
  InboxItemKind,
  LocalDocument,
  ParsedRoute,
  PlannerTask,
  PortalDensityPreset,
  PortalModuleId,
  PortalPreferences,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  Workspace,
  WorkspaceLink,
  WorkspacePurpose,
} from '../types/hub';

export const HUB_STORAGE_KEY = 'thiepn_hub_v1_state';
export const CURRENT_SCHEMA_VERSION = 1;

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_PORTAL_MODULE_ORDER: PortalModuleId[] = [
  'websites',
  'apps',
  'weather',
  'tasks',
  'calendar',
  'workspaces',
  'feeds',
  'utilities',
];

export function getDensityPresetPatch(
  preset: PortalDensityPreset
): Pick<PortalPreferences, 'densityPreset' | 'launcherView' | 'newsCompact' | 'enabledModules'> {
  if (preset === 'focus') {
    return {
      densityPreset: 'focus',
      launcherView: 'grid',
      newsCompact: true,
      enabledModules: {
        websites: true,
        apps: true,
        weather: true,
        tasks: true,
        calendar: true,
        workspaces: false,
        feeds: false,
        utilities: false,
      },
    };
  }
  if (preset === 'command') {
    return {
      densityPreset: 'command',
      launcherView: 'grid',
      newsCompact: true,
      enabledModules: {
        websites: true,
        apps: true,
        weather: true,
        tasks: true,
        calendar: true,
        workspaces: true,
        feeds: true,
        utilities: true,
      },
    };
  }
  return {
    densityPreset: 'balanced',
    launcherView: 'tiles',
    newsCompact: true,
    enabledModules: {
      websites: true,
      apps: true,
      weather: true,
      tasks: true,
      calendar: true,
      workspaces: true,
      feeds: true,
      utilities: true,
    },
  };
}

export function createDefaultPortalPreferences(): PortalPreferences {
  return {
    searchProvider: 'google',
    openLinksInNewTab: true,
    temperatureUnit: 'c',
    weatherLocation: {
      name: 'Berlin',
      country: 'Germany',
      latitude: 52.52,
      longitude: 13.405,
    },
    enabledModules: {
      websites: true,
      apps: true,
      feeds: true,
      utilities: true,
      weather: true,
      tasks: true,
      workspaces: true,
      calendar: true,
    },
    moduleOrder: [...DEFAULT_PORTAL_MODULE_ORDER],
    worldClocks: [
      { id: 'clk-berlin', label: 'Berlin', timeZone: 'Europe/Berlin' },
      { id: 'clk-seoul', label: 'Seoul', timeZone: 'Asia/Seoul' },
      { id: 'clk-ny', label: 'New York', timeZone: 'America/New_York' },
    ],
    customFeeds: [],
    activeNewsTab: 'brief',
    starterPreset: 'general',
    starterBannerDismissed: false,
    customBoards: [],
    atmosphere: 'nordic',
    scratchpad: '',
    readLater: [],
    densityPreset: 'balanced',
    launcherView: 'tiles',
    launcherTab: 'favorites',
    newsCompact: true,
    autoFocusOmnibox: false,
    omniboxEnterBehavior: 'smart',
    activeContextId: null,
    omniboxHintsDismissed: true,
    briefTopics: ['top', 'tech'],
    briefIncludeCustomRss: true,
    mutedNewsKeywords: [],
    showContinueStrip: true,
  };
}

export function reorderItemsById<T extends { id: string }>(
  items: T[],
  sourceId: string,
  targetId: string
): T[] {
  if (sourceId === targetId) return items;
  const from = items.findIndex((item) => item.id === sourceId);
  const to = items.findIndex((item) => item.id === targetId);
  if (from === -1 || to === -1) return items;
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

export function reorderStringIds(ids: string[], sourceId: string, targetId: string): string[] {
  if (sourceId === targetId) return ids;
  const from = ids.indexOf(sourceId);
  const to = ids.indexOf(targetId);
  if (from === -1 || to === -1) return ids;
  const copy = [...ids];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

// Preferences also contain user records. Only reset explicit UI fields.
export function resetHubUI(current: HubPreferences, portalOnly = false): HubPreferences {
  const defaults = createDefaultPreferences();
  const base = defaults.portal!;
  const portal = { ...(current.portal ?? base) };
  for (const key of [
    'enabledModules', 'moduleOrder', 'activeNewsTab', 'atmosphere', 'densityPreset',
    'launcherView', 'launcherTab', 'newsCompact', 'autoFocusOmnibox',
    'omniboxEnterBehavior', 'omniboxHintsDismissed', 'showContinueStrip', 'suggestApps',
    'searchProvider', 'openLinksInNewTab', 'temperatureUnit',
  ] as const) {
    if (key in base) Object.assign(portal, { [key]: base[key] });
    else delete portal[key];
  }
  if (portalOnly) return { ...current, portal };
  return {
    ...current, portal, theme: defaults.theme, homeVisibility: defaults.homeVisibility,
    defaultStartSurface: defaults.defaultStartSurface,
  };
}

export function createDefaultPreferences(): HubPreferences {
  return {
    locale: 'en',
    theme: 'light',
    defaultStartSurface: 'gateway',
    reducedMotion: false,
    recordHistory: true,
    notificationsEnabled: true,
    hiddenAppIdsInPersonal: [],
    homeVisibility: {
      showPriorities: true,
      showContinue: true,
      showQuickLaunch: true,
      showQuickCapture: true,
      showWorkspaces: true,
    },
    displayName: '',
    portal: createDefaultPortalPreferences(),
  };
}

/**
 * Honest zero-fabrication default state.
 * New visitors start clean with no invented personal tasks, fake activity logs, or dummy documents.
 */
export function createInitialHubState(): HubState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: createDefaultPreferences(),
    favoriteAppIds: [],
    pinnedAppIds: [],
    customShortcuts: [],
    externalSites: [],
    atlasLinks: [],
    atlasPositions: {},
    workspaces: [],
    activeWorkspaceId: null,
    activityHistory: [],
    recentSearches: [],
    plannerTasks: [],
    inboxItems: [],
    localDocuments: [],
    customFlows: [],
    focusSession: {
      customGoal: '',
      pinnedAppIds: ['notes', 'manuscript'],
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      isRunning: false,
      phase: 'focus',
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      cyclesBeforeLongBreak: 4,
      completedFocusCycles: 0,
      autoAdvance: false,
      soundEnabled: true,
    },
    habits: [],
    timeBlocks: [],
    focusLogs: [],
    documentTemplates: [],
  };
}

export function parseHubRoute(pathname: string): ParsedRoute {
  pathname = pathname.replace(/^\/portal\//, '/');
  const clean = pathname.replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);

  if (clean === '/' || clean === '/gateway' || clean === '/atlas') {
    return { section: 'gateway', personalMode: 'today', organizeTab: 'planner', systemTab: 'account', path: '/' };
  }
  if (parts[0] === 'boards' || parts[0] === 'sites' || parts[0] === 'bookmarks') {
    return { section: 'boards', personalMode: 'today', organizeTab: 'planner', systemTab: 'account', path: '/boards' };
  }
  if (parts[0] === 'apps' || parts[0] === 'directory' || parts[0] === 'suite') {
    return {
      section: 'directory',
      personalMode: 'today',
      organizeTab: 'planner',
      systemTab: 'account',
      appId: parts[1] === 'thiepn-library' ? 'library' : parts[1] === 'the-bible-challenge' ? 'tbc' : parts[1],
      path: clean,
    };
  }
  if (parts[0] === 'today' || parts[0] === 'workbench' || parts[0] === 'habits' || parts[0] === 'schedule') {
    return { section: 'workspace', personalMode: 'today', organizeTab: 'planner', systemTab: 'account', path: '/today' };
  }
  if (parts[0] === 'focus') {
    return { section: 'workspace', personalMode: 'focus', organizeTab: 'planner', systemTab: 'account', path: '/focus' };
  }
  if (parts[0] === 'review' || parts[0] === 'weekly') {
    return { section: 'workspace', personalMode: 'review', organizeTab: 'planner', systemTab: 'account', path: '/review' };
  }
  if (parts[0] === 'workspaces' || parts[0] === 'workspace') {
    return {
      section: 'workspace',
      personalMode: 'workspace',
      organizeTab: 'planner',
      systemTab: 'account',
      workspaceId: parts[1] ?? (typeof window !== 'undefined' ? new URLSearchParams(location.search).get('desk') ?? undefined : undefined),
      path: clean,
    };
  }
  if (parts[0] === 'planner') {
    return { section: 'organize', personalMode: 'today', organizeTab: 'planner', systemTab: 'account', path: '/planner' };
  }
  if (parts[0] === 'inbox' || parts[0] === 'capture') {
    return { section: 'organize', personalMode: 'today', organizeTab: 'inbox', systemTab: 'account', path: '/inbox' };
  }
  if (parts[0] === 'documents' || parts[0] === 'docs') {
    return { section: 'organize', personalMode: 'today', organizeTab: 'documents', systemTab: 'account', path: '/documents' };
  }
  if (parts[0] === 'flows') {
    return { section: 'organize', personalMode: 'today', organizeTab: 'flows', systemTab: 'account', path: '/flows' };
  }
  if (parts[0] === 'account') {
    return { section: 'system', personalMode: 'today', organizeTab: 'planner', systemTab: 'account', path: '/account' };
  }
  if (parts[0] === 'connections') {
    return { section: 'system', personalMode: 'today', organizeTab: 'planner', systemTab: 'connections', path: '/connections' };
  }
  if (parts[0] === 'settings') {
    return { section: 'system', personalMode: 'today', organizeTab: 'planner', systemTab: 'settings', path: '/settings' };
  }
  if (parts[0] === 'about') {
    return { section: 'system', personalMode: 'today', organizeTab: 'planner', systemTab: 'about', path: '/about' };
  }
  return { section: 'gateway', personalMode: 'today', organizeTab: 'planner', systemTab: 'account', path: '/' };
}

export function unifyLegacyShortcutsIntoSites(state: HubState): HubState {
  const shortcuts = state.customShortcuts ?? [];
  if (shortcuts.length === 0) return state;

  const existingKeys = new Set(
    (state.externalSites ?? []).map((s) => s.url.trim().toLowerCase().replace(/\/+$/, ''))
  );
  const migrated: HubState['externalSites'] = [];

  for (const sc of shortcuts) {
    const trimmedUrl = sc.url.trim();
    if (!/^https?:\/\//i.test(trimmedUrl)) continue;
    const key = trimmedUrl.toLowerCase().replace(/\/+$/, '');
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    migrated.push({
      id: `site_from_${sc.id}`,
      name: sc.label.trim() || trimmedUrl,
      url: trimmedUrl,
      kind: 'portal',
      category: 'personal',
      description: sc.note,
      workspaceId: sc.workspaceId,
      tags: ['shortcut'],
      pinned: true,
      favorite: true,
      openInNewTab: true,
      createdAt: sc.createdAt || new Date().toISOString(),
    });
  }

  if (migrated.length === 0) return state;
  return {
    ...state,
    externalSites: [...(state.externalSites ?? []), ...migrated],
  };
}

export function loadHubStateFromStorage(storage?: Pick<Storage, 'getItem'>): HubState {
  const base = createInitialHubState();
  if (!storage) return base;
  try {
    const raw = storage.getItem(HUB_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<HubState>;
    return unifyLegacyShortcutsIntoSites(mergeImportedState(base, parsed));
  } catch {
    return base;
  }
}

export function saveHubStateToStorage(state: HubState, storage?: Pick<Storage, 'setItem'>): boolean {
  if (!storage) return false;
  try {
    storage.setItem(HUB_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function mergeImportedState(base: HubState, incoming: Partial<HubState>): HubState {
  if (!incoming || typeof incoming !== 'object') return base;
  const merged: HubState = {
    ...base,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: {
      ...base.preferences,
      ...(incoming.preferences ?? {}),
      homeVisibility: {
        ...base.preferences.homeVisibility,
        ...(incoming.preferences?.homeVisibility ?? {}),
      },
      portal: {
        ...createDefaultPortalPreferences(),
        ...(base.preferences.portal ?? {}),
        ...(incoming.preferences?.portal ?? {}),
        enabledModules: {
          ...createDefaultPortalPreferences().enabledModules,
          ...(incoming.preferences?.portal?.enabledModules ?? {}),
        },
        moduleOrder:
          Array.isArray(incoming.preferences?.portal?.moduleOrder) &&
          incoming.preferences.portal.moduleOrder.length > 0
            ? incoming.preferences.portal.moduleOrder
            : createDefaultPortalPreferences().moduleOrder,
      },
    },
    favoriteAppIds: Array.isArray(incoming.favoriteAppIds) ? incoming.favoriteAppIds : base.favoriteAppIds,
    pinnedAppIds: Array.isArray(incoming.pinnedAppIds) ? incoming.pinnedAppIds : base.pinnedAppIds,
    customShortcuts: Array.isArray(incoming.customShortcuts) ? incoming.customShortcuts : base.customShortcuts,
    externalSites: Array.isArray(incoming.externalSites) ? incoming.externalSites : base.externalSites,
    atlasLinks: Array.isArray(incoming.atlasLinks) ? incoming.atlasLinks : base.atlasLinks,
    atlasPositions:
      incoming.atlasPositions && typeof incoming.atlasPositions === 'object' && !Array.isArray(incoming.atlasPositions)
        ? incoming.atlasPositions
        : base.atlasPositions,
    workspaces: Array.isArray(incoming.workspaces) ? incoming.workspaces : base.workspaces,
    activeWorkspaceId:
      typeof incoming.activeWorkspaceId === 'string' || incoming.activeWorkspaceId === null
        ? incoming.activeWorkspaceId
        : base.activeWorkspaceId,
    activityHistory: Array.isArray(incoming.activityHistory) ? incoming.activityHistory : base.activityHistory,
    recentSearches: Array.isArray(incoming.recentSearches) ? incoming.recentSearches : base.recentSearches,
    plannerTasks: Array.isArray(incoming.plannerTasks) ? incoming.plannerTasks : base.plannerTasks,
    inboxItems: Array.isArray(incoming.inboxItems) ? incoming.inboxItems : base.inboxItems,
    localDocuments: Array.isArray(incoming.localDocuments) ? incoming.localDocuments : base.localDocuments,
    customFlows: Array.isArray(incoming.customFlows) ? incoming.customFlows : base.customFlows,
    focusSession: {
      ...base.focusSession,
      ...(incoming.focusSession ?? {}),
      isRunning: false,
    },
    habits: Array.isArray(incoming.habits) ? incoming.habits : base.habits ?? [],
    timeBlocks: Array.isArray(incoming.timeBlocks) ? incoming.timeBlocks : base.timeBlocks ?? [],
    focusLogs: Array.isArray(incoming.focusLogs) ? incoming.focusLogs : base.focusLogs ?? [],
    documentTemplates: Array.isArray(incoming.documentTemplates)
      ? incoming.documentTemplates
      : base.documentTemplates ?? [],
  };
  return unifyLegacyShortcutsIntoSites(merged);
}

// --- Pure Domain Mutations ---

export function toggleInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length || fromIndex === toIndex) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function recordActivity(state: HubState, event: Omit<ActivityEvent, 'id' | 'timestamp'>): HubState {
  if (!state.preferences.recordHistory) return state;
  const entry: ActivityEvent = {
    ...event,
    workspaceId: event.workspaceId ?? workspaceScope(state) ?? undefined,
    id: createId('act'),
    timestamp: new Date().toISOString(),
  };
  if (entry.kind==='app_launch') {
    const last=state.activityHistory.find(item=>item.workspaceId===entry.workspaceId && item.kind===entry.kind && item.title===entry.title && item.appId===entry.appId);
    entry.visits=Math.min(999999,(last?.visits??(last?1:0))+1);
  }
  const deduped = state.activityHistory.filter(
    (item) => !(item.workspaceId === entry.workspaceId && item.kind === entry.kind && item.title === entry.title && item.appId === entry.appId)
  );
  return {
    ...state,
    activityHistory: [entry, ...deduped].slice(0, 40),
  };
}

export function createWorkspaceRecord(
  name: string,
  purpose: WorkspacePurpose,
  description: string,
  appIds: string[] = []
): Workspace {
  const now = new Date().toISOString();
  return {
    id: createId('ws'),
    name: name.trim(),
    purpose,
    description: description.trim(),
    appIds,
    links: [],
    flowIds: [],
    archived: false,
    createdAt: now,
    updatedAt: now,
  };
}

function sanitizeHttpOrRelativeUrl(raw: string, allowRelativePath = false): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (allowRelativePath && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function addWorkspaceLink(workspace: Workspace, label: string, url: string, note?: string): Workspace {
  const normalizedUrl = sanitizeHttpOrRelativeUrl(url, false);
  if (!normalizedUrl || !label.trim()) return workspace;
  const link: WorkspaceLink = {
    id: createId('lnk'),
    label: label.trim(),
    url: normalizedUrl,
    note: note?.trim(),
  };
  return {
    ...workspace,
    links: [...workspace.links, link],
    updatedAt: new Date().toISOString(),
  };
}

export function createShortcutRecord(
  label: string,
  url: string,
  workspaceId?: string,
  appId?: string
): CustomShortcut {
  const normalizedUrl = sanitizeHttpOrRelativeUrl(url, true) ?? '/';
  return {
    id: createId('sc'),
    label: label.trim(),
    url: normalizedUrl,
    workspaceId,
    appId,
    createdAt: new Date().toISOString(),
  };
}

export function createPlannerTaskRecord(params: {
  title: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  tags?: string[];
  subtasks?: TaskSubtask[];
  dueDate?: string;
  dueTime?: string;
  recurrence?: import('../types/hub').TaskRecurrence;
  reminder?: boolean;
  workspaceId?: string;
  appId?: string;
  notes?: string;
}): PlannerTask {
  const cleanTags = Array.from(
    new Set(
      (params.tags ?? [])
        .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
        .filter(Boolean)
    )
  ).slice(0, 8);
  const status: TaskStatus = params.status ?? 'todo';
  return {
    id: createId('tsk'),
    title: params.title.trim(),
    notes: params.notes?.trim(),
    priority: params.priority ?? 'medium',
    status,
    tags: cleanTags.length > 0 ? cleanTags : undefined,
    subtasks: params.subtasks && params.subtasks.length > 0 ? params.subtasks : undefined,
    dueDate: params.dueDate || undefined,
    dueTime: params.dueTime || undefined,
    recurrence: params.recurrence && params.recurrence !== 'none' ? params.recurrence : undefined,
    reminder: Boolean(params.reminder),
    completed: status === 'done',
    completedAt: status === 'done' ? new Date().toISOString() : undefined,
    workspaceId: params.workspaceId || undefined,
    appId: params.appId || undefined,
    createdAt: new Date().toISOString(),
  };
}

export function toggleTaskCompletionWithRecurrence(
  tasks: PlannerTask[],
  taskId: string,
  nextRecurrenceDueDate?: string
): { tasks: PlannerTask[]; spawnedTask?: PlannerTask } {
  const target = tasks.find((t) => t.id === taskId);
  if (!target) return { tasks };

  const markingComplete = !target.completed;
  const nowIso = new Date().toISOString();

  if (markingComplete && target.recurrence && target.recurrence !== 'none' && nextRecurrenceDueDate) {
    // Guard 1: This task instance already spawned its successor previously.
    const existingSpawned = target.recurrenceSpawnedTaskId
      ? tasks.find((t) => t.id === target.recurrenceSpawnedTaskId)
      : undefined;

    // Guard 2: An open successor with identical recurrence signature already exists.
    const equivalentOpenTask = tasks.find(
      (t) =>
        t.id !== taskId &&
        !t.completed &&
        t.title === target.title &&
        t.dueDate === nextRecurrenceDueDate &&
        t.recurrence === target.recurrence &&
        t.workspaceId === target.workspaceId
    );

    if (existingSpawned || equivalentOpenTask) {
      const linkedId = existingSpawned?.id ?? equivalentOpenTask?.id;
      const updated = tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: true,
              status: 'done' as const,
              completedAt: nowIso,
              recurrenceSpawnedTaskId: linkedId,
            }
          : t
      );
      return { tasks: updated };
    }

    const spawnedTask = createPlannerTaskRecord({
      title: target.title,
      notes: target.notes,
      priority: target.priority,
      tags: target.tags,
      subtasks: target.subtasks?.map((s) => ({ ...s, id: createId('sub'), completed: false })),
      dueDate: nextRecurrenceDueDate,
      dueTime: target.dueTime,
      recurrence: target.recurrence,
      reminder: target.reminder,
      workspaceId: target.workspaceId,
      appId: target.appId,
    });

    const updated = tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            completed: true,
            status: 'done' as const,
            completedAt: nowIso,
            recurrenceSpawnedTaskId: spawnedTask.id,
          }
        : t
    );

    return { tasks: [spawnedTask, ...updated], spawnedTask };
  }

  const updated = tasks.map((t) =>
    t.id === taskId
      ? {
          ...t,
          completed: markingComplete,
          status: markingComplete ? ('done' as const) : ('todo' as const),
          completedAt: markingComplete ? nowIso : undefined,
        }
      : t
  );

  return { tasks: updated };
}

// --- Timestamp-Based Focus Mode Timekeeping ---

export function computeRemainingFocusSeconds(
  session: FocusSessionState,
  nowMs: number = Date.now()
): number {
  if (session.isRunning && typeof session.endsAt === 'number' && Number.isFinite(session.endsAt)) {
    return Math.max(0, Math.ceil((session.endsAt - nowMs) / 1000));
  }
  return Math.max(0, Math.floor(session.remainingSeconds));
}

export function startFocusTimer(
  session: FocusSessionState,
  nowMs: number = Date.now()
): FocusSessionState {
  const baseSeconds =
    session.remainingSeconds > 0 ? Math.floor(session.remainingSeconds) : session.durationMinutes * 60;
  return {
    ...session,
    remainingSeconds: baseSeconds,
    isRunning: true,
    endsAt: nowMs + baseSeconds * 1000,
  };
}

export function pauseFocusTimer(
  session: FocusSessionState,
  nowMs: number = Date.now()
): FocusSessionState {
  const remaining = computeRemainingFocusSeconds(session, nowMs);
  return {
    ...session,
    remainingSeconds: remaining,
    isRunning: false,
    endsAt: undefined,
  };
}

export function resetFocusTimer(
  session: FocusSessionState,
  durationMinutes?: number
): FocusSessionState {
  const mins = durationMinutes ?? session.durationMinutes;
  return {
    ...session,
    durationMinutes: mins,
    remainingSeconds: mins * 60,
    isRunning: false,
    endsAt: undefined,
  };
}

export function syncFocusTimerTick(
  session: FocusSessionState,
  nowMs: number = Date.now()
): { session: FocusSessionState; completed: boolean } {
  if (!session.isRunning) {
    return { session, completed: false };
  }
  const effectiveEndsAt =
    typeof session.endsAt === 'number' && Number.isFinite(session.endsAt)
      ? session.endsAt
      : nowMs + Math.max(0, session.remainingSeconds) * 1000;
  const remaining = Math.max(0, Math.ceil((effectiveEndsAt - nowMs) / 1000));
  if (remaining <= 0) {
    return {
      session: {
        ...session,
        remainingSeconds: 0,
        isRunning: false,
        endsAt: undefined,
      },
      completed: true,
    };
  }
  return {
    session: {
      ...session,
      remainingSeconds: remaining,
      endsAt: effectiveEndsAt,
    },
    completed: false,
  };
}

export function createInboxItemRecord(params: {
  kind: InboxItemKind;
  title: string;
  body?: string;
  url?: string;
  workspaceId?: string;
  appId?: string;
}): InboxItem {
  const now = new Date().toISOString();
  const rawTitle = params.title.trim();
  const detectedUrl =
    !params.url && /^https?:\/\/\S+$/i.test(rawTitle) ? rawTitle : params.url;
  const normalizedUrl =
    detectedUrl && detectedUrl.trim()
      ? /^https?:\/\//i.test(detectedUrl.trim())
        ? detectedUrl.trim()
        : `https://${detectedUrl.trim()}`
      : undefined;
  let cleanTitle = rawTitle;
  if (normalizedUrl && rawTitle === detectedUrl) {
    try {
      cleanTitle = new URL(normalizedUrl).hostname.replace(/^www\./, '');
    } catch {
      cleanTitle = rawTitle;
    }
  }
  return {
    id: createId('inb'),
    kind: normalizedUrl && params.kind === 'note' ? 'link' : params.kind,
    title: cleanTitle,
    body: params.body?.trim(),
    url: normalizedUrl,
    workspaceId: params.workspaceId || undefined,
    appId: params.appId || undefined,
    createdAt: now,
    updatedAt: now,
  };
}

export function promoteInboxItemToTask(state: HubState, inboxId: string): HubState {
  const item = state.inboxItems.find((i) => i.id === inboxId);
  if (!item) return state;
  const task = createPlannerTaskRecord({
    title: item.title,
    notes: item.body || item.url,
    priority: item.kind === 'reminder' ? 'high' : 'medium',
    reminder: item.kind === 'reminder',
    workspaceId: item.workspaceId,
    appId: item.appId,
  });
  return {
    ...state,
    plannerTasks: [task, ...state.plannerTasks],
    inboxItems: state.inboxItems.filter((i) => i.id !== inboxId),
  };
}

export function promoteInboxItemToWorkspaceLink(
  state: HubState,
  inboxId: string,
  workspaceId: string
): HubState {
  const item = state.inboxItems.find((i) => i.id === inboxId);
  if (!item || !item.url) return state;
  const exists = state.workspaces.some((w) => w.id === workspaceId);
  if (!exists) return state;
  return {
    ...state,
    workspaces: state.workspaces.map((ws) =>
      ws.id === workspaceId ? addWorkspaceLink(ws, item.title, item.url!, item.body) : ws
    ),
    inboxItems: state.inboxItems.filter((i) => i.id !== inboxId),
  };
}

export function promoteInboxItemToShortcut(state: HubState, inboxId: string): HubState {
  const item = state.inboxItems.find((i) => i.id === inboxId);
  if (!item || !item.url) return state;
  const shortcut = createShortcutRecord(item.title, item.url, item.workspaceId, item.appId);
  return {
    ...state,
    customShortcuts: [shortcut, ...state.customShortcuts],
    inboxItems: state.inboxItems.filter((i) => i.id !== inboxId),
  };
}

export function createLocalDocumentRecord(params: {
  title: string;
  content: string;
  tags?: string[];
  workspaceId?: string;
  associatedAppId?: string;
}): LocalDocument {
  const now = new Date().toISOString();
  const cleanTitle = params.title.trim();
  const summary = params.content.trim().split('\n')[0]?.slice(0, 120) || '';
  return {
    id: createId('doc'),
    title: cleanTitle,
    content: params.content,
    summary,
    tags: params.tags ?? [],
    workspaceId: params.workspaceId || undefined,
    associatedAppId: params.associatedAppId || undefined,
    ownerScope: 'local-guest',
    createdAt: now,
    updatedAt: now,
    revisions: [
      {
        id: createId('rev'),
        timestamp: now,
        title: cleanTitle,
        content: params.content,
        summary: 'Initial version',
      },
    ],
  };
}

export function updateDocumentWithRevision(
  doc: LocalDocument,
  nextTitle: string,
  nextContent: string,
  revisionNote = 'Saved update',
  metaPatch?: { workspaceId?: string; associatedAppId?: string; tags?: string[] }
): LocalDocument {
  const now = new Date().toISOString();
  const cleanTitle = nextTitle.trim() || doc.title;
  const summary = nextContent.trim().split('\n')[0]?.slice(0, 120) || '';
  return {
    ...doc,
    title: cleanTitle,
    content: nextContent,
    summary,
    workspaceId: metaPatch && 'workspaceId' in metaPatch ? metaPatch.workspaceId : doc.workspaceId,
    associatedAppId:
      metaPatch && 'associatedAppId' in metaPatch ? metaPatch.associatedAppId : doc.associatedAppId,
    tags: metaPatch?.tags ?? doc.tags,
    updatedAt: now,
    revisions: [
      {
        id: createId('rev'),
        timestamp: now,
        title: cleanTitle,
        content: nextContent,
        summary: revisionNote,
      },
      ...doc.revisions,
    ].slice(0, 25),
  };
}

export function restoreDocumentRevision(doc: LocalDocument, revisionId: string): LocalDocument {
  const target = doc.revisions.find((r) => r.id === revisionId);
  if (!target) return doc;
  return updateDocumentWithRevision(
    doc,
    target.title,
    target.content,
    `Restored revision from ${target.timestamp.slice(0, 16).replace('T', ' ')}`
  );
}

export function createCustomFlowRecord(params: {
  name: string;
  description: string;
  appIds: string[];
  appLookup: Record<string, { name: string; url: string }>;
  workspaceId?: string;
  customSteps?: Array<{ kind: 'app' | 'deeplink' | 'route' | 'link'; label: string; appId?: string; url?: string; route?: string }>;
}): FlowDefinition {
  const steps =
    params.customSteps && params.customSteps.length > 0
      ? params.customSteps.map((s) => ({
          id: createId('stp'),
          kind: s.kind,
          label: s.label,
          appId: s.appId,
          url: s.url,
          route: s.route,
        }))
      : params.appIds
          .filter((id) => Boolean(params.appLookup[id]))
          .map((id) => ({
            id: createId('stp'),
            kind: 'app' as const,
            label: params.appLookup[id].name,
            appId: id,
            url: params.appLookup[id].url,
          }));

  return {
    id: createId('flow'),
    name: params.name.trim(),
    description: params.description.trim(),
    workspaceId: params.workspaceId || undefined,
    builtIn: false,
    steps,
  };
}

// A board filters the launcher only. A workspace also owns new captures.
export function withContext(state: HubState, context: string | null): HubState {
  const id = context?.startsWith('ws:') ? context.slice(3) : null;
  const workspace = id && state.workspaces.find(w => w.id === id && !w.archived);
  const portal = state.preferences.portal ?? createDefaultPortalPreferences();
  return {
    ...state,
    activeWorkspaceId: workspace ? workspace.id : null,
    preferences: {...state.preferences, portal: {...portal,
      activeContextId: id && !workspace ? null : context,
    }},
  };
}
