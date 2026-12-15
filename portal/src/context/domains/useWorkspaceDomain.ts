import { manualChange } from '../../studio/model';
import { workspaceScope } from '../../utils/continuity';
import { withContext } from '../../utils/store';
import { browserStorage } from '../../utils/browserStorage';
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { getPublicApps } from '../../data/registry';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import { pickText, type Dictionary } from '../../i18n/translations';
import type {
  DocumentTemplate,
  FlowDefinition,
  HubPreferences,
  HubState,
  InboxItemKind,
  Locale,
  WorkspacePurpose,
  WorkspaceTemplate,
} from '../../types/hub';
import { clearDocumentDraft } from '../../utils/drafts';
import {
  getTodayIsoDate,
} from '../../utils/intelligence';
import {
  addWorkspaceLink,
  createCustomFlowRecord,
  createDefaultPreferences,
  createId,
  createInboxItemRecord,
  createLocalDocumentRecord,
  createPlannerTaskRecord,
  createWorkspaceRecord,
  promoteInboxItemToShortcut,
  promoteInboxItemToTask,
  promoteInboxItemToWorkspaceLink,
  recordActivity,
  reorderList,
  restoreDocumentRevision,
  toggleInList,
  updateDocumentWithRevision,
} from '../../utils/store';
import { validateHubBackupJson } from '../../utils/validation';

export interface ActiveFlowRunnerState {
  flowId: string;
  completedStepIds: string[];
}

interface UseWorkspaceDomainParams {
  state: HubState;
  setState: Dispatch<SetStateAction<HubState>>;
  locale: Locale;
  dict: Dictionary;
  navigate: (path: string) => void;
  showToast: (message: string, onUndo?: () => void) => void;
  setActiveDocumentId: Dispatch<SetStateAction<string | null>>;
  setActiveFlowRunner: Dispatch<SetStateAction<ActiveFlowRunnerState | null>>;
}

