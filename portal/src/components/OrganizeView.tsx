import { browserStorage } from '../utils/browserStorage';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookmarkPlus,
  CheckCircle2,
  Circle,
  CalendarDays,
  Flag,
  Columns3,
  Download,
  FilePlus2,
  Globe,
  Hash,
  History,
  LayoutTemplate,
  List,
  ListChecks,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useHub } from '../context/HubContext';
import { BUILT_IN_FLOWS, getAppById, getPublicApps } from '../data/registry';
import { PRODUCTIVITY_TRANSLATIONS } from '../i18n/productivityTranslations';
import {
  formatDateLocalized,
  formatTimeLocalized,
  INBOX_KIND_LABELS,
  pickText,
  PRIORITY_LABELS,
  RECURRENCE_LABELS,
} from '../i18n/translations';
import type { DocumentTemplate, InboxItemKind, OrganizeTab, TaskPriority, TaskRecurrence } from '../types/hub';
import {
  clearDocumentDraft,
  getDocumentDraft,
  NEW_DOC_DRAFT_ID,
  saveDocumentDraft,
} from '../utils/drafts';
import { getTodayIsoDate } from '../utils/intelligence';
import { getBuiltInDocumentTemplates } from '../utils/productivity';
import { handleTabListKeyDown } from '../utils/useModalFocus';
import { MarkdownPreview, toggleMarkdownCheckboxLine } from './workbench/MarkdownPreview';
import { PlannerKanbanBoard } from './workbench/PlannerKanbanBoard';

