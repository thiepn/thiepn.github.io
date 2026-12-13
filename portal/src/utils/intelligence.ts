import { BUILT_IN_FLOWS, getAppById } from '../data/registry';
import type {
  AppDefinition,
  FlowDefinition,
  HubState,
  LocalDocument,
  PlannerTask,
  PortableWorkspaceBundle,
  TaskRecurrence,
  Workspace,
} from '../types/hub';
import { createId } from './store';
import { validateWorkspaceBundleJson } from './validation';

export function getTodayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes the next YYYY-MM-DD due date for a recurring task.
 * Advances from the later of (current dueDate, todayIso) so overdue recurring tasks
 * schedule forward cleanly instead of piling up in the past.
 */
export function computeNextRecurrenceDate(
  currentDueDate: string | undefined,
  recurrence: TaskRecurrence,
  todayIso: string = getTodayIsoDate()
): string | undefined {
  if (recurrence === 'none') return undefined;
  const anchorIso =
    currentDueDate && currentDueDate >= todayIso ? currentDueDate : todayIso;
  const [y, m, d] = anchorIso.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  const date = new Date(Date.UTC(y, m - 1, d));

  if (recurrence === 'daily') {
    date.setUTCDate(date.getUTCDate() + 1);
  } else if (recurrence === 'weekly') {
    date.setUTCDate(date.getUTCDate() + 7);
  } else if (recurrence === 'weekdays') {
    do {
      date.setUTCDate(date.getUTCDate() + 1);
    } while (date.getUTCDay() === 0 || date.getUTCDay() === 6);
  }

  return date.toISOString().slice(0, 10);
}

export interface ResurfaceItem {
  id: string;
  kind: 'paused_focus' | 'overdue_task' | 'due_today' | 'inbox_triage' | 'recent_doc';
  title: string;
  meta: string;
  route: string;
  taskId?: string;
  documentId?: string;
  appId?: string;
  workspaceId?: string;
}

/**
 * Deterministic local resurfacing engine.
 * Surfaces only genuine unfinished work present in the user's local state.
 */
export function computeResurfaceItems(
  state: HubState,
  todayIso: string = getTodayIsoDate()
): ResurfaceItem[] {
  const items: ResurfaceItem[] = [];

  // 1. Paused or active Focus session with remaining time
  const focus = state.focusSession;
  const fullSeconds = focus.durationMinutes * 60;
  if (
    focus.isRunning ||
    (focus.remainingSeconds > 0 && focus.remainingSeconds < fullSeconds)
  ) {
    const minsLeft = Math.max(1, Math.ceil(focus.remainingSeconds / 60));
    items.push({
      id: 'resurface-focus',
      kind: 'paused_focus',
      title: focus.customGoal.trim() || 'Active Focus Session',
      meta: `${minsLeft}m`,
      route: '/focus',
      taskId: focus.activeTaskId,
      workspaceId: focus.activeWorkspaceId,
    });
  }

  // 2. Overdue open tasks
  const overdueTasks = state.plannerTasks
    .filter((t) => !t.completed && t.dueDate && t.dueDate < todayIso)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .slice(0, 2);

  for (const task of overdueTasks) {
    items.push({
      id: `resurface-overdue-${task.id}`,
      kind: 'overdue_task',
      title: task.title,
      meta: task.dueDate ?? '',
      route: '/planner',
      taskId: task.id,
      appId: task.appId,
      workspaceId: task.workspaceId,
    });
  }

  // 3. Tasks due today
  const dueTodayTasks = state.plannerTasks
    .filter((t) => !t.completed && t.dueDate === todayIso)
    .slice(0, 2);

  for (const task of dueTodayTasks) {
    items.push({
      id: `resurface-today-${task.id}`,
      kind: 'due_today',
      title: task.title,
      meta: todayIso,
      route: '/planner',
      taskId: task.id,
      appId: task.appId,
      workspaceId: task.workspaceId,
    });
  }

  // 4. Unprocessed Inbox items waiting for triage
  if (state.inboxItems.length > 0) {
    items.push({
      id: 'resurface-inbox',
      kind: 'inbox_triage',
      title: state.inboxItems[0].title,
      meta: String(state.inboxItems.length),
      route: '/inbox',
    });
  }

  // 5. Most recently edited local document
  if (state.localDocuments.length > 0) {
    const latestDoc = [...state.localDocuments].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    )[0];
    items.push({
      id: `resurface-doc-${latestDoc.id}`,
      kind: 'recent_doc',
      title: latestDoc.title,
      meta: `${latestDoc.revisions.length} rev`,
      route: '/documents',
      documentId: latestDoc.id,
      workspaceId: latestDoc.workspaceId,
    });
  }

  return items.slice(0, 5);
}

