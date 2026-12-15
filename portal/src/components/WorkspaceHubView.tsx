import { Cue } from './Cue';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  FolderPlus,
  Globe,
  Pause,
  Pin,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useHub } from '../context/HubContext';
import {
  BUILT_IN_FLOWS,
  getAppById,
  getPublicApps,
  WORKSPACE_TEMPLATES,
} from '../data/registry';
import {
  formatDateLocalized,
  formatTimeLocalized,
  INBOX_KIND_LABELS,
  pickText,
  PRIORITY_LABELS,
  RECURRENCE_LABELS,
  WORKSPACE_PURPOSE_LABELS,
} from '../i18n/translations';
import type { InboxItemKind, PersonalMode, WorkspacePurpose } from '../types/hub';
import {
  computeContextualRecommendations,
  computeResurfaceItems,
  getTodayIsoDate,
  type ResurfaceItem,
} from '../utils/intelligence';
import { extractDomainLabel, getDeskExternalSites } from '../utils/sites';
import { handleTabListKeyDown } from '../utils/useModalFocus';
import { AppIcon } from './AppIcon';
import { HabitsAndSchedulePanel } from './workbench/HabitsAndSchedulePanel';
import { PomodoroPanel } from './workbench/PomodoroPanel';
import { WeeklyReviewView } from './workbench/WeeklyReviewView';

