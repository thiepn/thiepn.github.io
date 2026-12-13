import { BUILT_IN_FLOWS, getAppById } from '../data/registry';
import type {
  FlowDefinition,
  HubState,
  LocalDocument,
  PlannerTask,
  PortableWorkspaceBundle,
  Workspace,
} from '../types/hub';
import { createId } from './store';
import { validateWorkspaceBundleJson } from './validation';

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