export interface ContextualRecommendation {
  apps: Array<{ app: AppDefinition; basedOnAppName: string }>;
  flow: FlowDefinition | null;
}

/**
 * Derives complementary app and workflow suggestions strictly from local signals
 * (pinned apps, active workspace apps, and recent app launches).
 * Returns empty when the user has no local usage signals.
 */
export function computeContextualRecommendations(
  state: HubState
): ContextualRecommendation {
  const signalAppIds = new Set<string>();
  for (const id of state.pinnedAppIds) signalAppIds.add(id);
  for (const id of state.favoriteAppIds) signalAppIds.add(id);
  for (const ws of state.workspaces.filter((w) => !w.archived)) {
    for (const id of ws.appIds) signalAppIds.add(id);
  }
  for (const evt of state.activityHistory.slice(0, 12)) {
    if (evt.appId) signalAppIds.add(evt.appId);
  }

  if (signalAppIds.size === 0) {
    return { apps: [], flow: null };
  }

  const candidateScores = new Map<string, { score: number; basedOn: string }>();
  for (const sourceId of signalAppIds) {
    const sourceApp = getAppById(sourceId);
    if (!sourceApp) continue;
    for (const relId of sourceApp.relatedAppIds) {
      if (signalAppIds.has(relId)) continue;
      const existing = candidateScores.get(relId);
      if (existing) {
        existing.score += 1;
      } else {
        candidateScores.set(relId, { score: 1, basedOn: sourceApp.name });
      }
    }
  }

  const recommendedApps = Array.from(candidateScores.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 3)
    .map(([id, meta]) => {
      const app = getAppById(id);
      return app ? { app, basedOnAppName: meta.basedOn } : null;
    })
    .filter((item): item is { app: AppDefinition; basedOnAppName: string } => Boolean(item));

  // Pick the built-in or custom flow with highest overlap with user's active tools
  let bestFlow: FlowDefinition | null = null;
  let bestOverlap = 0;
  for (const flow of [...state.customFlows, ...BUILT_IN_FLOWS]) {
    const overlap = flow.steps.filter((s) => s.appId && signalAppIds.has(s.appId)).length;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestFlow = flow;
    }
  }

  return {
    apps: recommendedApps,
    flow: bestOverlap > 0 ? bestFlow : null,
  };
}

export function hasReturningUserData(state: HubState): boolean {
  return (
    state.pinnedAppIds.length > 0 ||
    state.favoriteAppIds.length > 0 ||
    state.workspaces.some((w) => !w.archived) ||
    state.plannerTasks.some((t) => !t.completed) ||
    state.inboxItems.length > 0 ||
    state.localDocuments.length > 0 ||
    state.customShortcuts.length > 0 ||
    (state.externalSites?.length ?? 0) > 0 ||
    (state.atlasLinks?.length ?? 0) > 0 ||
    state.activityHistory.length > 0
  );
}

export function exportSingleWorkspaceBundle(
  state: HubState,
  workspaceId: string
): PortableWorkspaceBundle | null {
  const workspace = state.workspaces.find((w) => w.id === workspaceId);
  if (!workspace) return null;
  const scopedSites = (state.externalSites ?? []).filter((s) => s.workspaceId === workspaceId);
  const scopedSiteNodeIds = new Set(scopedSites.map((s) => `site:${s.id}`));
  const wsNodeId = `ws:${workspaceId}`;
  const scopedLinks = (state.atlasLinks ?? []).filter(
    (l) =>
      l.sourceId === wsNodeId ||
      l.targetId === wsNodeId ||
      scopedSiteNodeIds.has(l.sourceId) ||
      scopedSiteNodeIds.has(l.targetId)
  );
  const flowIdSet = new Set(workspace.flowIds ?? []);
  const scopedCustomFlows = (state.customFlows ?? []).filter(
    (f) => f.workspaceId === workspaceId || flowIdSet.has(f.id)
  );
  return {
    bundleType: 'thiepn-workspace-v1',
    exportedAt: new Date().toISOString(),
    workspace,
    tasks: state.plannerTasks.filter((t) => t.workspaceId === workspaceId),
    documents: state.localDocuments.filter((d) => d.workspaceId === workspaceId),
    shortcuts: state.customShortcuts.filter((s) => s.workspaceId === workspaceId),
    externalSites: scopedSites,
    customFlows: scopedCustomFlows,
    atlasLinks: scopedLinks,
  };
}