export function OrganizeView({ embedded = false }: { embedded?: boolean }) {
  const {
    state,
    route,
    locale,
    dict,
    navigate,
    addExternalSite,
    addTask,
    updateTask,
    toggleTaskComplete,
    addTaskSubtask,
    toggleTaskSubtask,
    deleteTaskSubtask,
    addTaskTag,
    removeTaskTag,
    deleteTask,
    startFocusForTask,
    captureToInbox,
    updateInboxItem,
    deleteInboxItem,
    promoteInboxToPlanner,
    promoteInboxToDocument,
    promoteInboxToWorkspaceLink,
    promoteInboxToShortcut,
    activeDocumentId,
    setActiveDocumentId,
    createDocument,
    saveDocumentRevision,
    restoreDocRevision,
    deleteDocument,
    saveDocumentTemplate,
    deleteDocumentTemplate,
    activeFlowRunner,
    startFlowRunner,
    toggleFlowRunnerStep,
    closeFlowRunner,
    createFlow,
    deleteFlow,
    launchApp,
    showToast,
  } = useHub();

  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const tab: OrganizeTab = route.organizeTab;
  const publicApps = useMemo(() => getPublicApps(), []);
  const activeWorkspaces = state.workspaces.filter((w) => !w.archived);
  const todayIso = getTodayIsoDate();

  // Planner form & filters
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskRecurrence, setTaskRecurrence] = useState<TaskRecurrence>('none');
  const [taskReminder, setTaskReminder] = useState(false);
  const [taskWorkspaceId, setTaskWorkspaceId] = useState('');
  const [taskAppId, setTaskAppId] = useState('');
  const [taskTagsDraft, setTaskTagsDraft] = useState('');
  const [taskFilter, setTaskFilter] = useState<'open' | 'today' | 'high' | 'completed'>('open');
  const [taskWorkspaceFilter, setTaskWorkspaceFilter] = useState<string>('all');
  const [taskTagFilter, setTaskTagFilter] = useState<string>('all');
  const [plannerViewMode, setPlannerViewMode] = useState<'list' | 'board'>('list');
  const [expandedListTaskId, setExpandedListTaskId] = useState<string | null>(null);
  const [listSubtaskDrafts, setListSubtaskDrafts] = useState<Record<string, string>>({});
  const [listTagDrafts, setListTagDrafts] = useState<Record<string, string>>({});
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');

  // Inbox form & filters
  const [inboxKind, setInboxKind] = useState<InboxItemKind>('note');
  const [inboxTitle, setInboxTitle] = useState('');
  const [inboxBody, setInboxBody] = useState('');
  const [inboxUrl, setInboxUrl] = useState('');
  const [inboxWorkspaceId, setInboxWorkspaceId] = useState('');
  const [inboxFilter, setInboxFilter] = useState<InboxItemKind | 'all'>('all');
  const [editingInboxId, setEditingInboxId] = useState<string | null>(null);
  const [editInboxTitle, setEditInboxTitle] = useState('');
  const [editInboxUrl, setEditInboxUrl] = useState('');

  // Documents state
  const [docSearch, setDocSearch] = useState('');
  const [docWorkspaceFilter, setDocWorkspaceFilter] = useState<string>('all');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftWorkspaceId, setDraftWorkspaceId] = useState('');
  const [draftAppId, setDraftAppId] = useState('');
  const [showNewDocForm, setShowNewDocForm] = useState(false);
  const [docEditorMode, setDocEditorMode] = useState<'write' | 'split' | 'preview'>('write');
  const [showTemplatesPanel, setShowTemplatesPanel] = useState(false);
  const [restoredDraftForId, setRestoredDraftForId] = useState<string | null>(null);
  const [hydratedDraftTarget, setHydratedDraftTarget] = useState<string | null>(null);

  // Flows form
  const [showNewFlow, setShowNewFlow] = useState(false);
  const [flowName, setFlowName] = useState('');
  const [flowDesc, setFlowDesc] = useState('');
  const [flowWorkspaceId, setFlowWorkspaceId] = useState('');
  const [flowApps, setFlowApps] = useState<string[]>(['notes', 'manuscript']);
  const [flowDeepLinks, setFlowDeepLinks] = useState<
    Array<{ key: string; appId: string; label: string; url: string }>
  >([]);

  const selectedDoc =
    state.localDocuments.find((d) => d.id === activeDocumentId) ??
    state.localDocuments[0] ??
    null;

  // Hydrate active document or new-document form from saved draft if one exists
  useEffect(() => {
    const storage = browserStorage();
    if (showNewDocForm || !selectedDoc) {
      const savedNew = getDocumentDraft(NEW_DOC_DRAFT_ID, storage);
      if (savedNew && (savedNew.title || savedNew.content)) {
        setDraftTitle(savedNew.title);
        setDraftContent(savedNew.content);
        setDraftWorkspaceId(savedNew.workspaceId);
        setDraftAppId(savedNew.associatedAppId);
        setRestoredDraftForId(NEW_DOC_DRAFT_ID);
      } else {
        setRestoredDraftForId(null);
      }
      setHydratedDraftTarget(NEW_DOC_DRAFT_ID);
      return;
    }

    const savedDraft = getDocumentDraft(selectedDoc.id, storage);
    const matchesSavedDoc =
      savedDraft &&
      savedDraft.title === selectedDoc.title &&
      savedDraft.content === selectedDoc.content &&
      savedDraft.workspaceId === (selectedDoc.workspaceId ?? '') &&
      savedDraft.associatedAppId === (selectedDoc.associatedAppId ?? '');

    if (savedDraft && !matchesSavedDoc) {
      setDraftTitle(savedDraft.title);
      setDraftContent(savedDraft.content);
      setDraftWorkspaceId(savedDraft.workspaceId);
      setDraftAppId(savedDraft.associatedAppId);
      setRestoredDraftForId(selectedDoc.id);
    } else {
      setDraftTitle(selectedDoc.title);
      setDraftContent(selectedDoc.content);
      setDraftWorkspaceId(selectedDoc.workspaceId ?? '');
      setDraftAppId(selectedDoc.associatedAppId ?? '');
      setRestoredDraftForId(null);
    }
    setHydratedDraftTarget(selectedDoc.id);
  }, [selectedDoc?.id, selectedDoc?.updatedAt, showNewDocForm]);

  const hasUnsavedDocChanges = Boolean(
    showNewDocForm || !selectedDoc
      ? draftTitle.trim().length > 0 || draftContent.trim().length > 0
      : draftTitle !== selectedDoc.title ||
          draftContent !== selectedDoc.content ||
          draftWorkspaceId !== (selectedDoc.workspaceId ?? '') ||
          draftAppId !== (selectedDoc.associatedAppId ?? '')
  );

  // Auto-persist dirty drafts locally so navigation, document switches, or browser reloads never lose edits
  useEffect(() => {
    if (tab !== 'documents' || typeof window === 'undefined') return;
    const targetDraftId = showNewDocForm || !selectedDoc ? NEW_DOC_DRAFT_ID : selectedDoc.id;
    if (hydratedDraftTarget !== targetDraftId) return;
    if (hasUnsavedDocChanges) {
      saveDocumentDraft(
        {
          docId: targetDraftId,
          title: draftTitle,
          content: draftContent,
          workspaceId: draftWorkspaceId,
          associatedAppId: draftAppId,
        },
        browserStorage()
      );
    } else {
      clearDocumentDraft(targetDraftId, browserStorage());
    }
  }, [
    tab,
    showNewDocForm,
    selectedDoc?.id,
    hydratedDraftTarget,
    hasUnsavedDocChanges,
    draftTitle,
    draftContent,
    draftWorkspaceId,
    draftAppId,
  ]);

  // Warn before closing/reloading browser tab when unsaved document edits exist
  useEffect(() => {
    if (tab !== 'documents' || !hasUnsavedDocChanges || typeof window === 'undefined') return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [tab, hasUnsavedDocChanges]);

  const handleDiscardDraft = () => {
    if (typeof window !== 'undefined') {
      clearDocumentDraft(
        showNewDocForm || !selectedDoc ? NEW_DOC_DRAFT_ID : selectedDoc.id,
        browserStorage()
      );
    }
    if (selectedDoc && !showNewDocForm) {
      setDraftTitle(selectedDoc.title);
      setDraftContent(selectedDoc.content);
      setDraftWorkspaceId(selectedDoc.workspaceId ?? '');
      setDraftAppId(selectedDoc.associatedAppId ?? '');
    } else {
      setDraftTitle('');
      setDraftContent('');
    }
    setRestoredDraftForId(null);
    showToast(dict.toasts.draftDiscarded);
  };

  const allTaskTags = useMemo(() => {
    const set = new Set<string>();
    for (const t of state.plannerTasks) {
      for (const tag of t.tags ?? []) {
        set.add(tag);
      }
    }
    return Array.from(set).sort();
  }, [state.plannerTasks]);

  const boardTasks = useMemo(() => {
    return state.plannerTasks.filter((t) => {
      if (taskWorkspaceFilter !== 'all' && t.workspaceId !== taskWorkspaceFilter) {
        return false;
      }
      if (taskTagFilter !== 'all' && !(t.tags ?? []).includes(taskTagFilter)) {
        return false;
      }
      return true;
    });
  }, [state.plannerTasks, taskWorkspaceFilter, taskTagFilter]);

  const filteredTasks = useMemo(() => {
    return boardTasks.filter((t) => {
      if (taskFilter === 'completed') return t.completed;
      if (taskFilter === 'high') return !t.completed && t.priority === 'high';
      if (taskFilter === 'today') {
        return !t.completed && Boolean(t.dueDate && t.dueDate <= todayIso);
      }
      return !t.completed;
    });
  }, [boardTasks, taskFilter, todayIso]);

  const builtInTemplates = useMemo(() => getBuiltInDocumentTemplates(locale), [locale]);
  const customTemplates = state.documentTemplates ?? [];

  const applyTemplateToNewDoc = (tpl: DocumentTemplate) => {
    setShowNewDocForm(true);
    setDraftTitle(tpl.name);
    setDraftContent(tpl.content);
    setDraftTags(tpl.tags ?? []);
    setDraftWorkspaceId(
      docWorkspaceFilter !== 'all' ? docWorkspaceFilter : state.activeWorkspaceId ?? ''
    );
    setDraftAppId('');
    setShowTemplatesPanel(false);
    setDocEditorMode('split');
  };

  const appendMarkdownSnippet = (snippet: string) => {
    setDraftContent((prev) => {
      if (!prev.trim()) return snippet;
      const needsNewline = snippet.startsWith('\n') || prev.endsWith('\n') ? '' : '\n';
      return `${prev}${needsNewline}${snippet}`;
    });
  };

  const filteredInbox = state.inboxItems.filter((i) =>
    inboxFilter === 'all' ? true : i.kind === inboxFilter
  );

  const filteredDocs = useMemo(() => {
    return state.localDocuments.filter((d) => {
      if (docWorkspaceFilter !== 'all' && d.workspaceId !== docWorkspaceFilter) {
        return false;
      }
      if (!docSearch.trim()) return true;
      const q = docSearch.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [state.localDocuments, docWorkspaceFilter, docSearch]);

  const allFlows = useMemo(
    () => [...BUILT_IN_FLOWS, ...state.customFlows],
    [state.customFlows]
  );

  const runningFlow = activeFlowRunner
    ? allFlows.find((f) => f.id === activeFlowRunner.flowId) ?? null
    : null;

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={
        embedded
          ? 'px-5 sm:px-8 py-6 sm:py-8 max-w-[1040px] space-y-8'
          : 'max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8'
      }
    >
      {/* Sub-Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E6ED] dark:border-[#242C3D]">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
            {tab === 'planner'
              ? dict.organize.plannerTitle
              : tab === 'inbox'
                ? dict.organize.inboxTitle
                : tab === 'documents'
                  ? dict.organize.docsTitle
                  : dict.organize.flowsTitle}
          </h1>
          <p className="text-sm text-[#526071] dark:text-[#94A3B8]">
            {tab === 'planner'
              ? dict.organize.plannerSubtitle
              : tab === 'inbox'
                ? dict.organize.inboxSubtitle
                : tab === 'documents'
                  ? dict.organize.docsSubtitle
                  : dict.organize.flowsSubtitle}
          </p>
        </div>

        {!embedded && (
          <div
            className="inline-flex items-center p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] overflow-x-auto self-start"
            role="tablist"
            aria-label={dict.nav.organize}
            onKeyDown={handleTabListKeyDown}
          >
            {(
              [
                { id: 'planner', label: dict.organize.planner, path: '/planner' },
                {
                  id: 'inbox',
                  label: `${dict.organize.inbox} (${state.inboxItems.length})`,
                  path: '/inbox',
                },
                { id: 'documents', label: dict.organize.documents, path: '/documents' },
                { id: 'flows', label: dict.organize.flows, path: '/flows' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => navigate(item.path)}
                  className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= PLANNER ================= */}
      {tab === 'planner' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskTitle.trim()) return;
              const parsedTags = taskTagsDraft
                .split(/[,\s]+/)
                .map((s) => s.replace(/^#+/, '').trim().toLowerCase())
                .filter(Boolean)
                .slice(0, 8);
              addTask({
                title: taskTitle,
                priority: taskPriority,
                dueDate: taskDueDate || undefined,
                recurrence: taskRecurrence,
                reminder: taskReminder,
                workspaceId: taskWorkspaceId || undefined,
                appId: taskAppId || undefined,
                tags: parsedTags.length > 0 ? parsedTags : undefined,
              });
              setTaskTitle('');
              setTaskDueDate('');
              setTaskRecurrence('none');
              setTaskReminder(false);
              setTaskTagsDraft('');
            }}
            className="p-5 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="planner-task-title" className="sr-only">
                {dict.organize.addTaskPlaceholder}
              </label>
              <input
                id="planner-task-title"
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder={dict.organize.addTaskPlaceholder}
                className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                {dict.organize.addTaskBtn}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <select
                aria-label="Priority"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
              >
                {(['high', 'medium', 'normal'] as TaskPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {pickText(PRIORITY_LABELS[p], locale)}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Due date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9] font-mono"
              />

              <select
                aria-label="Recurrence"
                value={taskRecurrence}
                onChange={(e) => setTaskRecurrence(e.target.value as TaskRecurrence)}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
              >
                {(['none', 'daily', 'weekdays', 'weekly'] as TaskRecurrence[]).map((rec) => (
                  <option key={rec} value={rec}>
                    {pickText(RECURRENCE_LABELS[rec], locale)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Workspace association"
                value={taskWorkspaceId}
                onChange={(e) => setTaskWorkspaceId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
              >
                <option value="">{dict.organize.noWorkspace}</option>
                {activeWorkspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Associated THIEPN app"
                value={taskAppId}
                onChange={(e) => setTaskAppId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
              >
                <option value="">{dict.organize.noLinkedApp}</option>
                {publicApps.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 text-[#526071] dark:text-[#94A3B8] cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={taskReminder}
                  onChange={(e) => setTaskReminder(e.target.checked)}
                />
                <span>{dict.organize.reminderLabel}</span>
              </label>

              <input
                type="text"
                value={taskTagsDraft}
                onChange={(e) => setTaskTagsDraft(e.target.value)}
                placeholder={prod.kanban.addTagPlaceholder}
                aria-label={prod.kanban.tagsLabel}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9] font-mono w-44"
              />
            </div>
          </form>

          {/* Planner Filters + List/Board View Toggle + Workspace & Tag Filters */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {/* List | Board View Switcher */}
                <div
                  role="group"
                  aria-label="Planner view"
                  className="inline-flex items-center p-0.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F1F3F6] dark:bg-[#181E2B]"
                >
                  <button
                    type="button"
                    aria-pressed={plannerViewMode === 'list'}
                    onClick={() => setPlannerViewMode('list')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      plannerViewMode === 'list'
                        ? 'bg-white dark:bg-[#121620] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs'
                        : 'text-[#526071] dark:text-[#94A3B8]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{prod.kanban.viewList}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={plannerViewMode === 'board'}
                    onClick={() => setPlannerViewMode('board')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      plannerViewMode === 'board'
                        ? 'bg-white dark:bg-[#121620] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs'
                        : 'text-[#526071] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{prod.kanban.viewBoard}</span>
                  </button>
                </div>

                {plannerViewMode === 'list' &&
                  (
                    [
                      { id: 'open', icon: Circle, label: dict.organize.allTasks },
                      { id: 'today', icon: CalendarDays, label: dict.organize.todayAndOverdue },
                      { id: 'high', icon: Flag, label: dict.organize.highPriority },
                      { id: 'completed', icon: CheckCircle2, label: dict.organize.completedTasks },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTaskFilter(f.id)}
                      aria-pressed={taskFilter === f.id}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                        taskFilter === f.id
                          ? 'bg-[#111827] text-white dark:bg-[#F1F5F9] dark:text-[#0B0E14]'
                          : 'bg-[#F1F3F6] dark:bg-[#181E2B] text-[#526071] dark:text-[#94A3B8]'
                      }`}
                    >
                      <f.icon size={15} className="inline mr-1.5" aria-hidden="true" />{f.label}
                    </button>
                  ))}
              </div>

              {activeWorkspaces.length > 0 && (
                <select
                  aria-label={dict.modes.activeWorkspacesTitle}
                  value={taskWorkspaceFilter}
                  onChange={(e) => setTaskWorkspaceFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs text-[#111827] dark:text-[#F1F5F9]"
                >
                  <option value="all">{dict.modes.scopeAllWorkspaces}</option>
                  {activeWorkspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Tag filter strip */}
            {allTaskTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTaskTagFilter('all')}
                  className={`font-medium cursor-pointer ${
                    taskTagFilter === 'all'
                      ? 'text-[#2563EB] dark:text-[#60A5FA] underline underline-offset-4'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {prod.kanban.allTags}
                </button>
                {allTaskTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTaskTagFilter(taskTagFilter === tag ? 'all' : tag)}
                    className={`font-mono cursor-pointer ${
                      taskTagFilter === tag
                        ? 'text-[#2563EB] dark:text-[#60A5FA] font-semibold underline underline-offset-4'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {plannerViewMode === 'board' ? (
            <PlannerKanbanBoard tasks={boardTasks} />
          ) : (
            <div className="rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D]">
            {filteredTasks.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {dict.organize.emptyTasksTitle}
                </p>
                <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                  {dict.organize.emptyTasksBody}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                {filteredTasks.map((task) => {
                  const app = task.appId ? getAppById(task.appId) : undefined;
                  const ws = task.workspaceId
                    ? state.workspaces.find((w) => w.id === task.workspaceId)
                    : undefined;
                  const isOverdue = Boolean(!task.completed && task.dueDate && task.dueDate < todayIso);
                  return (
                    <li
                      key={task.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(task.id)}
                          aria-label={`Toggle completion for "${task.title}"`}
                          className="mt-0.5 text-[#526071] hover:text-[#1D4ED8] cursor-pointer"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                          ) : (
                            <Circle className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          {editingTaskId === task.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (editTaskTitle.trim()) {
                                  updateTask(task.id, { title: editTaskTitle.trim() });
                                }
                                setEditingTaskId(null);
                              }}
                              className="flex items-center gap-2"
                            >
                              <input
                                type="text"
                                value={editTaskTitle}
                                onChange={(e) => setEditTaskTitle(e.target.value)}
                                className="flex-1 px-2.5 py-1 rounded border border-[#1D4ED8] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
                              />
                              <button type="submit" className="text-xs font-medium text-[#1D4ED8] cursor-pointer">
                                {dict.common.save}
                              </button>
                            </form>
                          ) : (
                            <div
                              className={`text-sm font-medium ${
                                task.completed
                                  ? 'line-through text-[#526071]'
                                  : 'text-[#111827] dark:text-[#F1F5F9]'
                              }`}
                            >
                              {task.title}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5">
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
                            {task.reminder && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Bell className="w-3 h-3" aria-hidden="true" />
                                  {dict.organize.reminderLabel}
                                </span>
                              </>
                            )}
                            {ws && (
                              <>
                                <span aria-hidden="true">·</span>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/workspaces/${ws.id}`)}
                                  className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
                                >
                                  {ws.name}
                                </button>
                              </>
                            )}
                            {(task.subtasks ?? []).length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {(task.subtasks ?? []).filter((s) => s.completed).length}/
                                  {(task.subtasks ?? []).length}
                                </span>
                              </>
                            )}
                            {(task.tags ?? []).map((tg) => (
                              <span
                                key={tg}
                                className="font-mono text-[#2563EB] dark:text-[#60A5FA]"
                              >
                                #{tg}
                              </span>
                            ))}
                          </div>

                          {/* Expanded inline Subtasks & Tags editor in List View */}
                          {expandedListTaskId === task.id && (
                            <div className="mt-3 pt-2.5 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2 max-w-md">
                              {(task.subtasks ?? []).length > 0 && (
                                <ul className="space-y-1">
                                  {(task.subtasks ?? []).map((sub) => (
                                    <li
                                      key={sub.id}
                                      className="flex items-center justify-between gap-2 text-xs"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => toggleTaskSubtask(task.id, sub.id)}
                                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                                      >
                                        {sub.completed ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
                                        ) : (
                                          <Circle className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                                        )}
                                        <span
                                          className={`truncate ${
                                            sub.completed
                                              ? 'line-through text-[#64748B]'
                                              : 'text-[#0F172A] dark:text-[#F1F5F9]'
                                          }`}
                                        >
                                          {sub.title}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deleteTaskSubtask(task.id, sub.id)}
                                        aria-label={`${dict.common.delete}: ${sub.title}`}
                                        className="p-0.5 text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                                      >
                                        <X className="w-3 h-3" aria-hidden="true" />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const val = (listSubtaskDrafts[task.id] ?? '').trim();
                                  if (!val) return;
                                  addTaskSubtask(task.id, val);
                                  setListSubtaskDrafts((p) => ({ ...p, [task.id]: '' }));
                                }}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  value={listSubtaskDrafts[task.id] ?? ''}
                                  onChange={(e) =>
                                    setListSubtaskDrafts((p) => ({
                                      ...p,
                                      [task.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={prod.kanban.addSubtaskPlaceholder}
                                  aria-label={prod.kanban.addSubtaskPlaceholder}
                                  className="flex-1 px-2.5 h-7 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                                />
                                <button
                                  type="submit"
                                  className="px-2.5 h-7 rounded bg-[#2563EB] text-white text-xs cursor-pointer"
                                >
                                  {prod.kanban.addSubtaskBtn}
                                </button>
                              </form>
                              <div className="flex flex-wrap items-center gap-2">
                                {(task.tags ?? []).map((tg) => (
                                  <span
                                    key={tg}
                                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA]"
                                  >
                                    #{tg}
                                    <button
                                      type="button"
                                      onClick={() => removeTaskTag(task.id, tg)}
                                      aria-label={`Remove #${tg}`}
                                      className="text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                                    >
                                      <X className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  </span>
                                ))}
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const val = (listTagDrafts[task.id] ?? '').trim();
                                    if (!val) return;
                                    addTaskTag(task.id, val);
                                    setListTagDrafts((p) => ({ ...p, [task.id]: '' }));
                                  }}
                                  className="inline-flex items-center gap-1"
                                >
                                  <Hash className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
                                  <input
                                    type="text"
                                    value={listTagDrafts[task.id] ?? ''}
                                    onChange={(e) =>
                                      setListTagDrafts((p) => ({
                                        ...p,
                                        [task.id]: e.target.value,
                                      }))
                                    }
                                    placeholder={prod.kanban.addTagPlaceholder}
                                    aria-label={prod.kanban.addTagPlaceholder}
                                    className="w-32 px-2 h-7 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                                  />
                                </form>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-7 sm:pl-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedListTaskId((curr) => (curr === task.id ? null : task.id))
                          }
                          aria-expanded={expandedListTaskId === task.id}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs text-[#526071] dark:text-[#94A3B8] hover:text-[#2563EB] cursor-pointer"
                        >
                          <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{prod.kanban.subtasksLabel}</span>
                        </button>
                        {app && (
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => launchApp(app)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]"
                          >
                            <span>{app.name}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                        {!task.completed && (
                          <button
                            type="button"
                            onClick={() => startFocusForTask(task.id)}
                            className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                          >
                            {dict.organize.focusThisTask}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTaskId(task.id);
                            setEditTaskTitle(task.title);
                          }}
                          className="px-2 py-1.5 text-xs text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                        >
                          {dict.common.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          aria-label={`${dict.common.delete} "${task.title}"`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#526071] hover:text-[#B91C1C] cursor-pointer"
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
        </div>
      )}

      {/* ================= INBOX ================= */}
      {tab === 'inbox' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inboxTitle.trim()) return;
              captureToInbox({
                kind: inboxKind,
                title: inboxTitle,
                body: inboxBody || undefined,
                url: inboxUrl || undefined,
                workspaceId: inboxWorkspaceId || undefined,
              });
              setInboxTitle('');
              setInboxBody('');
              setInboxUrl('');
            }}
            className="p-5 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                aria-label="Item type"
                value={inboxKind}
                onChange={(e) => setInboxKind(e.target.value as InboxItemKind)}
                className="px-3 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs font-medium text-[#111827] dark:text-[#F1F5F9]"
              >
                {(Object.keys(INBOX_KIND_LABELS) as InboxItemKind[]).map((k) => (
                  <option key={k} value={k}>
                    {pickText(INBOX_KIND_LABELS[k], locale)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={inboxTitle}
                onChange={(e) => setInboxTitle(e.target.value)}
                placeholder={dict.modes.capturePlaceholder}
                className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                {dict.modes.captureAction}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={inboxBody}
                onChange={(e) => setInboxBody(e.target.value)}
                placeholder={dict.organize.inboxBodyPlaceholder}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
              />
              <input
                type="text"
                value={inboxUrl}
                onChange={(e) => setInboxUrl(e.target.value)}
                placeholder={dict.organize.inboxUrlPlaceholder}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
              />
              <select
                aria-label="Workspace"
                value={inboxWorkspaceId}
                onChange={(e) => setInboxWorkspaceId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
              >
                <option value="">{dict.organize.noWorkspace}</option>
                {activeWorkspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'note', 'task', 'idea', 'link', 'reminder'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setInboxFilter(k)}
                aria-pressed={inboxFilter === k}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  inboxFilter === k
                    ? 'bg-[#111827] text-white dark:bg-[#F1F5F9] dark:text-[#0B0E14]'
                    : 'bg-[#F1F3F6] dark:bg-[#181E2B] text-[#526071] dark:text-[#94A3B8]'
                }`}
              >
                {k === 'all' ? dict.common.all : pickText(INBOX_KIND_LABELS[k], locale)}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D]">
            {filteredInbox.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {dict.organize.emptyInboxTitle}
                </p>
                <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                  {dict.organize.emptyInboxBody}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                {filteredInbox.map((item) => {
                  const targetWsId =
                    item.workspaceId || state.activeWorkspaceId || activeWorkspaces[0]?.id;
                  const targetWs = targetWsId
                    ? activeWorkspaces.find((w) => w.id === targetWsId)
                    : undefined;
                  return (
                    <li
                      key={item.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#526071] dark:text-[#94A3B8]">
                          <span className="font-medium">
                            {pickText(INBOX_KIND_LABELS[item.kind], locale)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatTimeLocalized(item.createdAt, locale)}
                          </span>
                          {item.workspaceId && targetWs && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{targetWs.name}</span>
                            </>
                          )}
                        </div>

                        {editingInboxId === item.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (editInboxTitle.trim()) {
                                updateInboxItem(item.id, {
                                  title: editInboxTitle.trim(),
                                  url: editInboxUrl.trim() || undefined,
                                });
                              }
                              setEditingInboxId(null);
                            }}
                            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                          >
                            <input
                              type="text"
                              value={editInboxTitle}
                              onChange={(e) => setEditInboxTitle(e.target.value)}
                              className="flex-1 px-2.5 py-1 rounded border border-[#1D4ED8] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
                            />
                            <input
                              type="text"
                              value={editInboxUrl}
                              onChange={(e) => setEditInboxUrl(e.target.value)}
                              placeholder={dict.organize.inboxUrlPlaceholder}
                              className="sm:w-56 px-2.5 py-1 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                            />
                            <button type="submit" className="text-xs font-medium text-[#1D4ED8] cursor-pointer">
                              {dict.common.save}
                            </button>
                          </form>
                        ) : (
                          <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                            {item.title}
                          </div>
                        )}

                        {item.body && (
                          <p className="text-xs text-[#526071] dark:text-[#94A3B8]">{item.body}</p>
                        )}
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] hover:underline break-all"
                          >
                            <span>{item.url}</span>
                            <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => promoteInboxToPlanner(item.id)}
                          className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 cursor-pointer"
                        >
                          {dict.organize.promoteToPlanner}
                        </button>
                        <button
                          type="button"
                          onClick={() => promoteInboxToDocument(item.id)}
                          className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 cursor-pointer"
                        >
                          {dict.organize.saveAsDocument}
                        </button>
                        {item.url && targetWs && (
                          <button
                            type="button"
                            onClick={() => promoteInboxToWorkspaceLink(item.id, targetWs.id)}
                            className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:border-[#1D4ED8]/50 cursor-pointer"
                          >
                            {dict.organize.saveToWorkspaceLinks}
                          </button>
                        )}
                        {item.url && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                addExternalSite({
                                  name: item.title,
                                  url: item.url!,
                                  kind: 'reference',
                                  description: item.body,
                                  workspaceId: item.workspaceId,
                                });
                                deleteInboxItem(item.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#1D4ED8]/40 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/5 cursor-pointer"
                            >
                              <Globe className="w-3 h-3" aria-hidden="true" />
                              <span>{dict.hub.saveToSites}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => promoteInboxToShortcut(item.id)}
                              className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:border-[#1D4ED8]/50 cursor-pointer"
                            >
                              {dict.organize.saveAsShortcut}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInboxId(item.id);
                            setEditInboxTitle(item.title);
                            setEditInboxUrl(item.url ?? '');
                          }}
                          className="px-2.5 py-1.5 text-xs text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                        >
                          {dict.common.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteInboxItem(item.id)}
                          aria-label={`${dict.common.delete} "${item.title}"`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#526071] hover:text-[#B91C1C] cursor-pointer"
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
        </div>
      )}

      {/* ================= DOCUMENTS ================= */}
      {tab === 'documents' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#526071] dark:text-[#94A3B8]">
            <span>{dict.organize.docsBoundaryNote}</span>
            <a
              href="https://manuscript.thiepn.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] dark:text-[#60A5FA] whitespace-nowrap hover:underline"
            >
              <span>Manuscript</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Document List */}
            <aside className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder={dict.organize.docsSearchPlaceholder}
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs text-[#111827] dark:text-[#F1F5F9]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowNewDocForm(true);
                    setDraftTitle('');
                    setDraftContent('');
                    setDraftTags([]);
                    setDraftWorkspaceId(
                      docWorkspaceFilter !== 'all' ? docWorkspaceFilter : state.activeWorkspaceId ?? ''
                    );
                    setDraftAppId('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.organize.newDocument}</span>
                </button>
              </div>

              {/* Reusable Templates Gallery Toggle & Drawer */}
              <div className="space-y-2">
                <button
                  type="button"
                  aria-expanded={showTemplatesPanel}
                  onClick={() => setShowTemplatesPanel((v) => !v)}
                  className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] hover:border-[#2563EB] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <LayoutTemplate className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                    <span>{prod.markdown.templatesBtn}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                    {builtInTemplates.length + customTemplates.length}
                  </span>
                </button>

                {showTemplatesPanel && (
                  <div className="rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] p-3 space-y-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                      {prod.markdown.templatesTitle}
                    </div>
                    {customTemplates.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                          {prod.markdown.customTemplates}
                        </div>
                        {customTemplates.map((tpl) => (
                          <div
                            key={tpl.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B]"
                          >
                            <button
                              type="button"
                              onClick={() => applyTemplateToNewDoc(tpl)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <div className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                {tpl.name}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteDocumentTemplate(tpl.id)}
                              aria-label={`${prod.markdown.deleteTemplate}: ${tpl.name}`}
                              className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                        {prod.markdown.builtInTemplates}
                      </div>
                      {builtInTemplates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplateToNewDoc(tpl)}
                          className="w-full text-left px-2.5 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] hover:border-[#2563EB] bg-[#F8F9FB] dark:bg-[#181E2B] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                            {tpl.name}
                          </div>
                          {tpl.description && (
                            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                              {tpl.description}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {activeWorkspaces.length > 0 && (
                <select
                  aria-label={dict.organize.docsWorkspaceLabel}
                  value={docWorkspaceFilter}
                  onChange={(e) => setDocWorkspaceFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs text-[#111827] dark:text-[#F1F5F9]"
                >
                  <option value="all">{dict.modes.scopeAllWorkspaces}</option>
                  {activeWorkspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              )}

              <div className="rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
                {filteredDocs.length === 0 ? (
                  <div className="p-6 text-center space-y-1.5">
                    <p className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                      {dict.organize.emptyDocsTitle}
                    </p>
                    <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                      {dict.organize.emptyDocsBody}
                    </p>
                  </div>
                ) : (
                  filteredDocs.map((doc) => {
                    const active = !showNewDocForm && selectedDoc?.id === doc.id;
                    const ws = doc.workspaceId
                      ? state.workspaces.find((w) => w.id === doc.workspaceId)
                      : undefined;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setShowNewDocForm(false);
                          setActiveDocumentId(doc.id);
                        }}
                        className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10'
                            : 'hover:bg-[#F8F9FB] dark:hover:bg-[#181E2B]'
                        }`}
                      >
                        <div className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                          {doc.title}
                        </div>
                        <div className="text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5 font-mono tabular-nums truncate">
                          {doc.revisions.length} rev · {formatTimeLocalized(doc.updatedAt, locale)}
                          {ws ? ` · ${ws.name}` : ''}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Editor & Revision Panel */}
            <div className="lg:col-span-8">
              {showNewDocForm || !selectedDoc ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!draftTitle.trim()) return;
                    createDocument({
                      title: draftTitle,
                      content: draftContent,
                      tags: draftTags.length > 0 ? draftTags : undefined,
                      workspaceId: draftWorkspaceId || undefined,
                      associatedAppId: draftAppId || undefined,
                    });
                    if (typeof window !== 'undefined') {
                      clearDocumentDraft(NEW_DOC_DRAFT_ID, browserStorage());
                    }
                    setDraftTitle('');
                    setDraftContent('');
                    setDraftTags([]);
                    setRestoredDraftForId(null);
                    setShowNewDocForm(false);
                  }}
                  className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      {dict.organize.newDocument}
                    </h2>
                    <div className="inline-flex items-center p-0.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F1F3F6] dark:bg-[#181E2B]">
                      {(['write', 'split', 'preview'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDocEditorMode(m)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                            docEditorMode === m
                              ? 'bg-white dark:bg-[#121620] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs'
                              : 'text-[#526071] dark:text-[#94A3B8]'
                          }`}
                        >
                          {m === 'write'
                            ? prod.markdown.modeWrite
                            : m === 'split'
                            ? prod.markdown.modeSplit
                            : prod.markdown.modePreview}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder={dict.organize.docTitlePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm font-medium text-[#111827] dark:text-[#F1F5F9]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <select
                      aria-label={dict.organize.docsWorkspaceLabel}
                      value={draftWorkspaceId}
                      onChange={(e) => setDraftWorkspaceId(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                    >
                      <option value="">{dict.organize.noWorkspace}</option>
                      {activeWorkspaces.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={dict.organize.docsAppLabel}
                      value={draftAppId}
                      onChange={(e) => setDraftAppId(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                    >
                      <option value="">{dict.organize.noLinkedApp}</option>
                      {publicApps.map((app) => (
                        <option key={app.id} value={app.id}>
                          {app.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {/* Formatting toolbar */}
                  {docEditorMode !== 'preview' && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {[
                        { label: prod.markdown.toolbarH2, snippet: '## ' },
                        { label: prod.markdown.toolbarBold, snippet: '**bold**' },
                        { label: prod.markdown.toolbarItalic, snippet: '*italic*' },
                        { label: prod.markdown.toolbarChecklist, snippet: '- [ ] ' },
                        { label: prod.markdown.toolbarCode, snippet: '`code`' },
                        { label: prod.markdown.toolbarQuote, snippet: '> ' },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={() => appendMarkdownSnippet(btn.snippet)}
                          className="px-2 py-1 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div
                    className={
                      docEditorMode === 'split' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''
                    }
                  >
                    {docEditorMode !== 'preview' && (
                      <textarea
                        rows={10}
                        value={draftContent}
                        onChange={(e) => setDraftContent(e.target.value)}
                        placeholder={dict.organize.docContentPlaceholder}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm font-mono leading-relaxed text-[#111827] dark:text-[#F1F5F9]"
                      />
                    )}
                    {docEditorMode !== 'write' && (
                      <div className="rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB]/60 dark:bg-[#0D1117]/60 p-4 min-h-[240px] overflow-y-auto">
                        <MarkdownPreview
                          content={draftContent}
                          emptyLabel={prod.markdown.previewEmpty}
                          onToggleCheckbox={(lineIdx) =>
                            setDraftContent((prev) => toggleMarkdownCheckboxLine(prev, lineIdx))
                          }
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
                    >
                      {dict.common.save}
                    </button>
                    {selectedDoc && (
                      <button
                        type="button"
                        onClick={() => setShowNewDocForm(false)}
                        className="px-3 py-2.5 text-xs text-[#526071] cursor-pointer"
                      >
                        {dict.common.cancel}
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526071] dark:text-[#94A3B8]">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span>
                        {dict.organize.docsOwnerScopeLabel}: {selectedDoc.ownerScope}
                      </span>
                      {hasUnsavedDocChanges && (
                        <>
                          <span className="font-medium text-[#B45309] dark:text-[#FBBF24]">
                            ·{' '}
                            {restoredDraftForId === selectedDoc.id
                              ? dict.hub.draftRestoredBadge
                              : `${dict.organize.docsUnsavedChanges} (${dict.hub.draftAutoSavedNote})`}
                          </span>
                          <button
                            type="button"
                            onClick={handleDiscardDraft}
                            className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                          >
                            {dict.hub.discardDraft}
                          </button>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          saveDocumentTemplate({
                            name: draftTitle.trim() || selectedDoc.title,
                            content: draftContent,
                            tags: selectedDoc.tags,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] hover:border-[#2563EB] text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                        <span>{prod.markdown.saveAsTemplate}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadFile(
                            `${selectedDoc.title.toLowerCase().replace(/\s+/g, '-')}.md`,
                            `# ${selectedDoc.title}\n\n${selectedDoc.content}`,
                            'text/markdown'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{dict.organize.exportMarkdown}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadFile(
                            `${selectedDoc.title.toLowerCase().replace(/\s+/g, '-')}.json`,
                            JSON.stringify(selectedDoc, null, 2),
                            'application/json'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{dict.organize.exportJson}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDocument(selectedDoc.id)}
                        aria-label={`${dict.common.delete} "${selectedDoc.title}"`}
                        className="p-1.5 text-[#526071] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    aria-label={dict.organize.docTitlePlaceholder}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full font-display text-xl font-semibold px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <select
                      aria-label={dict.organize.docsWorkspaceLabel}
                      value={draftWorkspaceId}
                      onChange={(e) => setDraftWorkspaceId(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                    >
                      <option value="">{dict.organize.noWorkspace}</option>
                      {activeWorkspaces.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={dict.organize.docsAppLabel}
                        value={draftAppId}
                        onChange={(e) => setDraftAppId(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[#111827] dark:text-[#F1F5F9]"
                      >
                        <option value="">{dict.organize.noLinkedApp}</option>
                        {publicApps.map((app) => (
                          <option key={app.id} value={app.id}>
                            {app.name}
                          </option>
                        ))}
                      </select>
                      {draftAppId && getAppById(draftAppId) && (
                        <a
                          href={getAppById(draftAppId)!.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => launchApp(getAppById(draftAppId)!)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-[#1D4ED8] dark:text-[#60A5FA] whitespace-nowrap"
                        >
                          <span>{dict.common.open}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Markdown Mode Switcher & Formatting Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {docEditorMode !== 'preview' &&
                        [
                          { label: prod.markdown.toolbarH2, snippet: '## ' },
                          { label: prod.markdown.toolbarBold, snippet: '**bold**' },
                          { label: prod.markdown.toolbarItalic, snippet: '*italic*' },
                          { label: prod.markdown.toolbarChecklist, snippet: '- [ ] ' },
                          { label: prod.markdown.toolbarCode, snippet: '`code`' },
                          { label: prod.markdown.toolbarQuote, snippet: '> ' },
                        ].map((btn) => (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => appendMarkdownSnippet(btn.snippet)}
                            className="px-2 py-1 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                    </div>

                    <div className="inline-flex items-center p-0.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F1F3F6] dark:bg-[#181E2B]">
                      {(['write', 'split', 'preview'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDocEditorMode(m)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                            docEditorMode === m
                              ? 'bg-white dark:bg-[#121620] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs'
                              : 'text-[#526071] dark:text-[#94A3B8]'
                          }`}
                        >
                          {m === 'write'
                            ? prod.markdown.modeWrite
                            : m === 'split'
                            ? prod.markdown.modeSplit
                            : prod.markdown.modePreview}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className={
                      docEditorMode === 'split' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''
                    }
                  >
                    {docEditorMode !== 'preview' && (
                      <textarea
                        rows={10}
                        aria-label={dict.organize.docContentPlaceholder}
                        value={draftContent}
                        onChange={(e) => setDraftContent(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm font-mono leading-relaxed text-[#111827] dark:text-[#F1F5F9]"
                      />
                    )}
                    {docEditorMode !== 'write' && (
                      <div className="rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB]/60 dark:bg-[#0D1117]/60 p-4 min-h-[240px] overflow-y-auto">
                        <MarkdownPreview
                          content={draftContent}
                          emptyLabel={prod.markdown.previewEmpty}
                          onToggleCheckbox={(lineIdx) =>
                            setDraftContent((prev) => toggleMarkdownCheckboxLine(prev, lineIdx))
                          }
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        saveDocumentRevision(selectedDoc.id, draftTitle, draftContent, undefined, {
                          workspaceId: draftWorkspaceId || undefined,
                          associatedAppId: draftAppId || undefined,
                        });
                        if (typeof window !== 'undefined') {
                          clearDocumentDraft(selectedDoc.id, browserStorage());
                        }
                        setRestoredDraftForId(null);
                      }}
                      className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                    >
                      {dict.organize.saveRevision}
                    </button>
                    <span className="text-xs font-mono text-[#526071] dark:text-[#94A3B8] tabular-nums">
                      {selectedDoc.revisions.length} {dict.organize.revisions}
                    </span>
                  </div>

                  {/* Revision History List */}
                  <div className="pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2.5">
                    <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <History className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.organize.revisions}</span>
                    </h3>
                    <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border border-[#E2E6ED] dark:border-[#242C3D] rounded-lg">
                      {selectedDoc.revisions.map((rev, idx) => (
                        <li
                          key={rev.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                              {rev.title} · {rev.summary}
                            </div>
                            <div className="font-mono text-[11px] text-[#526071] dark:text-[#94A3B8] tabular-nums">
                              {formatTimeLocalized(rev.timestamp, locale)}
                            </div>
                          </div>
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => restoreDocRevision(selectedDoc.id, rev.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline shrink-0 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              <span>{dict.organize.restoreRevision}</span>
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= FLOWS ================= */}
      {tab === 'flows' && (
        <div className="space-y-6">
          {/* Interactive Active Flow Checklist Runner */}
          {runningFlow && activeFlowRunner && (
            <section
              aria-label={dict.organize.activeFlowRunnerTitle}
              className="p-6 rounded-xl bg-white dark:bg-[#121620] border-2 border-[#1D4ED8]/60 dark:border-[#3B82F6]/60 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                    <span>{dict.organize.activeFlowRunnerTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeFlowRunner.completedStepIds.length} / {runningFlow.steps.length}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    {runningFlow.localizedName
                      ? pickText(runningFlow.localizedName, locale)
                      : runningFlow.name}
                  </h2>
                  <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                    {dict.organize.activeFlowRunnerHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeFlowRunner}
                  className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.organize.closeRunner}</span>
                </button>
              </div>

              <ol className="space-y-2">
                {runningFlow.steps.map((step, idx) => {
                  const done = activeFlowRunner.completedStepIds.includes(step.id);
                  const stepLabel = step.localizedLabel
                    ? pickText(step.localizedLabel, locale)
                    : step.label;
                  return (
                    <li
                      key={step.id}
                      className={`flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-lg border text-xs transition-colors ${
                        done
                          ? 'bg-[#15803D]/5 border-[#15803D]/30'
                          : 'bg-[#F8F9FB] dark:bg-[#181E2B] border-[#E2E6ED] dark:border-[#242C3D]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleFlowRunnerStep(step.id)}
                        aria-label={`${dict.organize.markStepDone}: ${stepLabel}`}
                        aria-pressed={done}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#526071] shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`font-medium truncate ${
                            done
                              ? 'line-through text-[#526071]'
                              : 'text-[#111827] dark:text-[#F1F5F9]'
                          }`}
                        >
                          <span className="font-mono text-[#526071] mr-2">0{idx + 1}.</span>
                          {stepLabel}
                        </span>
                      </button>

                      {step.url ? (
                        <a
                          href={step.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            const app = step.appId ? getAppById(step.appId) : undefined;
                            if (app) launchApp(app);
                            if (!done) toggleFlowRunnerStep(step.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1D4ED8] text-white font-medium hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                        >
                          <span>{dict.common.open}</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : step.route ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!done) toggleFlowRunnerStep(step.id);
                            navigate(step.route!);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E6ED] dark:border-[#242C3D] text-[#1D4ED8] dark:text-[#60A5FA] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>{dict.common.open}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowNewFlow((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{dict.organize.createFlow}</span>
            </button>
          </div>

          {showNewFlow && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!flowName.trim() || (flowApps.length === 0 && flowDeepLinks.length === 0)) return;
                const customSteps = [
                  ...flowApps
                    .map((id) => getAppById(id))
                    .filter((a): a is NonNullable<typeof a> => Boolean(a))
                    .map((a) => ({
                      kind: 'app' as const,
                      label: a.name,
                      appId: a.id,
                      url: a.url,
                    })),
                  ...flowDeepLinks.map((dl) => ({
                    kind: 'deeplink' as const,
                    label: dl.label,
                    appId: dl.appId,
                    url: dl.url,
                  })),
                ];
                createFlow(
                  flowName,
                  flowDesc,
                  flowApps,
                  flowWorkspaceId || undefined,
                  customSteps
                );
                setFlowName('');
                setFlowDesc('');
                setFlowWorkspaceId('');
                setFlowApps(['notes', 'manuscript']);
                setFlowDeepLinks([]);
                setShowNewFlow(false);
              }}
              className="p-5 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={flowName}
                  onChange={(e) => setFlowName(e.target.value)}
                  placeholder={dict.organize.flowNamePlaceholder}
                  className="px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
                />
                <select
                  aria-label={dict.organize.docsWorkspaceLabel}
                  value={flowWorkspaceId}
                  onChange={(e) => setFlowWorkspaceId(e.target.value)}
                  className="px-3 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
                >
                  <option value="">{dict.organize.noWorkspace}</option>
                  {activeWorkspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={flowDesc}
                onChange={(e) => setFlowDesc(e.target.value)}
                placeholder={dict.organize.flowDescPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
              />
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                  {dict.organize.flowPickAppsOrLinks}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {publicApps.map((app) => {
                    const picked = flowApps.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() =>
                          setFlowApps((prev) =>
                            picked ? prev.filter((id) => id !== app.id) : [...prev, app.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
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
                {/* Optional Deep-Link Steps for picked apps */}
                {flowApps.some((id) => (getAppById(id)?.deepLinks.length ?? 0) > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {flowApps.flatMap((id) => {
                      const app = getAppById(id);
                      if (!app) return [];
                      return app.deepLinks.map((dl) => {
                        const key = `${app.id}:${dl.path}`;
                        const active = flowDeepLinks.some((item) => item.key === key);
                        const fullLabel = `${app.name}: ${pickText(dl.label, locale)}`;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              setFlowDeepLinks((prev) =>
                                active
                                  ? prev.filter((item) => item.key !== key)
                                  : [
                                      ...prev,
                                      {
                                        key,
                                        appId: app.id,
                                        label: fullLabel,
                                        url: `${app.url}${dl.path}`,
                                      },
                                    ]
                              )
                            }
                            className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                              active
                                ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                                : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#526071]'
                            }`}
                          >
                            + {fullLabel}
                          </button>
                        );
                      });
                    })}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
                >
                  {dict.common.save}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewFlow(false)}
                  className="px-3 py-2 text-xs text-[#526071] cursor-pointer"
                >
                  {dict.common.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {allFlows.map((flow) => {
              const title = flow.localizedName
                ? pickText(flow.localizedName, locale)
                : flow.name;
              const desc = flow.localizedDescription
                ? pickText(flow.localizedDescription, locale)
                : flow.description;
              return (
                <article
                  key={flow.id}
                  className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#526071] dark:text-[#94A3B8]">
                      <span>
                        {flow.builtIn ? dict.organize.builtInLabel : dict.organize.customLabel}
                      </span>
                      <span className="font-mono tabular-nums">
                        {flow.steps.length} {dict.organize.stepsLabel}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      {title}
                    </h2>
                    <p className="text-sm text-[#526071] dark:text-[#94A3B8]">{desc}</p>

                    <ol className="pt-3 space-y-2">
                      {flow.steps.map((step, idx) => {
                        const stepLabel = step.localizedLabel
                          ? pickText(step.localizedLabel, locale)
                          : step.label;
                        return (
                          <li
                            key={step.id}
                            className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-[#F8F9FB] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] text-xs"
                          >
                            <span className="font-medium text-[#111827] dark:text-[#F1F5F9]">
                              <span className="font-mono text-[#526071] mr-2">0{idx + 1}.</span>
                              {stepLabel}
                            </span>
                            {step.url ? (
                              <a
                                href={step.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  const app = step.appId ? getAppById(step.appId) : undefined;
                                  if (app) launchApp(app);
                                }}
                                className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline shrink-0"
                              >
                                <span>{dict.common.open}</span>
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                              </a>
                            ) : step.route ? (
                              <button
                                type="button"
                                onClick={() => navigate(step.route!)}
                                className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline shrink-0 cursor-pointer"
                              >
                                <span>{dict.common.open}</span>
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            ) : null}
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                    <button
                      type="button"
                      onClick={() => startFlowRunner(flow)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.organize.runFlow}</span>
                    </button>
                    {!flow.builtIn && (
                      <button
                        type="button"
                        onClick={() => deleteFlow(flow.id)}
                        aria-label={`${dict.common.delete} "${title}"`}
                        className="text-xs text-[#526071] hover:text-[#B91C1C] cursor-pointer"
                      >
                        {dict.common.delete}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