export function WorkspaceHubView({ embedded = false }: { embedded?: boolean }) {
  const {
    state,
    route,
    locale,
    dict,
    navigate,
    launchApp,
    launchExternalUrl,
    removeExternalSite,
    openSiteModal,
    recordSiteVisit,
    setInspectedAppId,
    togglePinned,
    removeShortcut,
    reorderShortcuts,
    createWorkspace,
    createWorkspaceFromTemplate,
    updateWorkspace,
    addLinkToWorkspace,
    removeLinkFromWorkspace,
    archiveWorkspace,
    restoreWorkspace,
    reorderWorkspaces,
    selectWorkspace,
    exportWorkspaceJson,
    importWorkspaceJson,
    addTask,
    toggleTaskComplete,
    startFocusForTask,
    startFocusForWorkspace,
    updateFocusSession,
    captureToInbox,
    setActiveDocumentId,
    createDocument,
    startFlowRunner,
    clearHistory,
  } = useHub();

  const mode: PersonalMode = route.personalMode;
  const publicApps = useMemo(() => getPublicApps(), []);
  const todayIso = getTodayIsoDate();

  // Today inline states
  const [todayWorkspaceScope, setTodayWorkspaceScope] = useState<string>('all');
  const [captureTarget, setCaptureTarget] = useState<'inbox' | 'planner'>('inbox');
  const [captureKind, setCaptureKind] = useState<InboxItemKind>('note');
  const [captureText, setCaptureText] = useState('');

  // Focus distraction capture & tool picker disclosure
  const [focusCapture, setFocusCapture] = useState('');
  const [showFocusToolPicker, setShowFocusToolPicker] = useState(false);

  // Workspace creation/editing/import
  const [showCreateWs, setShowCreateWs] = useState(false);
  const [showTemplatesPanel, setShowTemplatesPanel] = useState(false);
  const [showWsAppEditor, setShowWsAppEditor] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsPurpose, setWsPurpose] = useState<WorkspacePurpose>('university');
  const [wsDesc, setWsDesc] = useState('');
  const [wsApps, setWsApps] = useState<string[]>(['notes']);
  const [wsError, setWsError] = useState('');
  const [wsImportError, setWsImportError] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [wsTaskTitle, setWsTaskTitle] = useState('');
  const [wsTaskAppId, setWsTaskAppId] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [editingWsName, setEditingWsName] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const wsImportInputRef = useRef<HTMLInputElement | null>(null);

  const activeWorkspaces = state.workspaces.filter((w) => !w.archived);
  const archivedWorkspaces = state.workspaces.filter((w) => w.archived);
  const currentWorkspace =
    activeWorkspaces.find((w) => w.id === (route.workspaceId || state.activeWorkspaceId)) ??
    activeWorkspaces[0] ??
    null;

  const scopedWorkspace =
    todayWorkspaceScope === 'all'
      ? null
      : activeWorkspaces.find((w) => w.id === todayWorkspaceScope) ?? null;

  const pinnedApps = state.pinnedAppIds
    .map((id) => getAppById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const scopedQuickLaunchApps = useMemo(() => {
    if (!scopedWorkspace) return pinnedApps;
    const ids = Array.from(new Set([...scopedWorkspace.appIds, ...state.pinnedAppIds]));
    return ids
      .map((id) => getAppById(id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
  }, [scopedWorkspace, pinnedApps, state.pinnedAppIds]);

  const visibleShortcuts = useMemo(() => {
    if (!scopedWorkspace) return state.customShortcuts;
    return state.customShortcuts.filter(
      (sc) => !sc.workspaceId || sc.workspaceId === scopedWorkspace.id
    );
  }, [scopedWorkspace, state.customShortcuts]);

  const pinnedQuickSites = useMemo(() => {
    return (state.externalSites ?? [])
      .filter((s) => s.pinned)
      .slice(0, 6);
  }, [state.externalSites]);

  const openPriorities = useMemo(() => {
    return state.plannerTasks
      .filter((t) => !t.completed)
      .filter((t) => (!scopedWorkspace ? true : t.workspaceId === scopedWorkspace.id))
      .sort((a, b) => {
        const aOverdue = Boolean(a.dueDate && a.dueDate < todayIso);
        const bOverdue = Boolean(b.dueDate && b.dueDate < todayIso);
        if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
        const rank = { high: 0, medium: 1, normal: 2 };
        return rank[a.priority] - rank[b.priority];
      })
      .slice(0, 6);
  }, [state.plannerTasks, scopedWorkspace, todayIso]);

  const resurfaceItems = useMemo(() => {
    const items = computeResurfaceItems(state, todayIso);
    if (!scopedWorkspace) return items;
    return items.filter((item) => !item.workspaceId || item.workspaceId === scopedWorkspace.id);
  }, [state, todayIso, scopedWorkspace]);

  const recommendations = useMemo(() => computeContextualRecommendations(state), [state]);

  const openTasks = useMemo(
    () => state.plannerTasks.filter((t) => !t.completed),
    [state.plannerTasks]
  );

  const activeFocusTask = state.focusSession.activeTaskId
    ? state.plannerTasks.find((t) => t.id === state.focusSession.activeTaskId)
    : undefined;

  const focusWorkspaceDocs = useMemo(() => {
    if (!state.focusSession.activeWorkspaceId) return [];
    return state.localDocuments
      .filter((d) => d.workspaceId === state.focusSession.activeWorkspaceId)
      .slice(0, 3);
  }, [state.localDocuments, state.focusSession.activeWorkspaceId]);

  const workspaceTasks = useMemo(() => {
    if (!currentWorkspace) return [];
    return state.plannerTasks.filter((t) => t.workspaceId === currentWorkspace.id);
  }, [state.plannerTasks, currentWorkspace]);

  const workspaceDocs = useMemo(() => {
    if (!currentWorkspace) return [];
    return state.localDocuments.filter((d) => d.workspaceId === currentWorkspace.id);
  }, [state.localDocuments, currentWorkspace]);

  const workspaceMatchingFlows = useMemo(() => {
    if (!currentWorkspace) return [];
    const appSet = new Set(currentWorkspace.appIds);
    return [...state.customFlows, ...BUILT_IN_FLOWS]
      .filter(
        (flow) =>
          flow.workspaceId === currentWorkspace.id ||
          flow.steps.some((step) => step.appId && appSet.has(step.appId))
      )
      .slice(0, 3);
  }, [currentWorkspace, state.customFlows]);

  const handleQuickCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = captureText.trim();
    if (!cleaned) return;
    const targetWsId = scopedWorkspace?.id ?? state.activeWorkspaceId ?? undefined;
    if (captureTarget === 'planner') {
      addTask({
        title: cleaned,
        priority: 'medium',
        dueDate: todayIso,
        workspaceId: targetWsId,
      });
    } else {
      captureToInbox({
        kind: captureKind,
        title: cleaned,
        url: captureKind === 'link' ? cleaned : undefined,
        workspaceId: targetWsId,
      });
    }
    setCaptureText('');
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) {
      setWsError(dict.modes.workspaceNameRequired);
      return;
    }
    setWsError('');
    const id = createWorkspace(wsName, wsPurpose, wsDesc, wsApps);
    setWsName('');
    setWsDesc('');
    setWsApps(['notes']);
    setShowCreateWs(false);
    navigate(`/workspaces/${id}`);
  };

  const handleAddWorkspaceLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWorkspace || !newLinkLabel.trim() || !newLinkUrl.trim()) return;
    addLinkToWorkspace(currentWorkspace.id, newLinkLabel, newLinkUrl);
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleAddWorkspaceTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWorkspace || !wsTaskTitle.trim()) return;
    addTask({
      title: wsTaskTitle,
      priority: 'medium',
      workspaceId: currentWorkspace.id,
      appId: wsTaskAppId || currentWorkspace.appIds[0] || undefined,
    });
    setWsTaskTitle('');
  };

  const handleExportCurrentWorkspace = async () => {
    if (!currentWorkspace) return;
    const json = await exportWorkspaceJson(currentWorkspace.id).catch(()=>{
      setWsImportError(dict.common.offlineBanner);
      return null;
    });
    if (!json) return;
    const slug = currentWorkspace.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workspace';
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thiepn-workspace-${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportWorkspaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await importWorkspaceJson(String(reader.result || '')).catch(()=>null);
      if (!res) { setWsImportError(dict.common.offlineBanner); return; }
      if (res.ok && res.workspaceId) {
        setWsImportError('');
        navigate(`/workspaces/${res.workspaceId}`);
      } else {
        setWsImportError(res.error || 'Import failed.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResurfaceAction = (item: ResurfaceItem) => {
    if (item.kind === 'recent_doc' && item.documentId) {
      setActiveDocumentId(item.documentId);
      navigate('/documents');
      return;
    }
    if ((item.kind === 'overdue_task' || item.kind === 'due_today') && item.taskId) {
      startFocusForTask(item.taskId);
      return;
    }
    navigate(item.route);
  };

  const resurfaceKindLabel = (kind: ResurfaceItem['kind']): string => {
    switch (kind) {
      case 'paused_focus':
        return dict.modes.resurfacePausedFocus;
      case 'overdue_task':
        return dict.modes.resurfaceOverdue;
      case 'due_today':
        return dict.modes.resurfaceDueToday;
      case 'inbox_triage':
        return dict.modes.resurfaceInbox;
      case 'recent_doc':
        return dict.modes.resurfaceRecentDoc;
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activityKindLabel = (kind: string) => {
    switch (kind) {
      case 'app_launch':
        return dict.common.activityAppLaunch;
      case 'resource_open':
        return dict.common.activityResourceOpen;
      case 'workspace_visit':
        return dict.common.activityWorkspaceVisit;
      case 'shortcut_launch':
        return dict.common.activityShortcutLaunch;
      case 'flow_run':
        return dict.common.activityFlowRun;
      default:
        return kind;
    }
  };

  return (
    <div
      className={
        embedded
          ? 'px-5 sm:px-8 py-6 sm:py-8 max-w-[1040px] space-y-8'
          : 'max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8'
      }
    >
      {/* Mode Header (Weekly Review provides its own week-navigation header) */}
      {mode !== 'review' && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
              {mode === 'today'
                ? state.preferences.displayName
                  ? `${dict.modes.today} · ${state.preferences.displayName}`
                  : dict.modes.today
                : mode === 'focus'
                  ? dict.modes.focus
                  : dict.modes.workspace}
            </h1>
            <p className="text-sm text-[#526071] dark:text-[#94A3B8]">
              {mode === 'today'
                ? dict.modes.todaySubtitle
                : mode === 'focus'
                  ? dict.modes.focusSubtitle
                  : dict.modes.workspaceSubtitle}
            </p>
          </div>

          {!embedded && (
            <div
              className="inline-flex items-center p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] self-start"
              role="tablist"
              aria-label={dict.nav.workspace}
              onKeyDown={handleTabListKeyDown}
            >
              {(
                [
                  { id: 'today', label: dict.modes.today, path: '/today' },
                  { id: 'focus', label: dict.modes.focus, path: '/focus' },
                  { id: 'workspace', label: dict.modes.workspace, path: '/workspaces' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => navigate(tab.path)}
                    className={`px-4 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                        : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= WEEKLY REVIEW MODE ================= */}
      {mode === 'review' && <WeeklyReviewView />}

      {/* ================= TODAY MODE ================= */}
      {mode === 'today' && (
        <div className="space-y-6">
          {/* Workspace Context Scope Bar (only shown when active workspaces exist) */}
          {activeWorkspaces.length > 0 && (
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
              role="group"
              aria-label={dict.modes.activeWorkspacesTitle}
            >
              <button
                type="button"
                onClick={() => setTodayWorkspaceScope('all')}
                aria-pressed={todayWorkspaceScope === 'all'}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  todayWorkspaceScope === 'all'
                    ? 'bg-[#111827] text-white dark:bg-[#F1F5F9] dark:text-[#0B0E14]'
                    : 'bg-[#F1F3F6] dark:bg-[#181E2B] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {dict.modes.scopeAllWorkspaces}
              </button>
              {activeWorkspaces.map((ws) => {
                const active = todayWorkspaceScope === ws.id;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => setTodayWorkspaceScope(ws.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#111827] text-white dark:bg-[#F1F5F9] dark:text-[#0B0E14]'
                        : 'bg-[#F1F3F6] dark:bg-[#181E2B] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    {ws.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Capture Bar (hidden when embedded in Workbench since WorkbenchRail hosts persistent Quick Capture) */}
          {!embedded && state.preferences.homeVisibility.showQuickCapture && (
            <form
              onSubmit={handleQuickCapture}
              className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D]">
                  <button
                    type="button"
                    onClick={() => setCaptureTarget('inbox')}
                    aria-pressed={captureTarget === 'inbox'}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      captureTarget === 'inbox'
                        ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9]'
                        : 'text-[#526071] dark:text-[#94A3B8]'
                    }`}
                  >
                    {dict.modes.captureToInbox}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaptureTarget('planner')}
                    aria-pressed={captureTarget === 'planner'}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      captureTarget === 'planner'
                        ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9]'
                        : 'text-[#526071] dark:text-[#94A3B8]'
                    }`}
                  >
                    {dict.modes.captureToPlanner}
                  </button>
                </div>
                {scopedWorkspace && (
                  <span className="text-[#526071] dark:text-[#94A3B8]">
                    {scopedWorkspace.name}
                  </span>
                )}
              </div>

              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                {captureTarget === 'inbox' && (
                  <>
                    <label htmlFor="today-capture-kind" className="sr-only">
                      {dict.modes.quickCaptureTitle}
                    </label>
                    <select
                      id="today-capture-kind"
                      value={captureKind}
                      onChange={(e) => setCaptureKind(e.target.value as InboxItemKind)}
                      className="px-3 py-2.5 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs font-medium text-[#111827] dark:text-[#F1F5F9]"
                    >
                      {(Object.keys(INBOX_KIND_LABELS) as InboxItemKind[]).map((k) => (
                        <option key={k} value={k}>
                          {pickText(INBOX_KIND_LABELS[k], locale)}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                <label htmlFor="today-capture-input" className="sr-only">
                  {dict.modes.capturePlaceholder}
                </label>
                <input
                  id="today-capture-input"
                  type="text"
                  value={captureText}
                  onChange={(e) => setCaptureText(e.target.value)}
                  placeholder={
                    captureTarget === 'planner'
                      ? dict.organize.addTaskPlaceholder
                      : dict.modes.capturePlaceholder
                  }
                  className="flex-1 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#526071]"
                />

                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  {captureTarget === 'planner' ? dict.organize.addTaskBtn : dict.modes.captureAction}
                </button>
              </div>
            </form>
          )}

          {/* Deterministic Resurfacing Panel (strictly local data, hidden when empty) */}
          {resurfaceItems.length > 0 && (
            <section
              aria-label={dict.modes.resurfaceTitle}
              className="p-5 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3"
            >
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {dict.modes.resurfaceTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {resurfaceItems.map((item) => {
                  const isOverdue = item.kind === 'overdue_task';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleResurfaceAction(item)}
                      className="text-left p-3.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] hover:border-[#1D4ED8]/50 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-medium ${
                            isOverdue
                              ? 'text-[#B91C1C] dark:text-[#F87171]'
                              : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          }`}
                        >
                          {resurfaceKindLabel(item.kind)}
                        </span>
                        <span className="font-mono text-[#526071] dark:text-[#94A3B8] tabular-nums">
                          {item.meta}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                        {item.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 pt-2">
            {/* Left Column: Priorities + Continue (Hairline architectural sections) */}
            <div className="xl:col-span-7 space-y-8">
              {/* Daily Priorities */}
              {state.preferences.homeVisibility.showPriorities && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <Cue name="tasks" tile />{dict.modes.prioritiesTitle}
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('/planner')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      <span>{dict.modes.openPlanner}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {openPriorities.length === 0 ? (
                    <div className="py-8 text-center space-y-2 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      <p className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                        {dict.modes.noPrioritiesTitle}
                      </p>
                      <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                        {dict.modes.noPrioritiesBody}
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      {openPriorities.map((task) => {
                        const linkedApp = task.appId ? getAppById(task.appId) : undefined;
                        const ws = task.workspaceId
                          ? state.workspaces.find((w) => w.id === task.workspaceId)
                          : undefined;
                        const isOverdue = Boolean(task.dueDate && task.dueDate < todayIso);
                        return (
                          <li
                            key={task.id}
                            className="py-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => toggleTaskComplete(task.id)}
                                aria-label={`Toggle completion for "${task.title}"`}
                                className="mt-0.5 text-[#526071] hover:text-[#1D4ED8] dark:text-[#94A3B8] cursor-pointer"
                              >
                                {task.completed ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                                ) : (
                                  <Circle className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                                  {task.title}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5">
                                  <span
                                    className={
                                      task.priority === 'high'
                                        ? 'text-[#B91C1C] dark:text-[#F87171] font-medium'
                                        : ''
                                    }
                                  >
                                    {pickText(PRIORITY_LABELS[task.priority], locale)}
                                  </span>
                                  {task.dueDate && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={`font-mono tabular-nums ${
                                          isOverdue ? 'text-[#B91C1C] dark:text-[#F87171] font-medium' : ''
                                        }`}
                                      >
                                        {isOverdue ? `${dict.organize.overdueTag}: ` : ''}
                                        {formatDateLocalized(task.dueDate, locale)}
                                      </span>
                                    </>
                                  )}
                                  {task.recurrence && task.recurrence !== 'none' && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1">
                                        <Repeat className="w-3 h-3" aria-hidden="true" />
                                        {pickText(RECURRENCE_LABELS[task.recurrence], locale)}
                                      </span>
                                    </>
                                  )}
                                  {ws && !scopedWorkspace && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{ws.name}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {linkedApp && (
                                <a
                                  href={linkedApp.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => launchApp(linkedApp)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:border-[#1D4ED8]/50 whitespace-nowrap"
                                >
                                  <span>{linkedApp.name}</span>
                                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => startFocusForTask(task.id)}
                                className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 whitespace-nowrap cursor-pointer"
                              >
                                {dict.organize.focusThisTask}
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}

              {/* Continue & Activity History */}
              {state.preferences.homeVisibility.showContinue && (
                <section className="pt-6 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <Cue name="resume" tile />{dict.modes.continueTitle}
                    </h2>
                    {state.activityHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={clearHistory}
                        className="text-xs text-[#526071] dark:text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                      >
                        {dict.modes.clearHistory}
                      </button>
                    )}
                  </div>

                  {!state.preferences.recordHistory && (
                    <p className="text-xs text-[#B45309] dark:text-[#FBBF24]">
                      {dict.modes.historyPaused}
                    </p>
                  )}

                  {state.activityHistory.length === 0 ? (
                    <div className="py-8 text-center space-y-2 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      <p className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                        {dict.modes.noHistoryTitle}
                      </p>
                      <p className="text-xs text-[#526071] dark:text-[#94A3B8] max-w-md mx-auto">
                        {dict.modes.noHistoryBody}
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      {state.activityHistory.slice(0, 8).map((evt) => (
                        <li
                          key={evt.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                              {evt.title}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5">
                              <span>{activityKindLabel(evt.kind)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatTimeLocalized(evt.timestamp, locale)}
                              </span>
                            </div>
                          </div>

                          {evt.targetUrl ? (
                            <a
                              href={evt.targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                            >
                              <span>{dict.common.open}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          ) : evt.targetRoute ? (
                            <button
                              type="button"
                              onClick={() => navigate(evt.targetRoute!)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>{dict.common.open}</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>

            {/* Right Column: Quick Launch + Active Workspaces + Contextual Recommendations */}
            <div className="xl:col-span-5 xl:pl-8 xl:border-l xl:border-[#E2E6ED] dark:xl:border-[#242C3D] space-y-8">
              {state.preferences.homeVisibility.showQuickLaunch && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <Cue name="apps" tile />{dict.modes.quickLaunch}
                    </h2>
                    <button
                      type="button"
                      onClick={() => openSiteModal()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.modes.addShortcut}</span>
                    </button>
                  </div>

                  {scopedQuickLaunchApps.length === 0 &&
                  pinnedQuickSites.length === 0 &&
                  visibleShortcuts.length === 0 ? (
                    <div className="py-6 text-center space-y-2.5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      <p className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                        {dict.modes.noPinnedTitle}
                      </p>
                      <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                        {dict.modes.noPinnedBody}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/apps')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        <span>{dict.modes.openDirectory}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4 border-t border-[#E2E6ED] dark:border-[#242C3D] pt-4">
                      {scopedQuickLaunchApps.length > 0 && (
                        <div className="grid grid-cols-2 gap-2.5">
                          {scopedQuickLaunchApps.map((app) => (
                            <a
                              key={app.id}
                              href={app.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => launchApp(app)}
                              className="flex items-center justify-between gap-2 p-3 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] hover:border-[#1D4ED8]/50 bg-[#F8F9FB] dark:bg-[#181E2B] transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <AppIcon
                                  name={app.iconName}
                                  className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                                />
                                <span className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                                  {app.name}
                                </span>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#526071] shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      )}

                      {pinnedQuickSites.length > 0 && (
                        <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                          {pinnedQuickSites.map((site) => (
                            <li
                              key={site.id}
                              className="py-2 flex items-center justify-between gap-2"
                            >
                              <a
                                href={site.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => recordSiteVisit(site)}
                                className="min-w-0 flex-1 group"
                              >
                                <div className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9] group-hover:text-[#1D4ED8] truncate">
                                  {site.name}
                                </div>
                                <div className="text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] truncate">
                                  {extractDomainLabel(site.url)}
                                </div>
                              </a>
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#526071] shrink-0" aria-hidden="true" />
                            </li>
                          ))}
                        </ul>
                      )}

                      {visibleShortcuts.length > 0 && (
                        <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                          {visibleShortcuts.map((sc) => {
                            const globalIdx = state.customShortcuts.findIndex((item) => item.id === sc.id);
                            return (
                              <li
                                key={sc.id}
                                className="py-2.5 flex items-center justify-between gap-2"
                              >
                                <a
                                  href={sc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => launchExternalUrl(sc.label, sc.url, 'shortcut_launch')}
                                  className="min-w-0 flex-1 group"
                                >
                                  <div className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9] group-hover:text-[#1D4ED8] truncate">
                                    {sc.label}
                                  </div>
                                  <div className="text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] truncate">
                                    {sc.url.replace(/^https?:\/\//, '')}
                                  </div>
                                </a>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={globalIdx <= 0}
                                    onClick={() => reorderShortcuts(globalIdx, globalIdx - 1)}
                                    aria-label={`Move ${sc.label} up`}
                                    className="w-7 h-7 inline-flex items-center justify-center text-[#526071] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={globalIdx < 0 || globalIdx === state.customShortcuts.length - 1}
                                    onClick={() => reorderShortcuts(globalIdx, globalIdx + 1)}
                                    aria-label={`Move ${sc.label} down`}
                                    className="w-7 h-7 inline-flex items-center justify-center text-[#526071] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeShortcut(sc.id)}
                                    aria-label={`${dict.common.delete} ${sc.label}`}
                                    className="w-7 h-7 inline-flex items-center justify-center text-[#526071] hover:text-[#B91C1C] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Active Workspaces Summary */}
              {state.preferences.homeVisibility.showWorkspaces && (
                <section className="pt-6 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <Cue name="workspace" tile />{dict.modes.activeWorkspacesTitle}
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('/workspaces')}
                      className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {dict.modes.createWorkspace}
                    </button>
                  </div>

                  {activeWorkspaces.length === 0 ? (
                    <div className="py-5 text-xs text-[#526071] dark:text-[#94A3B8] border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      {dict.modes.noWorkspacesBody}
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      {activeWorkspaces.map((ws) => (
                        <li key={ws.id} className="py-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                selectWorkspace(ws.id);
                                navigate(`/workspaces/${ws.id}`);
                              }}
                              className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] truncate block text-left cursor-pointer"
                            >
                              {ws.name}
                            </button>
                            <div className="text-xs text-[#526071] dark:text-[#94A3B8] tabular-nums">
                              {pickText(WORKSPACE_PURPOSE_LABELS[ws.purpose], locale)} · {ws.appIds.length}{' '}
                              {dict.modes.appsCountUnit}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startFocusForWorkspace(ws.id)}
                              className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] hover:border-[#1D4ED8]/50 whitespace-nowrap cursor-pointer"
                            >
                              {dict.modes.focusWorkspace}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {/* Contextual Recommendations (derived strictly from local usage signals) */}
              {(recommendations.apps.length > 0 || recommendations.flow) && (
                <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                    <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <Cue name="favorites" tile />{dict.modes.recommendedTitle}
                    </h2>
                  </div>

                  {recommendations.apps.length > 0 && (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border-t border-[#E2E6ED] dark:border-[#242C3D]">
                      {recommendations.apps.map(({ app, basedOnAppName }) => (
                        <li key={app.id} className="py-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectedAppId(app.id)}
                            className="min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] hover:text-[#1D4ED8] truncate">
                              {app.name}
                            </div>
                            <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] truncate">
                              {dict.modes.recommendedBasis} · {basedOnAppName}
                            </div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => togglePinned(app.id)}
                              aria-label={`${dict.directory.pin} ${app.name}`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded text-[#526071] hover:text-[#1D4ED8] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B] cursor-pointer"
                            >
                              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <a
                              href={app.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => launchApp(app)}
                              aria-label={`${dict.directory.launch} ${app.name}`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B]"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {recommendations.flow && (
                    <div className="pt-3 border-t border-[#E2E6ED] dark:border-[#242C3D] flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="text-[#526071] dark:text-[#94A3B8]">
                          {dict.modes.recommendedFlowLabel}
                        </div>
                        <div className="font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                          {recommendations.flow.localizedName
                            ? pickText(recommendations.flow.localizedName, locale)
                            : recommendations.flow.name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          startFlowRunner(recommendations.flow!);
                          navigate('/flows');
                        }}
                        className="px-3 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:border-[#1D4ED8]/50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {dict.organize.runFlow}
                      </button>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>

          {/* Daily Habits & Visual Daily Time-Blocking Schedule */}
          <HabitsAndSchedulePanel />
        </div>
      )}

      {/* ================= FOCUS MODE ================= */}
      {mode === 'focus' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="p-6 sm:p-10 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-8">
            {/* Compact Task & Workspace Context Binding */}
            {(openTasks.length > 0 || activeWorkspaces.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {openTasks.length > 0 && (
                  <select
                    aria-label={dict.modes.focusSelectTask}
                    value={state.focusSession.activeTaskId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        updateFocusSession({ activeTaskId: undefined });
                      } else {
                        startFocusForTask(val);
                      }
                    }}
                    className="px-3 py-2 min-h-[38px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                  >
                    <option value="">{dict.modes.focusSelectTask}</option>
                    {openTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                )}
                {activeWorkspaces.length > 0 && (
                  <select
                    aria-label={dict.modes.focusSelectWorkspace}
                    value={state.focusSession.activeWorkspaceId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        updateFocusSession({ activeWorkspaceId: undefined });
                      } else {
                        startFocusForWorkspace(val);
                      }
                    }}
                    className="px-3 py-2 min-h-[38px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                  >
                    <option value="">{dict.modes.focusSelectWorkspace}</option>
                    {activeWorkspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="focus-goal" className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                  {dict.modes.focus}
                </label>
                {activeFocusTask && !activeFocusTask.completed && (
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(activeFocusTask.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#15803D]/10 text-[#15803D] dark:text-[#4ADE80] text-xs font-medium hover:bg-[#15803D]/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{dict.modes.focusCompleteActiveTask}</span>
                  </button>
                )}
              </div>
              <input
                id="focus-goal"
                type="text"
                value={state.focusSession.customGoal}
                onChange={(e) => updateFocusSession({ customGoal: e.target.value })}
                placeholder={dict.modes.focusGoalPlaceholder}
                className="w-full font-display text-2xl sm:text-3xl font-semibold bg-transparent border-b border-[#E2E6ED] dark:border-[#242C3D] pb-2 text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#526071]/60 focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {/* Timer Display */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 py-4">
              <div className="flex items-baseline gap-4">
                <span
                  data-testid="focus-timer-display"
                  className="font-mono text-5xl sm:text-6xl font-medium tracking-tight text-[#111827] dark:text-[#F1F5F9] tabular-nums"
                >
                  {formatTimer(state.focusSession.remainingSeconds)}
                </span>
                <div className="flex items-center gap-1">
                  {[15, 25, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        updateFocusSession({
                          durationMinutes: mins,
                          remainingSeconds: mins * 60,
                          isRunning: false,
                        })
                      }
                      className={`px-2 py-1 rounded text-xs font-mono cursor-pointer ${
                        state.focusSession.durationMinutes === mins
                          ? 'bg-[#111827] text-white dark:bg-[#F1F5F9] dark:text-[#0B0E14]'
                          : 'text-[#526071] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B]'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    updateFocusSession({ isRunning: !state.focusSession.isRunning })
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium cursor-pointer"
                >
                  {state.focusSession.isRunning ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>{dict.modes.focusPause}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>{dict.modes.focusStart}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateFocusSession({
                      remainingSeconds: state.focusSession.durationMinutes * 60,
                      isRunning: false,
                    })
                  }
                  aria-label={dict.modes.focusReset}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scoped Focus Tools */}
            <div className="space-y-3.5 pt-6 border-t border-[#E2E6ED] dark:border-[#242C3D]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  <Cue name="focus" tile />{dict.modes.focusToolsTitle}
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFocusToolPicker((v) => !v)}
                    aria-expanded={showFocusToolPicker}
                    className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {showFocusToolPicker
                      ? dict.nav.close
                      : `${dict.common.edit} (${state.focusSession.pinnedAppIds.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/today')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{dict.modes.focusExit}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {state.focusSession.pinnedAppIds
                  .map((id) => getAppById(id))
                  .filter((a): a is NonNullable<typeof a> => Boolean(a))
                  .map((app) => (
                    <a
                      key={app.id}
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => launchApp(app)}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] hover:border-[#1D4ED8]/50 text-xs font-medium text-[#111827] dark:text-[#F1F5F9] transition-colors"
                    >
                      <AppIcon name={app.iconName} className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                      <span>{app.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#526071]" aria-hidden="true" />
                    </a>
                  ))}
              </div>

              {focusWorkspaceDocs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
                  {focusWorkspaceDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setActiveDocumentId(doc.id);
                        navigate('/documents');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] dark:text-[#94A3B8] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{doc.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {showFocusToolPicker && (
                <div className="pt-3 border-t border-[#E2E6ED] dark:border-[#242C3D] flex flex-wrap gap-1.5">
                  {publicApps.map((app) => {
                    const selected = state.focusSession.pinnedAppIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          const next = selected
                            ? state.focusSession.pinnedAppIds.filter((id) => id !== app.id)
                            : [...state.focusSession.pinnedAppIds, app.id];
                          updateFocusSession({ pinnedAppIds: next });
                        }}
                        aria-pressed={selected}
                        className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                        }`}
                      >
                        {selected ? `✓ ${app.name}` : `+ ${app.name}`}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Distraction Parking Capture */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!focusCapture.trim()) return;
                captureToInbox({
                  kind: 'note',
                  title: focusCapture.trim(),
                  workspaceId: state.focusSession.activeWorkspaceId,
                });
                setFocusCapture('');
              }}
              className="pt-6 border-t border-[#E2E6ED] dark:border-[#242C3D] flex flex-col sm:flex-row gap-2.5"
            >
              <label htmlFor="focus-distraction-input" className="sr-only">
                {dict.modes.focusCaptureHint}
              </label>
              <input
                id="focus-distraction-input"
                type="text"
                value={focusCapture}
                onChange={(e) => setFocusCapture(e.target.value)}
                placeholder={dict.modes.focusCaptureHint}
                className="flex-1 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 whitespace-nowrap cursor-pointer"
              >
                {dict.modes.captureAction}
              </button>
            </form>
          </div>

          {/* Pomodoro Cycles, Sound Alerts & Focus Session Log */}
          <PomodoroPanel />
        </div>
      )}

      {/* ================= WORKSPACES MODE ================= */}
      {mode === 'workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar list of workspaces */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {dict.modes.activeWorkspacesTitle} ({activeWorkspaces.length})
              </h2>
              <div className="flex items-center gap-1.5">
                <input
                  ref={wsImportInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportWorkspaceFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => wsImportInputRef.current?.click()}
                  title={dict.modes.importWorkspace}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-medium text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{dict.modes.importWorkspace}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateWs((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.modes.createWorkspace}</span>
                </button>
              </div>
            </div>

            {wsImportError && (
              <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{wsImportError}</p>
            )}

            {showCreateWs && (
              <form
                onSubmit={handleCreateWorkspace}
                className="p-4 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3"
              >
                <input
                  type="text"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  placeholder={dict.modes.workspaceNamePlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
                />
                <select
                  value={wsPurpose}
                  onChange={(e) => setWsPurpose(e.target.value as WorkspacePurpose)}
                  aria-label="Workspace purpose"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                >
                  {(Object.keys(WORKSPACE_PURPOSE_LABELS) as WorkspacePurpose[]).map((p) => (
                    <option key={p} value={p}>
                      {pickText(WORKSPACE_PURPOSE_LABELS[p], locale)}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                  placeholder={dict.modes.workspaceDescPlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                />
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                    {dict.modes.attachedApps}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {publicApps.map((app) => {
                      const picked = wsApps.includes(app.id);
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() =>
                            setWsApps((prev) =>
                              picked ? prev.filter((id) => id !== app.id) : [...prev, app.id]
                            )
                          }
                          className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                            picked
                              ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                              : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#526071]'
                          }`}
                        >
                          {app.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {wsError && <p className="text-xs text-[#B91C1C]">{wsError}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
                  >
                    {dict.common.save}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateWs(false)}
                    className="px-3 py-2 text-xs text-[#526071] cursor-pointer"
                  >
                    {dict.common.cancel}
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
              {activeWorkspaces.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                    {dict.modes.noWorkspacesTitle}
                  </p>
                  <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                    {dict.modes.noWorkspacesBody}
                  </p>
                </div>
              ) : (
                activeWorkspaces.map((ws, idx) => {
                  const active = currentWorkspace?.id === ws.id;
                  const globalIdx = state.workspaces.findIndex((item) => item.id === ws.id);
                  return (
                    <div
                      key={ws.id}
                      className={`p-3.5 flex items-center justify-between gap-2 ${
                        active ? 'bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          selectWorkspace(ws.id);
                          setShowWsAppEditor(false);
                          navigate(`/workspaces/${ws.id}`);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                          {ws.name}
                        </div>
                        <div className="text-xs text-[#526071] dark:text-[#94A3B8] truncate tabular-nums">
                          {pickText(WORKSPACE_PURPOSE_LABELS[ws.purpose], locale)} · {ws.appIds.length}{' '}
                          {dict.modes.appsCountUnit}
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderWorkspaces(globalIdx, Math.max(0, globalIdx - 1))}
                          aria-label={`Move ${ws.name} up`}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#526071] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeWorkspaces.length - 1}
                          onClick={() =>
                            reorderWorkspaces(
                              globalIdx,
                              Math.min(state.workspaces.length - 1, globalIdx + 1)
                            )
                          }
                          aria-label={`Move ${ws.name} down`}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#526071] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Collapsible Templates Drawer when workspaces already exist */}
            {activeWorkspaces.length > 0 && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowTemplatesPanel((v) => !v)}
                  aria-expanded={showTemplatesPanel}
                  className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {dict.modes.workspaceTemplatesTitle} ({WORKSPACE_TEMPLATES.length})
                </button>
                {showTemplatesPanel && (
                  <div className="rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                    {WORKSPACE_TEMPLATES.map((tpl) => (
                      <div key={tpl.id} className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                            {pickText(tpl.name, locale)}
                          </div>
                          <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] truncate">
                            {tpl.appIds.length} {dict.modes.appsCountUnit}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const id = createWorkspaceFromTemplate(tpl);
                            setShowTemplatesPanel(false);
                            navigate(`/workspaces/${id}`);
                          }}
                          className="px-2.5 py-1 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:border-[#1D4ED8]/50 whitespace-nowrap cursor-pointer"
                        >
                          {dict.modes.useTemplate}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {archivedWorkspaces.length > 0 && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowArchived((v) => !v)}
                  className="text-xs font-medium text-[#526071] dark:text-[#94A3B8] hover:underline cursor-pointer"
                >
                  {dict.modes.archivedLabel} ({archivedWorkspaces.length})
                </button>
                {showArchived && (
                  <div className="rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                    {archivedWorkspaces.map((ws) => (
                      <div key={ws.id} className="p-3 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#526071] truncate">{ws.name}</span>
                        <button
                          type="button"
                          onClick={() => restoreWorkspace(ws.id)}
                          className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          {dict.modes.restoreWorkspace}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Main Workspace Canvas */}
          <div className="lg:col-span-8">
            {!currentWorkspace ? (
              <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-6">
                <div className="space-y-2">
                  <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    {dict.modes.workspaceTemplatesTitle}
                  </h2>
                  <p className="text-sm text-[#526071] dark:text-[#94A3B8]">
                    {dict.modes.workspaceTemplatesSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {WORKSPACE_TEMPLATES.map((tpl) => {
                    const tplApps = tpl.appIds
                      .map((id) => getAppById(id))
                      .filter((a): a is NonNullable<typeof a> => Boolean(a));
                    return (
                      <article
                        key={tpl.id}
                        className="p-4 rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="text-[11px] text-[#526071] dark:text-[#94A3B8]">
                            {pickText(WORKSPACE_PURPOSE_LABELS[tpl.purpose], locale)}
                          </div>
                          <h3 className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]">
                            {pickText(tpl.name, locale)}
                          </h3>
                          <p className="text-xs leading-relaxed text-[#526071] dark:text-[#94A3B8]">
                            {pickText(tpl.description, locale)}
                          </p>
                          <div className="text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] pt-1">
                            {tplApps.map((a) => a.name).join(' · ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const id = createWorkspaceFromTemplate(tpl);
                            navigate(`/workspaces/${id}`);
                          }}
                          className="self-start inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{dict.modes.useTemplate}</span>
                        </button>
                      </article>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateWs(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4" aria-hidden="true" />
                    <span>{dict.modes.createWorkspace}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => wsImportInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{dict.modes.importWorkspace}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-6">
                {/* Workspace Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2E6ED] dark:border-[#242C3D]">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="text-xs text-[#526071] dark:text-[#94A3B8]">
                      {pickText(WORKSPACE_PURPOSE_LABELS[currentWorkspace.purpose], locale)}
                    </div>
                    {editingWsName === currentWorkspace.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (renameValue.trim()) {
                            updateWorkspace(currentWorkspace.id, { name: renameValue.trim() });
                          }
                          setEditingWsName(null);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="px-2.5 py-1.5 rounded border border-[#1D4ED8] bg-[#F8F9FB] dark:bg-[#181E2B] text-base font-display font-semibold text-[#111827] dark:text-[#F1F5F9]"
                        />
                        <button type="submit" className="text-xs font-medium text-[#1D4ED8] cursor-pointer">
                          {dict.common.save}
                        </button>
                      </form>
                    ) : (
                      <h2 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
                        {currentWorkspace.name}
                      </h2>
                    )}
                    {currentWorkspace.description && (
                      <p className="text-sm text-[#526071] dark:text-[#94A3B8]">
                        {currentWorkspace.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startFocusForWorkspace(currentWorkspace.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                    >
                      <Target className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.modes.focusWorkspace}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCurrentWorkspace}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.modes.exportWorkspace}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWsName(currentWorkspace.id);
                        setRenameValue(currentWorkspace.name);
                      }}
                      className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B] cursor-pointer"
                    >
                      {dict.common.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveWorkspace(currentWorkspace.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#526071] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.modes.archiveWorkspace}</span>
                    </button>
                  </div>
                </div>

                {/* Attached V3.1 Applications (progressive disclosure editor) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      {dict.modes.attachedApps}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowWsAppEditor((v) => !v)}
                      aria-expanded={showWsAppEditor}
                      className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {showWsAppEditor
                        ? dict.nav.close
                        : `${dict.common.edit} (${currentWorkspace.appIds.length})`}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentWorkspace.appIds
                      .map((id) => getAppById(id))
                      .filter((a): a is NonNullable<typeof a> => Boolean(a))
                      .map((app) => (
                        <div
                          key={app.id}
                          className="p-3.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => setInspectedAppId(app.id)}
                            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                          >
                            <AppIcon
                              name={app.iconName}
                              className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                                {app.name}
                              </div>
                              <div className="text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] truncate">
                                {app.subdomain}.thiepn.dev
                              </div>
                            </div>
                          </button>
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => launchApp(app)}
                            aria-label={`${dict.directory.launch} ${app.name}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline shrink-0"
                          >
                            <span>{dict.directory.launch}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      ))}
                  </div>

                  {showWsAppEditor && (
                    <div className="pt-2 border-t border-[#E2E6ED] dark:border-[#242C3D] flex flex-wrap gap-1.5">
                      {publicApps.map((app) => {
                        const attached = currentWorkspace.appIds.includes(app.id);
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              const next = attached
                                ? currentWorkspace.appIds.filter((id) => id !== app.id)
                                : [...currentWorkspace.appIds, app.id];
                              updateWorkspace(currentWorkspace.id, { appIds: next });
                            }}
                            aria-pressed={attached}
                            className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                              attached
                                ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                                : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] dark:text-[#94A3B8]'
                            }`}
                          >
                            {attached ? `✓ ${app.name}` : `+ ${app.name}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Scoped Workspace Tasks with Inline Quick-Add */}
                <div className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      {dict.organize.planner} ({workspaceTasks.filter((t) => !t.completed).length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate('/planner')}
                      className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {dict.modes.openPlanner}
                    </button>
                  </div>

                  <form onSubmit={handleAddWorkspaceTask} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={wsTaskTitle}
                      onChange={(e) => setWsTaskTitle(e.target.value)}
                      placeholder={dict.modes.workspaceAddTaskPlaceholder}
                      className="flex-1 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                    />
                    {currentWorkspace.appIds.length > 0 && (
                      <select
                        aria-label={dict.modes.attachedApps}
                        value={wsTaskAppId}
                        onChange={(e) => setWsTaskAppId(e.target.value)}
                        className="px-2.5 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                      >
                        <option value="">{dict.organize.noLinkedApp}</option>
                        {currentWorkspace.appIds
                          .map((id) => getAppById(id))
                          .filter((a): a is NonNullable<typeof a> => Boolean(a))
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                      </select>
                    )}
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0B0E14] text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      {dict.organize.addTaskBtn}
                    </button>
                  </form>

                  {workspaceTasks.length === 0 ? (
                    <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                      {dict.modes.workspaceTasksEmpty}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border border-[#E2E6ED] dark:border-[#242C3D] rounded-lg">
                      {workspaceTasks.map((t) => {
                        const linkedApp = t.appId ? getAppById(t.appId) : undefined;
                        return (
                          <li
                            key={t.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => toggleTaskComplete(t.id)}
                                aria-label={`Toggle "${t.title}"`}
                                className="text-[#526071] hover:text-[#1D4ED8] cursor-pointer shrink-0"
                              >
                                {t.completed ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                                ) : (
                                  <Circle className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                              <span
                                className={
                                  t.completed
                                    ? 'line-through text-[#526071] truncate'
                                    : 'text-[#111827] dark:text-[#F1F5F9] truncate'
                                }
                              >
                                {t.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {linkedApp && (
                                <a
                                  href={linkedApp.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => launchApp(linkedApp)}
                                  className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                                >
                                  {linkedApp.name}
                                </a>
                              )}
                              {t.dueDate && (
                                <span className="inline-flex items-center gap-1 font-mono text-[#526071] tabular-nums">
                                  <Clock className="w-3 h-3" aria-hidden="true" />
                                  {t.dueDate}
                                </span>
                              )}
                              {!t.completed && (
                                <button
                                  type="button"
                                  onClick={() => startFocusForTask(t.id)}
                                  className="px-2 py-1 rounded border border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                                >
                                  {dict.organize.focusThisTask}
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Linked Local Documents */}
                <div className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      {dict.modes.workspaceDocsTitle} ({workspaceDocs.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const docId = createDocument({
                          title: `${currentWorkspace.name} — ${dict.organize.documents}`,
                          content: '',
                          workspaceId: currentWorkspace.id,
                          associatedAppId: currentWorkspace.appIds[0],
                        });
                        setActiveDocumentId(docId);
                        navigate('/documents');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.modes.workspaceNewDoc}</span>
                    </button>
                  </div>

                  {workspaceDocs.length === 0 ? (
                    <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                      {dict.modes.workspaceDocsEmpty}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border border-[#E2E6ED] dark:border-[#242C3D] rounded-lg">
                      {workspaceDocs.map((doc) => (
                        <li
                          key={doc.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDocumentId(doc.id);
                              navigate('/documents');
                            }}
                            className="inline-flex items-center gap-2 font-medium text-[#111827] dark:text-[#F1F5F9] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] truncate cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#526071] shrink-0" aria-hidden="true" />
                            <span className="truncate">{doc.title}</span>
                          </button>
                          <span className="font-mono text-[11px] text-[#526071] tabular-nums shrink-0">
                            {formatTimeLocalized(doc.updatedAt, locale)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Connected External Sites & Saved Links */}
                <div className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                  <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    {dict.hub.connectedSitesAndLinks} ({getDeskExternalSites(state, currentWorkspace).length})
                  </h3>
                  <form onSubmit={handleAddWorkspaceLink} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newLinkLabel}
                      onChange={(e) => setNewLinkLabel(e.target.value)}
                      placeholder={dict.modes.linkLabel}
                      className="sm:w-44 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                    />
                    <input
                      type="text"
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder={dict.modes.linkUrl}
                      className="flex-1 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0B0E14] text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      {dict.modes.addLink}
                    </button>
                  </form>

                  {getDeskExternalSites(state, currentWorkspace).length > 0 && (
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border border-[#E2E6ED] dark:border-[#242C3D] rounded-lg">
                      {getDeskExternalSites(state, currentWorkspace).map((site) => {
                        const isLegacyLink = site.id.startsWith('wl_');
                        const legacyLinkId = isLegacyLink ? site.id.slice(3) : '';
                        return (
                          <li
                            key={site.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                          >
                            <a
                              href={site.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => launchExternalUrl(site.name, site.url, 'resource_open')}
                              className="inline-flex items-center gap-2 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline truncate"
                            >
                              {isLegacyLink ? (
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span className="truncate">{site.name}</span>
                              <span className="font-mono text-[11px] text-[#526071] dark:text-[#94A3B8] hidden sm:inline">
                                {extractDomainLabel(site.url)}
                              </span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                isLegacyLink
                                  ? removeLinkFromWorkspace(currentWorkspace.id, legacyLinkId)
                                  : removeExternalSite(site.id)
                              }
                              aria-label={`${dict.common.delete} ${site.name}`}
                              className="text-[#526071] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Matching Routines for this Workspace */}
                {workspaceMatchingFlows.length > 0 && (
                  <div className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                    <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      {dict.modes.workspaceFlowsTitle}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {workspaceMatchingFlows.map((flow) => (
                        <button
                          key={flow.id}
                          type="button"
                          onClick={() => {
                            startFlowRunner(flow);
                            navigate('/flows');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] hover:border-[#1D4ED8]/50 text-xs font-medium text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                          <span>
                            {flow.localizedName ? pickText(flow.localizedName, locale) : flow.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