export function parseWorkspaceBundle(raw: string):
  | { ok: true; bundle: PortableWorkspaceBundle }
  | { ok: false; error: string } {
  return validateWorkspaceBundleJson(raw);
}

/**
 * Merges an imported single-workspace bundle into HubState with fresh non-colliding IDs,
 * including remapping custom workflows, step IDs, and workspace.flowIds.
 */
export function mergeImportedWorkspaceBundle(
  state: HubState,
  bundle: PortableWorkspaceBundle,
  forcedWorkspaceId?: string
): { nextState: HubState; newWorkspaceId: string } {
  const now = new Date().toISOString();
  const newWorkspaceId = forcedWorkspaceId || createId('ws');
  const oldWsNodeId = `ws:${bundle.workspace.id}`;
  const newWsNodeId = `ws:${newWorkspaceId}`;

  const builtInFlowIds = new Set(BUILT_IN_FLOWS.map((f) => f.id));
  const flowIdMap = new Map<string, string>();
  const nextCustomFlows: FlowDefinition[] = (bundle.customFlows ?? []).map((flow) => {
    const freshFlowId = createId('flow');
    flowIdMap.set(flow.id, freshFlowId);
    return {
      ...flow,
      id: freshFlowId,
      builtIn: false,
      workspaceId: newWorkspaceId,
      steps: flow.steps.map((step) => ({
        ...step,
        id: createId('stp'),
      })),
    };
  });

  const remappedFlowIds = Array.from(
    new Set([
      ...(bundle.workspace.flowIds ?? [])
        .map((fid) => flowIdMap.get(fid) ?? (builtInFlowIds.has(fid) ? fid : null))
        .filter((fid): fid is string => Boolean(fid)),
      ...nextCustomFlows.map((f) => f.id),
    ])
  );

  const nextWorkspace: Workspace = {
    ...bundle.workspace,
    id: newWorkspaceId,
    archived: false,
    links: Array.isArray(bundle.workspace.links)
      ? bundle.workspace.links.map((l) => ({ ...l, id: createId('lnk') }))
      : [],
    appIds: Array.isArray(bundle.workspace.appIds)
      ? bundle.workspace.appIds.filter((id) => Boolean(getAppById(id)))
      : [],
    flowIds: remappedFlowIds,
    createdAt: bundle.workspace.createdAt || now,
    updatedAt: now,
  };

  const nextTasks: PlannerTask[] = bundle.tasks.map((t) => ({
    ...t,
    id: createId('tsk'),
    workspaceId: newWorkspaceId,
    recurrenceSpawnedTaskId: undefined,
  }));

  const nextDocs: LocalDocument[] = bundle.documents.map((d) => ({
    ...d,
    id: createId('doc'),
    workspaceId: newWorkspaceId,
    ownerScope: 'local-guest',
    revisions: d.revisions.map((r) => ({ ...r, id: createId('rev') })),
  }));

  const nextShortcuts = bundle.shortcuts.map((s) => ({
    ...s,
    id: createId('sc'),
    workspaceId: newWorkspaceId,
  }));

  const siteIdMap = new Map<string, string>();
  const nextSites = (bundle.externalSites ?? []).map((s) => {
    const freshId = createId('site');
    siteIdMap.set(`site:${s.id}`, `site:${freshId}`);
    return {
      ...s,
      id: freshId,
      workspaceId: newWorkspaceId,
    };
  });

  const remapNodeId = (id: string) => {
    if (id === oldWsNodeId) return newWsNodeId;
    return siteIdMap.get(id) ?? id;
  };

  const nextAtlasLinks = (bundle.atlasLinks ?? []).map((l) => ({
    ...l,
    id: createId('link'),
    sourceId: remapNodeId(l.sourceId),
    targetId: remapNodeId(l.targetId),
  }));

  return {
    newWorkspaceId,
    nextState: {
      ...state,
      workspaces: [nextWorkspace, ...state.workspaces],
      activeWorkspaceId: newWorkspaceId,
      plannerTasks: [...nextTasks, ...state.plannerTasks],
      localDocuments: [...nextDocs, ...state.localDocuments],
      customShortcuts: [...nextShortcuts, ...state.customShortcuts],
      externalSites: [...nextSites, ...(state.externalSites ?? [])],
      customFlows: [...nextCustomFlows, ...(state.customFlows ?? [])],
      atlasLinks: [...nextAtlasLinks, ...(state.atlasLinks ?? [])],
    },
  };
}