export function useWorkspaceDomain({
  state,
  setState,
  locale,
  dict,
  navigate,
  showToast,
  setActiveDocumentId,
  setActiveFlowRunner,
}: UseWorkspaceDomainParams) {
  const createWorkspace = useCallback(
    (name: string, purpose: WorkspacePurpose, description: string, appIds: string[] = []) => {
      const ws = createWorkspaceRecord(name, purpose, description, appIds);
      setState((prev) =>
        recordActivity(
          withContext({...prev, workspaces: [ws, ...prev.workspaces]}, 'ws:' + ws.id),
          {
            kind: 'workspace_visit',
            title: ws.name,
            subtitle: ws.purpose,
            workspaceId: ws.id,
            targetRoute: `/workspaces/${ws.id}`,
          }
        )
      );
      showToast(`${dict.toasts.workspaceCreated}: "${ws.name}"`);
      return ws.id;
    },
    [dict.toasts.workspaceCreated, setState, showToast]
  );

  const createWorkspaceFromTemplate = useCallback(
    (template: WorkspaceTemplate) => {
      const ws = createWorkspaceRecord(
        pickText(template.name, locale),
        template.purpose,
        pickText(template.description, locale),
        template.appIds
      );
      const todayIso = getTodayIsoDate();
      const starterTasks = template.starterTasks.map((text, idx) =>
        createPlannerTaskRecord({
          title: pickText(text, locale),
          priority: idx === 0 ? 'high' : 'medium',
          dueDate: todayIso,
          workspaceId: ws.id,
          appId: template.appIds[idx] ?? template.appIds[0],
        })
      );
      setState((prev) =>
        recordActivity(
          {
            ...withContext({...prev, workspaces:[ws,...prev.workspaces]}, 'ws:' + ws.id),
            plannerTasks: [...starterTasks, ...prev.plannerTasks],
          },
          {
            kind: 'workspace_visit',
            title: ws.name,
            subtitle: ws.purpose,
            workspaceId: ws.id,
            targetRoute: `/workspaces/${ws.id}`,
          }
        )
      );
      showToast(`${dict.toasts.workspaceCreated}: "${ws.name}"`);
      return ws.id;
    },
    [dict.toasts.workspaceCreated, locale, setState, showToast]
  );

  const updateWorkspace = useCallback(
    (
      id: string,
      patch: { name?: string; purpose?: WorkspacePurpose; description?: string; appIds?: string[] }
    ) => {
      setState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((ws) =>
          ws.id === id
            ? {
                ...ws,
                ...patch,
                updatedAt: new Date().toISOString(),
              }
            : ws
        ),
      }));
    },
    [setState]
  );

  const addLinkToWorkspace = useCallback(
    (workspaceId: string, label: string, url: string) => {
      if (!label.trim() || !url.trim()) return;
      setState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((ws) =>
          ws.id === workspaceId ? addWorkspaceLink(ws, label, url) : ws
        ),
      }));
    },
    [setState]
  );

  const removeLinkFromWorkspace = useCallback(
    (workspaceId: string, linkId: string) => {
      setState((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((ws) =>
          ws.id === workspaceId
            ? { ...ws, links: ws.links.filter((l) => l.id !== linkId), updatedAt: new Date().toISOString() }
            : ws
        ),
      }));
    },
    [setState]
  );

  const archiveWorkspace = useCallback(
    (id: string) => {
      const target = state.workspaces.find((w) => w.id === id);
      setState((prev) => {
        const nextWorkspaces = prev.workspaces.map((w) =>
          w.id === id ? { ...w, archived: true, updatedAt: new Date().toISOString() } : w
        );
        const nextActive =
          prev.activeWorkspaceId === id
            ? nextWorkspaces.find((w) => !w.archived)?.id ?? null
            : prev.activeWorkspaceId;
        const next = {...prev, workspaces: nextWorkspaces};
        return prev.activeWorkspaceId === id || prev.preferences.portal?.activeContextId === 'ws:' + id
          ? withContext(next, nextActive ? 'ws:' + nextActive : null) : next;
      });
      if (target) {
        showToast(`${dict.toasts.workspaceArchived}: "${target.name}"`, () => {
          setState((curr) => ({
            ...curr,
            workspaces: curr.workspaces.map((w) => (w.id === id ? { ...w, archived: false } : w)),
          }));
        });
      }
    },
    [dict.toasts.workspaceArchived, setState, showToast, state.workspaces]
  );

  const restoreWorkspace = useCallback(
    (id: string) => {
      setState((prev) => withContext({
        ...prev,
        workspaces: prev.workspaces.map((w) =>
          w.id === id ? { ...w, archived: false, updatedAt: new Date().toISOString() } : w
        ),
      }, 'ws:' + id));
    },
    [setState]
  );

  const reorderWorkspaces = useCallback(
    (fromIndex: number, toIndex: number) => {
      setState((prev) => ({
        ...prev,
        workspaces: reorderList(prev.workspaces, fromIndex, toIndex),
      }));
    },
    [setState]
  );

  const selectWorkspace = useCallback(
    (id: string | null) => {
      setState((prev) => {
        const ws = prev.workspaces.find((w) => w.id === id);
        const updated = withContext(prev, id ? 'ws:' + id : null);
        if (!ws) return updated;
        return recordActivity(updated, {
          kind: 'workspace_visit',
          title: ws.name,
          subtitle: ws.purpose,
          workspaceId: ws.id,
          targetRoute: `/workspaces/${ws.id}`,
        });
      });
    },
    [setState]
  );

  const exportWorkspaceJson = useCallback(
    async (workspaceId: string) => {
      const {exportSingleWorkspaceBundle} = await import('../../utils/workspaceBundle');
      const bundle = exportSingleWorkspaceBundle(state, workspaceId);
      return bundle ? JSON.stringify(bundle, null, 2) : null;
    },
    [state]
  );

  const importWorkspaceJson = useCallback(
    async (raw: string): Promise<{ ok: boolean; error?: string; workspaceId?: string }> => {
      const {parseWorkspaceBundle,mergeImportedWorkspaceBundle} = await import('../../utils/workspaceBundle');
      const parsed = parseWorkspaceBundle(raw);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      const newWorkspaceId = createId('ws');
      setState(prev => withContext(
        mergeImportedWorkspaceBundle(prev, parsed.bundle, newWorkspaceId).nextState,
        'ws:' + newWorkspaceId
      ));
      showToast(`${dict.toasts.workspaceImported}: "${parsed.bundle.workspace.name}"`);
      return { ok: true, workspaceId: newWorkspaceId };
    },
    [dict.toasts.workspaceImported, setState, showToast]
  );

  const captureToInbox = useCallback(
    (params: {
      kind: InboxItemKind;
      title: string;
      body?: string;
      url?: string;
      workspaceId?: string;
      appId?: string;
    }) => {
      if (!params.title.trim()) return;
      const item = createInboxItemRecord(params);
      setState((prev) => ({
        ...prev,
        inboxItems: [item, ...prev.inboxItems],
      }));
      showToast(`${dict.toasts.capturedInbox}: "${item.title}"`);
    },
    [dict.toasts.capturedInbox, setState, showToast]
  );

  const updateInboxItem = useCallback(
    (
      id: string,
      patch: { title?: string; body?: string; url?: string; workspaceId?: string; appId?: string }
    ) => {
      setState((prev) => ({
        ...prev,
        inboxItems: prev.inboxItems.map((i) =>
          i.id === id ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i
        ),
      }));
    },
    [setState]
  );

  const deleteInboxItem = useCallback(
    (id: string) => {
      const removed = state.inboxItems.find((i) => i.id === id);
      setState((prev) => ({
        ...prev,
        inboxItems: prev.inboxItems.filter((i) => i.id !== id),
      }));
      if (removed) {
        showToast(`${dict.toasts.inboxRemoved}: "${removed.title}"`, () => {
          setState((curr) => ({ ...curr, inboxItems: [removed, ...curr.inboxItems] }));
        });
      }
    },
    [dict.toasts.inboxRemoved, setState, showToast, state.inboxItems]
  );

  const promoteInboxToPlanner = useCallback(
    (id: string) => {
      setState((prev) => promoteInboxItemToTask(prev, id));
      showToast(dict.toasts.movedToPlanner);
    },
    [dict.toasts.movedToPlanner, setState, showToast]
  );

  const promoteInboxToDocument = useCallback(
    (id: string) => {
      const item = state.inboxItems.find((i) => i.id === id);
      if (!item) return;
      const doc = createLocalDocumentRecord({
        title: item.title,
        content: [item.body, item.url].filter(Boolean).join('\n\n'),
        tags: [item.kind],
        workspaceId: item.workspaceId,
        associatedAppId: item.appId,
      });
      setState((prev) =>
        recordActivity(
          {
            ...prev,
            localDocuments: [doc, ...prev.localDocuments],
            inboxItems: prev.inboxItems.filter((i) => i.id !== id),
          },
          {
            kind: 'resource_open',
            title: doc.title,
            subtitle: 'Local Hub Document',
            targetRoute: '/documents',
            workspaceId: doc.workspaceId,
          }
        )
      );
      setActiveDocumentId(doc.id);
      showToast(dict.toasts.savedToDocs);
    },
    [dict.toasts.savedToDocs, setActiveDocumentId, setState, showToast, state.inboxItems]
  );

  const promoteInboxToWorkspaceLink = useCallback(
    (id: string, workspaceId: string) => {
      setState((prev) => promoteInboxItemToWorkspaceLink(prev, id, workspaceId));
      showToast(dict.toasts.savedToWorkspace);
    },
    [dict.toasts.savedToWorkspace, setState, showToast]
  );

  const promoteInboxToShortcut = useCallback(
    (id: string) => {
      setState((prev) => promoteInboxItemToShortcut(prev, id));
      showToast(dict.toasts.savedToShortcuts);
    },
    [dict.toasts.savedToShortcuts, setState, showToast]
  );

  const createDocument = useCallback(
    (params: {
      title: string;
      content: string;
      tags?: string[];
      workspaceId?: string;
      associatedAppId?: string;
    }) => {
      const doc = createLocalDocumentRecord(params);
      setState((prev) =>
        recordActivity(
          {
            ...prev,
            localDocuments: [doc, ...prev.localDocuments],
          },
          {
            kind: 'resource_open',
            title: doc.title,
            subtitle: 'Local Hub Document',
            targetRoute: '/documents',
            workspaceId: doc.workspaceId,
          }
        )
      );
      setActiveDocumentId(doc.id);
      showToast(`${dict.toasts.docCreated}: "${doc.title}"`);
      return doc.id;
    },
    [dict.toasts.docCreated, setActiveDocumentId, setState, showToast]
  );

  const saveDocumentRevision = useCallback(
    (
      id: string,
      title: string,
      content: string,
      note?: string,
      metaPatch?: { workspaceId?: string; associatedAppId?: string; tags?: string[] }
    ) => {
      setState((prev) => {
        const updatedDocs = prev.localDocuments.map((d) =>
          d.id === id ? updateDocumentWithRevision(d, title, content, note, metaPatch) : d
        );
        const updated = updatedDocs.find((d) => d.id === id);
        return updated
          ? recordActivity(
              { ...prev, localDocuments: updatedDocs },
              {
                kind: 'resource_open',
                title: updated.title,
                subtitle: `rev ${updated.revisions.length}`,
                targetRoute: '/documents',
                workspaceId: updated.workspaceId,
              }
            )
          : prev;
      });
      showToast(dict.toasts.docSaved);
    },
    [dict.toasts.docSaved, setState, showToast]
  );

  const restoreDocRevision = useCallback(
    (docId: string, revisionId: string) => {
      setState((prev) => ({
        ...prev,
        localDocuments: prev.localDocuments.map((d) =>
          d.id === docId ? restoreDocumentRevision(d, revisionId) : d
        ),
      }));
      showToast(dict.toasts.docRestored);
    },
    [dict.toasts.docRestored, setState, showToast]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      const removed = state.localDocuments.find((d) => d.id === id);
      setState((prev) => ({
        ...prev,
        localDocuments: prev.localDocuments.filter((d) => d.id !== id),
      }));
      if (removed) {
        showToast(`${dict.toasts.docDeleted}: "${removed.title}"`, () => {
          setState((curr) => ({ ...curr, localDocuments: [removed, ...curr.localDocuments] }));
        });
      }
      if (typeof window !== 'undefined') {
        clearDocumentDraft(id, browserStorage());
      }
      setActiveDocumentId((curr) => (curr === id ? null : curr));
    },
    [dict.toasts.docDeleted, setActiveDocumentId, setState, showToast, state.localDocuments]
  );

  const saveDocumentTemplate = useCallback(
    (params: {
      name: string;
      description?: string;
      content: string;
      tags?: string[];
    }): string | null => {
      const cleanName = params.name.trim().slice(0, 80);
      if (!cleanName) return null;
      const tpl: DocumentTemplate = {
        id: createId('tpl'),
        name: cleanName,
        description: params.description?.trim().slice(0, 140) || '',
        content: params.content,
        tags: params.tags ?? [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        documentTemplates: [tpl, ...(prev.documentTemplates ?? [])].slice(0, 30),
      }));
      showToast(PRODUCTIVITY_TRANSLATIONS[locale].markdown.templateSavedToast);
      return tpl.id;
    },
    [locale, setState, showToast]
  );

  const deleteDocumentTemplate = useCallback(
    (templateId: string) => {
      setState((prev) => ({
        ...prev,
        documentTemplates: (prev.documentTemplates ?? []).filter((t) => t.id !== templateId),
      }));
    },
    [setState]
  );

  const startFlowRunner = useCallback(
    (flow: FlowDefinition, options?: { stayOnPage?: boolean }) => {
      const displayName = flow.localizedName ? pickText(flow.localizedName, locale) : flow.name;
      setActiveFlowRunner({ flowId: flow.id, completedStepIds: [] });
      setState((prev) =>
        recordActivity(
          {
            ...prev,
            customFlows: prev.customFlows.map((f) =>
              f.id === flow.id ? { ...f, lastRunAt: new Date().toISOString() } : f
            ),
          },
          {
            kind: 'flow_run',
            title: displayName,
            subtitle: `${flow.steps.length} ${dict.organize.stepsLabel}`,
            targetRoute: '/flows',
            workspaceId: flow.workspaceId,
          }
        )
      );
      if (!options?.stayOnPage) {
        navigate('/flows');
      }
      showToast(`${dict.toasts.flowPrepared}: "${displayName}"`);
    },
    [dict.organize.stepsLabel, dict.toasts.flowPrepared, locale, navigate, setActiveFlowRunner, setState, showToast]
  );

  const toggleFlowRunnerStep = useCallback(
    (stepId: string) => {
      setActiveFlowRunner((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          completedStepIds: toggleInList(prev.completedStepIds, stepId),
        };
      });
    },
    [setActiveFlowRunner]
  );

  const closeFlowRunner = useCallback(() => setActiveFlowRunner(null), [setActiveFlowRunner]);

  const runFlow = useCallback(
    (flow: FlowDefinition) => {
      startFlowRunner(flow);
    },
    [startFlowRunner]
  );

  const createFlow = useCallback(
    (
      name: string,
      description: string,
      appIds: string[],
      workspaceId?: string,
      customSteps?: Array<{
        kind: 'app' | 'deeplink' | 'route' | 'link';
        label: string;
        appId?: string;
        url?: string;
        route?: string;
      }>
    ) => {
      if (!name.trim() || (appIds.length === 0 && (!customSteps || customSteps.length === 0))) {
        return;
      }
      const lookup: Record<string, { name: string; url: string }> = {};
      for (const app of getPublicApps()) {
        lookup[app.id] = { name: app.name, url: app.url };
      }
      const flow = createCustomFlowRecord({
        name,
        description,
        appIds,
        appLookup: lookup,
        workspaceId,
        customSteps,
      });
      setState((prev) => ({
        ...prev,
        customFlows: [flow, ...prev.customFlows],
      }));
      showToast(`${dict.toasts.flowCreated}: "${flow.name}"`);
    },
    [dict.toasts.flowCreated, setState, showToast]
  );

  const deleteFlow = useCallback(
    (flowId: string) => {
      setState((prev) => ({
        ...prev,
        customFlows: prev.customFlows.filter((f) => f.id !== flowId),
      }));
      setActiveFlowRunner((curr) => (curr?.flowId === flowId ? null : curr));
    },
    [setActiveFlowRunner, setState]
  );

  const updatePreferences = useCallback(
    (patch: Partial<HubPreferences>) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences,
          studio:manualChange(prev.preferences.studio,workspaceScope(prev),{mode:patch.theme,start:patch.defaultStartSurface ? 'inherit':undefined}),
          ...patch },
      }));
    },
    [setState]
  );

  const updateHomeVisibility = useCallback(
    (patch: Partial<HubPreferences['homeVisibility']>) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          homeVisibility: { ...prev.preferences.homeVisibility, ...patch },
        },
      }));
    },
    [setState]
  );

  const clearHistory = useCallback(() => {
    setState((prev) => ({ ...prev, activityHistory: [], recentSearches: [] }));
    showToast(dict.toasts.historyCleared);
  }, [dict.toasts.historyCleared, setState, showToast]);

  const addRecentSearch = useCallback(
    (term: string) => {
      const clean = term.trim();
      if (clean.length < 2) return;
      setState((prev) => ({
        ...prev,
        recentSearches: [clean, ...prev.recentSearches.filter((s) => s !== clean)].slice(0, 8),
      }));
    },
    [setState]
  );

  const exportBackupJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importBackupJson = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      const validated = validateHubBackupJson(raw);
      if (!validated.ok) {
        return { ok: false, error: validated.error };
      }
      setState(validated.state);
      showToast(dict.toasts.backupImported);
      return { ok: true };
    },
    [dict.toasts.backupImported, setState, showToast]
  );

  const resetPreferences = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: createDefaultPreferences(),
    }));
    showToast(dict.toasts.prefsReset);
  }, [dict.toasts.prefsReset, setState, showToast]);

  return {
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
    captureToInbox,
    updateInboxItem,
    deleteInboxItem,
    promoteInboxToPlanner,
    promoteInboxToDocument,
    promoteInboxToWorkspaceLink,
    promoteInboxToShortcut,
    createDocument,
    saveDocumentRevision,
    restoreDocRevision,
    deleteDocument,
    saveDocumentTemplate,
    deleteDocumentTemplate,
    startFlowRunner,
    toggleFlowRunnerStep,
    closeFlowRunner,
    runFlow,
    createFlow,
    deleteFlow,
    updatePreferences,
    updateHomeVisibility,
    clearHistory,
    addRecentSearch,
    exportBackupJson,
    importBackupJson,
    resetPreferences,
  };
}
