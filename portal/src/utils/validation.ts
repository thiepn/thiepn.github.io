import { validStudio } from '../studio/model';
import { BUILT_IN_FLOWS, getAppById } from '../data/registry';
import type {
  ActivityEvent,
  ActivityKind,
  AtlasLink,
  AtlasNodePosition,
  CustomShortcut,
  DocumentRevision,
  DocumentTemplate,
  ExternalSite,
  ExternalSiteCategory,
  ExternalSiteKind,
  FlowDefinition,
  FlowStep,
  FocusLogEntry,
  FocusSessionState,
  HabitCadence,
  HabitItem,
  HubPreferences,
  HubState,
  InboxItem,
  InboxItemKind,
  LocalDocument,
  Locale,
  LocalizedText,
  OmniboxEnterBehavior,
  PlannerTask,
  PomodoroPhase,
  PortableWorkspaceBundle,
  PortalBriefTopic,
  PortalDensityPreset,
  PortalFeedSource,
  PortalLauncherTab,
  PortalLauncherView,
  PortalModuleId,
  PortalNewsTab,
  PortalPreferences,
  PortalWeatherLocation,
  PortalWorldClock,
  SearchProviderId,
  StartSurface,
  TaskPriority,
  TaskRecurrence,
  TaskStatus,
  TaskSubtask,
  ThemeMode,
  TimeBlock,
  TimeBlockCategory,
  Workspace,
  WorkspaceLink,
  WorkspacePurpose,
} from '../types/hub';
import {
  createDefaultPortalPreferences,
  createDefaultPreferences,
  createInitialHubState,
  CURRENT_SCHEMA_VERSION,
} from './store';

export const VALID_LOCALES: readonly Locale[] = ['en', 'de', 'ko'];
export const VALID_THEMES: readonly ThemeMode[] = ['light', 'dark', 'system'];
export const VALID_START_SURFACES: readonly StartSurface[] = ['gateway', 'today'];
export const VALID_WORKSPACE_PURPOSES: readonly WorkspacePurpose[] = [
  'university',
  'language',
  'research',
  'writing',
  'productivity',
  'faith',
  'creative',
  'fitness',
  'entertainment',
  'project',
];
export const VALID_TASK_PRIORITIES: readonly TaskPriority[] = ['high', 'medium', 'normal'];
export const VALID_TASK_RECURRENCES: readonly TaskRecurrence[] = ['none', 'daily', 'weekdays', 'weekly'];
export const VALID_TASK_STATUSES: readonly TaskStatus[] = ['todo', 'in_progress', 'done'];
export const VALID_HABIT_CADENCES: readonly HabitCadence[] = ['daily', 'weekdays'];
export const VALID_TIME_BLOCK_CATEGORIES: readonly TimeBlockCategory[] = ['focus', 'meeting', 'study', 'personal'];
export const VALID_POMODORO_PHASES: readonly PomodoroPhase[] = ['focus', 'short_break', 'long_break'];
export const VALID_INBOX_KINDS: readonly InboxItemKind[] = ['note', 'task', 'idea', 'link', 'reminder'];
export const VALID_EXTERNAL_SITE_KINDS: readonly ExternalSiteKind[] = [
  'reference',
  'tool',
  'portal',
  'docs',
  'community',
];
export const VALID_EXTERNAL_SITE_CATEGORIES: readonly ExternalSiteCategory[] = [
  'productivity',
  'education',
  'university',
  'research',
  'ai',
  'programming',
  'language',
  'communication',
  'entertainment',
  'shopping',
  'news',
  'personal',
];
export const VALID_SEARCH_PROVIDERS: readonly SearchProviderId[] = [
  'google',
  'duckduckgo',
  'bing',
  'brave',
  'ecosia',
  'naver',
  'perplexity',
  'wikipedia',
];
export const VALID_PORTAL_MODULES: readonly PortalModuleId[] = [
  'websites',
  'apps',
  'feeds',
  'utilities',
  'weather',
  'tasks',
  'workspaces',
  'calendar',
];
export const VALID_PORTAL_NEWS_TABS: readonly PortalNewsTab[] = [
  'brief',
  'top',
  'tech',
  'science',
  'wikipedia',
  'rss',
  'saved',
];
export const VALID_BRIEF_TOPICS: readonly PortalBriefTopic[] = ['top', 'tech', 'science'];
export const VALID_STARTER_PRESETS = ['general', 'student', 'developer'] as const;
export const VALID_PORTAL_ATMOSPHERES = ['nordic', 'paper', 'scenic', 'dusk'] as const;
export const VALID_OMNIBOX_ENTER_BEHAVIORS: readonly OmniboxEnterBehavior[] = ['smart', 'web'];
export const VALID_ACTIVITY_KINDS: readonly ActivityKind[] = [
  'app_launch',
  'resource_open',
  'workspace_visit',
  'shortcut_launch',
  'flow_run',
];
export const VALID_FLOW_STEP_KINDS: readonly FlowStep['kind'][] = ['app', 'deeplink', 'route', 'link'];
export const VALID_OWNER_SCOPES: readonly LocalDocument['ownerScope'][] = [
  'local-guest',
  'account-scoped',
];

const BUILT_IN_FLOW_IDS = new Set(BUILT_IN_FLOWS.map((f) => f.id));

type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isOptionalString(v: unknown): v is string | undefined {
  return v === undefined || typeof v === 'string';
}

function isIsoDateOnly(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

function isValidEnum<T extends string>(v: unknown, allowed: readonly T[]): v is T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v);
}

/**
 * Validates URL safety: strictly permits http: and https: protocols.
 * Optionally permits root-relative internal Hub paths (e.g. "/today") when allowRelativePath is true,
 * while rejecting protocol-relative ("//evil.com"), javascript:, data:, vbscript:, file:, etc.
 */
export function isSafeUrl(raw: unknown, options?: { allowRelativePath?: boolean }): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  if (options?.allowRelativePath && trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return false;
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isValidAppId(id: unknown): id is string {
  return typeof id === 'string' && Boolean(getAppById(id));
}

function validateLocalizedText(raw: unknown, fieldPath: string): ValidationResult<LocalizedText> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: `Invalid localized text object at ${fieldPath}.` };
  }
  if (typeof raw.en !== 'string' || typeof raw.de !== 'string' || typeof raw.ko !== 'string') {
    return { ok: false, error: `Localized text at ${fieldPath} must contain en, de, and ko strings.` };
  }
  return { ok: true, value: { en: raw.en, de: raw.de, ko: raw.ko } };
}

function validateStringArray(raw: unknown, fieldPath: string): ValidationResult<string[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: `Expected array at ${fieldPath}.` };
  }
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (typeof raw[i] !== 'string') {
      return { ok: false, error: `Expected string at ${fieldPath}[${i}].` };
    }
    out.push(raw[i]);
  }
  return { ok: true, value: out };
}

function validateAppIdArray(raw: unknown, fieldPath: string): ValidationResult<string[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: `Expected app ID array at ${fieldPath}.` };
  }
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < raw.length; i++) {
    const id = raw[i];
    if (!isValidAppId(id)) {
      return { ok: false, error: `Unknown THIEPN app identifier "${String(id)}" at ${fieldPath}[${i}].` };
    }
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return { ok: true, value: out };
}

function validateWorkspaceLink(raw: unknown, fieldPath: string): ValidationResult<WorkspaceLink> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid link record at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing link id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.label)) return { ok: false, error: `Missing link label at ${fieldPath}.` };
  if (!isSafeUrl(raw.url)) {
    return { ok: false, error: `Unsupported or unsafe URL protocol at ${fieldPath}.url.` };
  }
  if (!isOptionalString(raw.note)) return { ok: false, error: `Invalid link note at ${fieldPath}.` };
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      label: raw.label.trim(),
      url: raw.url.trim(),
      note: raw.note,
    },
  };
}

function validateWorkspace(raw: unknown, fieldPath: string): ValidationResult<Workspace> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid workspace at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing workspace id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.name)) return { ok: false, error: `Missing workspace name at ${fieldPath}.` };
  if (!isValidEnum(raw.purpose, VALID_WORKSPACE_PURPOSES)) {
    return { ok: false, error: `Unsupported workspace purpose "${String(raw.purpose)}" at ${fieldPath}.` };
  }
  if (raw.description !== undefined && typeof raw.description !== 'string') {
    return { ok: false, error: `Invalid workspace description at ${fieldPath}.` };
  }
  const appIdsRes = validateAppIdArray(raw.appIds ?? [], `${fieldPath}.appIds`);
  if (!appIdsRes.ok) return appIdsRes;

  const rawLinks = raw.links ?? [];
  if (!Array.isArray(rawLinks)) return { ok: false, error: `Expected links array at ${fieldPath}.links.` };
  const links: WorkspaceLink[] = [];
  for (let i = 0; i < rawLinks.length; i++) {
    const linkRes = validateWorkspaceLink(rawLinks[i], `${fieldPath}.links[${i}]`);
    if (!linkRes.ok) return linkRes;
    links.push(linkRes.value);
  }

  const flowIdsRes = validateStringArray(raw.flowIds ?? [], `${fieldPath}.flowIds`);
  if (!flowIdsRes.ok) return flowIdsRes;
  for (const fid of flowIdsRes.value) {
    if (!fid.trim()) return { ok: false, error: `Empty flow identifier in ${fieldPath}.flowIds.` };
  }

  if (raw.archived !== undefined && typeof raw.archived !== 'boolean') {
    return { ok: false, error: `Invalid archived flag at ${fieldPath}.` };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      name: raw.name.trim(),
      purpose: raw.purpose,
      description: typeof raw.description === 'string' ? raw.description : '',
      appIds: appIdsRes.value,
      links,
      flowIds: flowIdsRes.value,
      archived: Boolean(raw.archived),
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : now,
      updatedAt: isNonEmptyString(raw.updatedAt) ? raw.updatedAt : now,
    },
  };
}

function validatePlannerTask(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<PlannerTask> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid task at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing task id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.title)) return { ok: false, error: `Missing task title at ${fieldPath}.` };
  if (!isValidEnum(raw.priority, VALID_TASK_PRIORITIES)) {
    return { ok: false, error: `Invalid task priority "${String(raw.priority)}" at ${fieldPath}.` };
  }
  if (raw.dueDate !== undefined && raw.dueDate !== '' && !isIsoDateOnly(raw.dueDate)) {
    return { ok: false, error: `Invalid dueDate format at ${fieldPath} (expected YYYY-MM-DD).` };
  }
  if (!isOptionalString(raw.dueTime)) return { ok: false, error: `Invalid dueTime at ${fieldPath}.` };
  if (!isOptionalString(raw.notes)) return { ok: false, error: `Invalid notes at ${fieldPath}.` };
  if (raw.recurrence !== undefined && !isValidEnum(raw.recurrence, VALID_TASK_RECURRENCES)) {
    return { ok: false, error: `Invalid recurrence "${String(raw.recurrence)}" at ${fieldPath}.` };
  }
  if (raw.reminder !== undefined && typeof raw.reminder !== 'boolean') {
    return { ok: false, error: `Invalid reminder flag at ${fieldPath}.` };
  }
  if (typeof raw.completed !== 'boolean') {
    return { ok: false, error: `Missing boolean completed flag at ${fieldPath}.` };
  }
  if (raw.workspaceId !== undefined) {
    if (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId)) {
      return { ok: false, error: `Task at ${fieldPath} references unknown workspaceId "${String(raw.workspaceId)}".` };
    }
  }
  if (raw.appId !== undefined && !isValidAppId(raw.appId)) {
    return { ok: false, error: `Task at ${fieldPath} references unknown appId "${String(raw.appId)}".` };
  }
  if (raw.focusMinutes !== undefined && (typeof raw.focusMinutes !== 'number' || !Number.isFinite(raw.focusMinutes) || raw.focusMinutes < 0)) {
    return { ok: false, error: `Invalid focusMinutes at ${fieldPath}.` };
  }
  if (!isOptionalString(raw.recurrenceSpawnedTaskId)) {
    return { ok: false, error: `Invalid recurrenceSpawnedTaskId at ${fieldPath}.` };
  }

  if (raw.status !== undefined && !isValidEnum(raw.status, VALID_TASK_STATUSES)) {
    return { ok: false, error: `Invalid task status "${String(raw.status)}" at ${fieldPath}.` };
  }
  let tags: string[] | undefined;
  if (raw.tags !== undefined) {
    const tagsRes = validateStringArray(raw.tags, `${fieldPath}.tags`);
    if (!tagsRes.ok) return tagsRes;
    tags = tagsRes.value.map((t) => t.replace(/^#+/, '').toLowerCase()).slice(0, 10);
  }
  let subtasks: TaskSubtask[] | undefined;
  if (raw.subtasks !== undefined) {
    if (!Array.isArray(raw.subtasks)) {
      return { ok: false, error: `Invalid subtasks array at ${fieldPath}.` };
    }
    subtasks = [];
    for (let i = 0; i < raw.subtasks.length; i++) {
      const sub = raw.subtasks[i];
      if (!isPlainObject(sub) || !isNonEmptyString(sub.id) || !isNonEmptyString(sub.title) || typeof sub.completed !== 'boolean') {
        return { ok: false, error: `Invalid subtask at ${fieldPath}.subtasks[${i}].` };
      }
      subtasks.push({ id: sub.id.trim(), title: sub.title.trim(), completed: sub.completed });
    }
  }

  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      title: raw.title.trim(),
      notes: raw.notes,
      priority: raw.priority,
      status: raw.status ?? (raw.completed ? 'done' : 'todo'),
      tags: tags && tags.length > 0 ? tags : undefined,
      subtasks: subtasks && subtasks.length > 0 ? subtasks : undefined,
      dueDate: isIsoDateOnly(raw.dueDate) ? raw.dueDate : undefined,
      dueTime: raw.dueTime || undefined,
      recurrence: raw.recurrence && raw.recurrence !== 'none' ? raw.recurrence : undefined,
      reminder: Boolean(raw.reminder),
      completed: raw.completed,
      completedAt: isNonEmptyString(raw.completedAt) ? raw.completedAt : undefined,
      recurrenceSpawnedTaskId: isNonEmptyString(raw.recurrenceSpawnedTaskId)
        ? raw.recurrenceSpawnedTaskId.trim()
        : undefined,
      workspaceId: raw.workspaceId,
      appId: raw.appId,
      focusMinutes: raw.focusMinutes,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    },
  };
}

function validateInboxItem(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<InboxItem> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid inbox item at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing inbox item id at ${fieldPath}.` };
  if (!isValidEnum(raw.kind, VALID_INBOX_KINDS)) {
    return { ok: false, error: `Invalid inbox kind "${String(raw.kind)}" at ${fieldPath}.` };
  }
  if (!isNonEmptyString(raw.title)) return { ok: false, error: `Missing inbox title at ${fieldPath}.` };
  if (!isOptionalString(raw.body)) return { ok: false, error: `Invalid inbox body at ${fieldPath}.` };
  if (raw.url !== undefined && raw.url !== '' && !isSafeUrl(raw.url)) {
    return { ok: false, error: `Unsafe or invalid URL at ${fieldPath}.url.` };
  }
  if (raw.workspaceId !== undefined) {
    if (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId)) {
      return { ok: false, error: `Inbox item at ${fieldPath} references unknown workspaceId.` };
    }
  }
  if (raw.appId !== undefined && !isValidAppId(raw.appId)) {
    return { ok: false, error: `Inbox item at ${fieldPath} references unknown appId.` };
  }
  const now = new Date().toISOString();
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      kind: raw.kind,
      title: raw.title.trim(),
      body: raw.body,
      url: isSafeUrl(raw.url) ? raw.url.trim() : undefined,
      workspaceId: raw.workspaceId,
      appId: raw.appId,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : now,
      updatedAt: isNonEmptyString(raw.updatedAt) ? raw.updatedAt : now,
    },
  };
}

function validateDocumentRevision(raw: unknown, fieldPath: string): ValidationResult<DocumentRevision> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid revision at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing revision id at ${fieldPath}.` };
  if (typeof raw.title !== 'string' || typeof raw.content !== 'string') {
    return { ok: false, error: `Invalid revision title/content at ${fieldPath}.` };
  }
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      timestamp: isNonEmptyString(raw.timestamp) ? raw.timestamp : new Date().toISOString(),
      title: raw.title,
      content: raw.content,
      summary: typeof raw.summary === 'string' ? raw.summary : '',
    },
  };
}

function validateLocalDocument(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<LocalDocument> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid document at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing document id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.title)) return { ok: false, error: `Missing document title at ${fieldPath}.` };
  if (typeof raw.content !== 'string') return { ok: false, error: `Invalid document content at ${fieldPath}.` };
  const tagsRes = validateStringArray(raw.tags ?? [], `${fieldPath}.tags`);
  if (!tagsRes.ok) return tagsRes;

  const ownerScope = raw.ownerScope ?? 'local-guest';
  if (!isValidEnum(ownerScope, VALID_OWNER_SCOPES)) {
    return { ok: false, error: `Invalid document ownerScope "${String(ownerScope)}" at ${fieldPath}.` };
  }
  if (raw.workspaceId !== undefined) {
    if (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId)) {
      return { ok: false, error: `Document at ${fieldPath} references unknown workspaceId.` };
    }
  }
  if (raw.associatedAppId !== undefined && !isValidAppId(raw.associatedAppId)) {
    return { ok: false, error: `Document at ${fieldPath} references unknown associatedAppId.` };
  }

  const rawRevs = raw.revisions ?? [];
  if (!Array.isArray(rawRevs)) return { ok: false, error: `Expected revisions array at ${fieldPath}.revisions.` };
  const revisions: DocumentRevision[] = [];
  for (let i = 0; i < rawRevs.length; i++) {
    const revRes = validateDocumentRevision(rawRevs[i], `${fieldPath}.revisions[${i}]`);
    if (!revRes.ok) return revRes;
    revisions.push(revRes.value);
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      title: raw.title.trim(),
      content: raw.content,
      summary: typeof raw.summary === 'string' ? raw.summary : raw.content.trim().split('\n')[0]?.slice(0, 120) || '',
      tags: tagsRes.value,
      workspaceId: raw.workspaceId,
      associatedAppId: raw.associatedAppId,
      ownerScope,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : now,
      updatedAt: isNonEmptyString(raw.updatedAt) ? raw.updatedAt : now,
      revisions,
    },
  };
}

function validateCustomShortcut(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<CustomShortcut> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid shortcut at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing shortcut id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.label)) return { ok: false, error: `Missing shortcut label at ${fieldPath}.` };
  if (!isSafeUrl(raw.url, { allowRelativePath: true })) {
    return { ok: false, error: `Unsafe or invalid URL at ${fieldPath}.url.` };
  }
  if (raw.workspaceId !== undefined) {
    if (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId)) {
      return { ok: false, error: `Shortcut at ${fieldPath} references unknown workspaceId.` };
    }
  }
  if (raw.appId !== undefined && !isValidAppId(raw.appId)) {
    return { ok: false, error: `Shortcut at ${fieldPath} references unknown appId.` };
  }
  if (!isOptionalString(raw.note)) return { ok: false, error: `Invalid shortcut note at ${fieldPath}.` };

  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      label: raw.label.trim(),
      url: raw.url.trim(),
      workspaceId: raw.workspaceId,
      appId: raw.appId,
      note: raw.note,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
      lastUsedAt: isNonEmptyString(raw.lastUsedAt) ? raw.lastUsedAt : undefined,
    },
  };
}

function validateExternalSite(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<ExternalSite> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid external site at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing external site id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.name)) return { ok: false, error: `Missing external site name at ${fieldPath}.` };
  if (!isSafeUrl(raw.url)) {
    return { ok: false, error: `Unsafe or invalid external site URL at ${fieldPath}.url.` };
  }
  if (!isValidEnum(raw.kind, VALID_EXTERNAL_SITE_KINDS)) {
    return { ok: false, error: `Invalid external site kind "${String(raw.kind)}" at ${fieldPath}.` };
  }
  if (!isOptionalString(raw.description)) {
    return { ok: false, error: `Invalid external site description at ${fieldPath}.` };
  }
  if (raw.workspaceId !== undefined) {
    if (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId)) {
      return { ok: false, error: `External site at ${fieldPath} references unknown workspaceId.` };
    }
  }
  const tagsRes = validateStringArray(raw.tags ?? [], `${fieldPath}.tags`);
  if (!tagsRes.ok) return tagsRes;

  if (raw.category !== undefined && !isValidEnum(raw.category, VALID_EXTERNAL_SITE_CATEGORIES)) {
    return { ok: false, error: `Invalid external site category "${String(raw.category)}" at ${fieldPath}.` };
  }
  if (raw.pinned !== undefined && typeof raw.pinned !== 'boolean') {
    return { ok: false, error: `Invalid external site pinned flag at ${fieldPath}.` };
  }
  if (raw.favorite !== undefined && typeof raw.favorite !== 'boolean') {
    return { ok: false, error: `Invalid external site favorite flag at ${fieldPath}.` };
  }
  if (raw.openInNewTab !== undefined && typeof raw.openInNewTab !== 'boolean') {
    return { ok: false, error: `Invalid external site openInNewTab flag at ${fieldPath}.` };
  }
  if (!isOptionalString(raw.icon)) {
    return { ok: false, error: `Invalid external site icon at ${fieldPath}.` };
  }
  if (raw.visitCount !== undefined && (typeof raw.visitCount !== 'number' || !Number.isFinite(raw.visitCount) || raw.visitCount < 0)) {
    return { ok: false, error: `Invalid external site visitCount at ${fieldPath}.` };
  }
  if (!isOptionalString(raw.lastVisitedAt)) {
    return { ok: false, error: `Invalid external site lastVisitedAt at ${fieldPath}.` };
  }

  if (!isOptionalString(raw.boardId)) {
    return { ok: false, error: `Invalid external site boardId at ${fieldPath}.` };
  }
  if (!isOptionalString(raw.searchBang)) {
    return { ok: false, error: `Invalid external site searchBang at ${fieldPath}.` };
  }
  if (raw.searchTemplateUrl !== undefined && raw.searchTemplateUrl !== '' && !isSafeUrl(raw.searchTemplateUrl)) {
    return { ok: false, error: `Unsafe external site searchTemplateUrl at ${fieldPath}.` };
  }

  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      name: raw.name.trim(),
      url: raw.url.trim(),
      kind: raw.kind,
      category: raw.category as ExternalSiteCategory | undefined,
      boardId: isNonEmptyString(raw.boardId) ? raw.boardId.trim() : undefined,
      description: raw.description,
      workspaceId: raw.workspaceId,
      tags: tagsRes.value,
      pinned: raw.pinned,
      favorite: raw.favorite,
      iconColor: typeof raw.iconColor==='string' && /^#[a-f0-9]{6}$/i.test(raw.iconColor) ? raw.iconColor : undefined,
      icon: raw.icon?.trim().slice(0, 4) || undefined,
      searchBang: isNonEmptyString(raw.searchBang) ? raw.searchBang.trim().slice(0, 18) : undefined,
      searchTemplateUrl: isSafeUrl(raw.searchTemplateUrl) ? raw.searchTemplateUrl.trim() : undefined,
      openInNewTab: raw.openInNewTab,
      visitCount: typeof raw.visitCount === 'number' ? Math.floor(raw.visitCount) : undefined,
      lastVisitedAt: isNonEmptyString(raw.lastVisitedAt) ? raw.lastVisitedAt : undefined,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    },
  };
}

function validateFlowStep(raw: unknown, fieldPath: string): ValidationResult<FlowStep> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid flow step at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing flow step id at ${fieldPath}.` };
  if (!isValidEnum(raw.kind, VALID_FLOW_STEP_KINDS)) {
    return { ok: false, error: `Invalid flow step kind "${String(raw.kind)}" at ${fieldPath}.` };
  }
  if (!isNonEmptyString(raw.label)) return { ok: false, error: `Missing flow step label at ${fieldPath}.` };
  if (raw.appId !== undefined && !isValidAppId(raw.appId)) {
    return { ok: false, error: `Flow step at ${fieldPath} references unknown appId "${String(raw.appId)}".` };
  }
  if (raw.url !== undefined && raw.url !== '' && !isSafeUrl(raw.url)) {
    return { ok: false, error: `Unsafe or invalid URL at ${fieldPath}.url.` };
  }
  if (raw.route !== undefined && raw.route !== '' && !isSafeUrl(raw.route, { allowRelativePath: true })) {
    return { ok: false, error: `Invalid internal route at ${fieldPath}.route.` };
  }

  let localizedLabel: LocalizedText | undefined;
  if (raw.localizedLabel !== undefined) {
    const locRes = validateLocalizedText(raw.localizedLabel, `${fieldPath}.localizedLabel`);
    if (!locRes.ok) return locRes;
    localizedLabel = locRes.value;
  }

  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      kind: raw.kind,
      label: raw.label.trim(),
      localizedLabel,
      appId: raw.appId,
      url: isSafeUrl(raw.url) ? raw.url.trim() : undefined,
      route: isNonEmptyString(raw.route) ? raw.route.trim() : undefined,
    },
  };
}

function validateFlowDefinition(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<FlowDefinition> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid workflow at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing workflow id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.name)) return { ok: false, error: `Missing workflow name at ${fieldPath}.` };
  if (raw.description !== undefined && typeof raw.description !== 'string') {
    return { ok: false, error: `Invalid workflow description at ${fieldPath}.` };
  }
  if (raw.builtIn !== undefined && typeof raw.builtIn !== 'boolean') {
    return { ok: false, error: `Invalid workflow builtIn flag at ${fieldPath}.` };
  }
  if (raw.workspaceId !== undefined) {
    if (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId)) {
      return { ok: false, error: `Workflow at ${fieldPath} references unknown workspaceId.` };
    }
  }
  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    return { ok: false, error: `Workflow at ${fieldPath} must have at least one step.` };
  }
  const steps: FlowStep[] = [];
  for (let i = 0; i < raw.steps.length; i++) {
    const stepRes = validateFlowStep(raw.steps[i], `${fieldPath}.steps[${i}]`);
    if (!stepRes.ok) return stepRes;
    steps.push(stepRes.value);
  }

  let localizedName: LocalizedText | undefined;
  if (raw.localizedName !== undefined) {
    const res = validateLocalizedText(raw.localizedName, `${fieldPath}.localizedName`);
    if (!res.ok) return res;
    localizedName = res.value;
  }

  let localizedDescription: LocalizedText | undefined;
  if (raw.localizedDescription !== undefined) {
    const res = validateLocalizedText(raw.localizedDescription, `${fieldPath}.localizedDescription`);
    if (!res.ok) return res;
    localizedDescription = res.value;
  }

  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      name: raw.name.trim(),
      localizedName,
      description: typeof raw.description === 'string' ? raw.description : '',
      localizedDescription,
      workspaceId: raw.workspaceId,
      builtIn: Boolean(raw.builtIn),
      steps,
      lastRunAt: isNonEmptyString(raw.lastRunAt) ? raw.lastRunAt : undefined,
    },
  };
}

function validateActivityEvent(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<ActivityEvent> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid activity event at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing activity event id at ${fieldPath}.` };
  if (!isValidEnum(raw.kind, VALID_ACTIVITY_KINDS)) {
    return { ok: false, error: `Invalid activity kind "${String(raw.kind)}" at ${fieldPath}.` };
  }
  if (!isNonEmptyString(raw.title)) return { ok: false, error: `Missing activity title at ${fieldPath}.` };
  if (!isOptionalString(raw.subtitle)) return { ok: false, error: `Invalid activity subtitle at ${fieldPath}.` };
  if (raw.targetUrl !== undefined && raw.targetUrl !== '' && !isSafeUrl(raw.targetUrl)) {
    return { ok: false, error: `Unsafe targetUrl at ${fieldPath}.` };
  }
  if (raw.targetRoute !== undefined && raw.targetRoute !== '' && !isSafeUrl(raw.targetRoute, { allowRelativePath: true })) {
    return { ok: false, error: `Invalid targetRoute at ${fieldPath}.` };
  }
  if (raw.appId !== undefined && !isValidAppId(raw.appId)) {
    return { ok: false, error: `Activity at ${fieldPath} references unknown appId.` };
  }
  if (raw.workspaceId !== undefined && !isNonEmptyString(raw.workspaceId)) {
    return { ok: false, error: `Invalid activity workspaceId at ${fieldPath}.` };
  }
  // Activity history may reference a previously archived/deleted workspace gracefully; only reject non-strings
  const wsId =
    typeof raw.workspaceId === 'string' && validWorkspaceIds.has(raw.workspaceId)
      ? raw.workspaceId
      : undefined;

  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      kind: raw.kind,
      title: raw.title.trim(),
      subtitle: raw.subtitle,
      targetUrl: isSafeUrl(raw.targetUrl) ? raw.targetUrl.trim() : undefined,
      targetRoute: isNonEmptyString(raw.targetRoute) ? raw.targetRoute.trim() : undefined,
      appId: raw.appId,
      workspaceId: wsId,
      visits: typeof raw.visits==='number' && Number.isSafeInteger(raw.visits) && raw.visits>0 ? Math.min(raw.visits,999999) : undefined,
      timestamp: isNonEmptyString(raw.timestamp) ? raw.timestamp : new Date().toISOString(),
    },
  };
}

function validateAtlasLink(raw: unknown, fieldPath: string): ValidationResult<AtlasLink> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid link metadata at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id) || !isNonEmptyString(raw.sourceId) || !isNonEmptyString(raw.targetId)) {
    return { ok: false, error: `Missing link endpoints at ${fieldPath}.` };
  }
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      sourceId: raw.sourceId.trim(),
      targetId: raw.targetId.trim(),
      label: typeof raw.label === 'string' ? raw.label : '',
      pathwayId: isNonEmptyString(raw.pathwayId) ? raw.pathwayId.trim() : undefined,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    },
  };
}

function validateAtlasPositions(raw: unknown): ValidationResult<Record<string, AtlasNodePosition>> {
  if (raw === undefined) return { ok: true, value: {} };
  if (!isPlainObject(raw)) return { ok: false, error: 'Invalid atlasPositions object.' };
  const out: Record<string, AtlasNodePosition> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!isPlainObject(val) || typeof val.x !== 'number' || typeof val.y !== 'number' || !Number.isFinite(val.x) || !Number.isFinite(val.y)) {
      return { ok: false, error: `Invalid position coordinates for "${key}".` };
    }
    out[key] = { x: val.x, y: val.y };
  }
  return { ok: true, value: out };
}

function validatePreferences(raw: unknown): ValidationResult<HubPreferences> {
  const defaults = createDefaultPreferences();
  if (raw === undefined) return { ok: true, value: defaults };
  if (!isPlainObject(raw)) return { ok: false, error: 'Invalid preferences object.' };

  if (raw.locale !== undefined && !isValidEnum(raw.locale, VALID_LOCALES)) {
    return { ok: false, error: `Unsupported locale "${String(raw.locale)}". Supported: en, de, ko.` };
  }
  if (raw.theme !== undefined && !isValidEnum(raw.theme, VALID_THEMES)) {
    return { ok: false, error: `Unsupported theme "${String(raw.theme)}".` };
  }
  if (raw.defaultStartSurface !== undefined && !isValidEnum(raw.defaultStartSurface, VALID_START_SURFACES)) {
    return { ok: false, error: `Unsupported defaultStartSurface "${String(raw.defaultStartSurface)}".` };
  }
  for (const boolKey of ['reducedMotion', 'recordHistory', 'notificationsEnabled'] as const) {
    if (raw[boolKey] !== undefined && typeof raw[boolKey] !== 'boolean') {
      return { ok: false, error: `Invalid boolean preference "${boolKey}".` };
    }
  }
  if (raw.displayName !== undefined && typeof raw.displayName !== 'string') {
    return { ok: false, error: 'Invalid preferences.displayName.' };
  }

  const hiddenRes = validateAppIdArray(
    raw.hiddenAppIdsInPersonal ?? [],
    'preferences.hiddenAppIdsInPersonal'
  );
  if (!hiddenRes.ok) return hiddenRes;

  const homeVis = { ...defaults.homeVisibility };
  if (raw.homeVisibility !== undefined) {
    if (!isPlainObject(raw.homeVisibility)) {
      return { ok: false, error: 'Invalid preferences.homeVisibility object.' };
    }
    for (const key of [
      'showPriorities',
      'showContinue',
      'showQuickLaunch',
      'showQuickCapture',
      'showWorkspaces',
    ] as const) {
      if (raw.homeVisibility[key] !== undefined) {
        if (typeof raw.homeVisibility[key] !== 'boolean') {
          return { ok: false, error: `Invalid preferences.homeVisibility.${key}.` };
        }
        homeVis[key] = raw.homeVisibility[key] as boolean;
      }
    }
  }

  if (raw.studio !== undefined && !validStudio(raw.studio)) return {ok:false,error:'Invalid Hub Studio profile'};
  const portalDefaults = createDefaultPortalPreferences();
  let portal: PortalPreferences = portalDefaults;
  if (raw.portal !== undefined) {
    if (!isPlainObject(raw.portal)) {
      return { ok: false, error: 'Invalid preferences.portal object.' };
    }
    const p = raw.portal;
    if (p.searchProvider !== undefined && !isValidEnum(p.searchProvider, VALID_SEARCH_PROVIDERS)) {
      return { ok: false, error: `Unsupported searchProvider "${String(p.searchProvider)}".` };
    }
    if (p.openLinksInNewTab !== undefined && typeof p.openLinksInNewTab !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.openLinksInNewTab.' };
    }
    if (p.temperatureUnit !== undefined && p.temperatureUnit !== 'c' && p.temperatureUnit !== 'f') {
      return { ok: false, error: 'Invalid preferences.portal.temperatureUnit.' };
    }
    if (p.activeNewsTab !== undefined && !isValidEnum(p.activeNewsTab, VALID_PORTAL_NEWS_TABS)) {
      return { ok: false, error: `Invalid preferences.portal.activeNewsTab "${String(p.activeNewsTab)}".` };
    }

    let weatherLocation: PortalWeatherLocation | null = portalDefaults.weatherLocation;
    if (p.weatherLocation === null) {
      weatherLocation = null;
    } else if (p.weatherLocation !== undefined) {
      if (
        !isPlainObject(p.weatherLocation) ||
        !isNonEmptyString(p.weatherLocation.name) ||
        typeof p.weatherLocation.latitude !== 'number' ||
        typeof p.weatherLocation.longitude !== 'number' ||
        !Number.isFinite(p.weatherLocation.latitude) ||
        !Number.isFinite(p.weatherLocation.longitude)
      ) {
        return { ok: false, error: 'Invalid preferences.portal.weatherLocation.' };
      }
      weatherLocation = {
        name: p.weatherLocation.name.trim(),
        country: isNonEmptyString(p.weatherLocation.country) ? p.weatherLocation.country.trim() : undefined,
        latitude: p.weatherLocation.latitude,
        longitude: p.weatherLocation.longitude,
      };
    }

    const enabledModules = { ...portalDefaults.enabledModules };
    if (p.enabledModules !== undefined) {
      if (!isPlainObject(p.enabledModules)) {
        return { ok: false, error: 'Invalid preferences.portal.enabledModules.' };
      }
      for (const mod of VALID_PORTAL_MODULES) {
        if (p.enabledModules[mod] !== undefined) {
          if (typeof p.enabledModules[mod] !== 'boolean') {
            return { ok: false, error: `Invalid preferences.portal.enabledModules.${mod}.` };
          }
          enabledModules[mod] = p.enabledModules[mod] as boolean;
        }
      }
    }

    let moduleOrder: PortalModuleId[] = [...portalDefaults.moduleOrder];
    if (p.moduleOrder !== undefined) {
      if (!Array.isArray(p.moduleOrder)) {
        return { ok: false, error: 'Invalid preferences.portal.moduleOrder.' };
      }
      const nextOrder: PortalModuleId[] = [];
      for (const item of p.moduleOrder) {
        if (!isValidEnum(item, VALID_PORTAL_MODULES)) {
          return { ok: false, error: `Unknown portal module "${String(item)}" in moduleOrder.` };
        }
        if (!nextOrder.includes(item)) nextOrder.push(item);
      }
      for (const mod of VALID_PORTAL_MODULES) {
        if (!nextOrder.includes(mod)) nextOrder.push(mod);
      }
      moduleOrder = nextOrder;
    }

    let worldClocks: PortalWorldClock[] = [...portalDefaults.worldClocks];
    if (p.worldClocks !== undefined) {
      if (!Array.isArray(p.worldClocks)) {
        return { ok: false, error: 'Invalid preferences.portal.worldClocks.' };
      }
      worldClocks = [];
      for (let i = 0; i < p.worldClocks.length; i++) {
        const c = p.worldClocks[i];
        if (!isPlainObject(c) || !isNonEmptyString(c.id) || !isNonEmptyString(c.label) || !isNonEmptyString(c.timeZone)) {
          return { ok: false, error: `Invalid worldClock at index ${i}.` };
        }
        worldClocks.push({ id: c.id.trim(), label: c.label.trim(), timeZone: c.timeZone.trim() });
      }
    }

    let customFeeds: PortalFeedSource[] = [];
    if (p.customFeeds !== undefined) {
      if (!Array.isArray(p.customFeeds)) {
        return { ok: false, error: 'Invalid preferences.portal.customFeeds.' };
      }
      for (let i = 0; i < p.customFeeds.length; i++) {
        const f = p.customFeeds[i];
        if (!isPlainObject(f) || !isNonEmptyString(f.id) || !isNonEmptyString(f.name) || !isSafeUrl(f.url)) {
          return { ok: false, error: `Invalid or unsafe custom feed at index ${i}.` };
        }
        customFeeds.push({
          id: f.id.trim(),
          name: f.name.trim(),
          url: f.url.trim(),
          enabled: f.enabled !== false,
        });
      }
    }

    if (p.starterPreset !== undefined && !isValidEnum(p.starterPreset, VALID_STARTER_PRESETS)) {
      return { ok: false, error: `Invalid preferences.portal.starterPreset "${String(p.starterPreset)}".` };
    }
    if (p.starterBannerDismissed !== undefined && typeof p.starterBannerDismissed !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.starterBannerDismissed.' };
    }

    const customBoards: NonNullable<PortalPreferences['customBoards']> = [];
    if (p.customBoards !== undefined) {
      if (!Array.isArray(p.customBoards)) {
        return { ok: false, error: 'Invalid preferences.portal.customBoards.' };
      }
      for (let i = 0; i < p.customBoards.length; i++) {
        const b = p.customBoards[i];
        if (!isPlainObject(b) || !isNonEmptyString(b.id) || !isNonEmptyString(b.name)) {
          return { ok: false, error: `Invalid custom board at index ${i}.` };
        }
        let boardAppIds: string[] | undefined = undefined;
        if (b.appIds !== undefined) {
          const appIdsRes = validateAppIdArray(
            b.appIds,
            `preferences.portal.customBoards[${i}].appIds`
          );
          if (!appIdsRes.ok) return appIdsRes;
          boardAppIds = appIdsRes.value;
        }
        customBoards.push({
          id: b.id.trim(),
          name: b.name.trim(),
          description: isNonEmptyString(b.description) ? b.description.trim() : undefined,
          appIds: boardAppIds,
          createdAt: isNonEmptyString(b.createdAt) ? b.createdAt : new Date().toISOString(),
        });
      }
    }

    if (p.atmosphere !== undefined && !isValidEnum(p.atmosphere, VALID_PORTAL_ATMOSPHERES)) {
      return { ok: false, error: `Invalid preferences.portal.atmosphere "${String(p.atmosphere)}".` };
    }
    if (p.scratchpad !== undefined && (typeof p.scratchpad !== 'string' || p.scratchpad.length > 12000)) {
      return { ok: false, error: 'Invalid preferences.portal.scratchpad.' };
    }

    const validDensityPresets: readonly PortalDensityPreset[] = ['focus', 'balanced', 'command'];
    if (p.densityPreset !== undefined && !isValidEnum(p.densityPreset, validDensityPresets)) {
      return { ok: false, error: `Invalid preferences.portal.densityPreset "${String(p.densityPreset)}".` };
    }
    const validLauncherViews: readonly PortalLauncherView[] = ['grid', 'tiles', 'list'];
    if (p.launcherView !== undefined && !isValidEnum(p.launcherView, validLauncherViews)) {
      return { ok: false, error: `Invalid preferences.portal.launcherView "${String(p.launcherView)}".` };
    }
    const validLauncherTabs: readonly PortalLauncherTab[] = ['favorites', 'collections', 'apps'];
    if (p.launcherTab !== undefined && !isValidEnum(p.launcherTab, validLauncherTabs)) {
      return { ok: false, error: `Invalid preferences.portal.launcherTab "${String(p.launcherTab)}".` };
    }
    if (p.newsCompact !== undefined && typeof p.newsCompact !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.newsCompact.' };
    }
    if (p.autoFocusOmnibox !== undefined && typeof p.autoFocusOmnibox !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.autoFocusOmnibox.' };
    }
    if (
      p.omniboxEnterBehavior !== undefined &&
      !isValidEnum(p.omniboxEnterBehavior, VALID_OMNIBOX_ENTER_BEHAVIORS)
    ) {
      return {
        ok: false,
        error: `Invalid preferences.portal.omniboxEnterBehavior "${String(p.omniboxEnterBehavior)}".`,
      };
    }
    if (p.omniboxHintsDismissed !== undefined && typeof p.omniboxHintsDismissed !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.omniboxHintsDismissed.' };
    }
    if (p.suggestApps !== undefined && typeof p.suggestApps !== "boolean") return {ok:false, error:"Invalid suggestApps"};
    if (p.showContinueStrip !== undefined && typeof p.showContinueStrip !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.showContinueStrip.' };
    }
    if (p.briefIncludeCustomRss !== undefined && typeof p.briefIncludeCustomRss !== 'boolean') {
      return { ok: false, error: 'Invalid preferences.portal.briefIncludeCustomRss.' };
    }
    if (p.activeContextId !== undefined && p.activeContextId !== null && typeof p.activeContextId !== 'string') {
      return { ok: false, error: 'Invalid preferences.portal.activeContextId.' };
    }
    if (p.lastBackupAt !== undefined && typeof p.lastBackupAt !== 'string') {
      return { ok: false, error: 'Invalid preferences.portal.lastBackupAt.' };
    }

    let briefTopics: PortalBriefTopic[] = portalDefaults.briefTopics ?? ['top', 'tech'];
    if (p.briefTopics !== undefined) {
      if (!Array.isArray(p.briefTopics)) {
        return { ok: false, error: 'Invalid preferences.portal.briefTopics.' };
      }
      const nextTopics: PortalBriefTopic[] = [];
      for (const topic of p.briefTopics) {
        if (!isValidEnum(topic, VALID_BRIEF_TOPICS)) {
          return { ok: false, error: `Invalid brief topic "${String(topic)}".` };
        }
        if (!nextTopics.includes(topic)) nextTopics.push(topic);
      }
      briefTopics = nextTopics.length > 0 ? nextTopics : ['top', 'tech'];
    }

    let mutedNewsKeywords: string[] = [];
    if (p.mutedNewsKeywords !== undefined) {
      const muteRes = validateStringArray(p.mutedNewsKeywords, 'preferences.portal.mutedNewsKeywords');
      if (!muteRes.ok) return muteRes;
      mutedNewsKeywords = Array.from(
        new Set(
          muteRes.value
            .map((k) => k.trim().toLowerCase().slice(0, 64))
            .filter(Boolean)
        )
      );
    }

    const readLater: NonNullable<PortalPreferences['readLater']> = [];
    if (p.readLater !== undefined) {
      if (!Array.isArray(p.readLater)) {
        return { ok: false, error: 'Invalid preferences.portal.readLater.' };
      }
      for (let i = 0; i < p.readLater.length; i++) {
        const art = p.readLater[i];
        if (
          !isPlainObject(art) ||
          !isNonEmptyString(art.id) ||
          !isNonEmptyString(art.title) ||
          !isSafeUrl(art.url) ||
          !isNonEmptyString(art.source)
        ) {
          return { ok: false, error: `Invalid or unsafe readLater article at index ${i}.` };
        }
        if (art.imageUrl !== undefined && art.imageUrl !== '' && !isSafeUrl(art.imageUrl)) {
          return { ok: false, error: `Unsafe imageUrl in readLater article at index ${i}.` };
        }
        readLater.push({
          id: art.id.trim(),
          title: art.title.trim(),
          url: art.url.trim(),
          source: art.source.trim(),
          summary: isNonEmptyString(art.summary) ? art.summary.trim().slice(0, 200) : undefined,
          imageUrl: isSafeUrl(art.imageUrl) ? art.imageUrl.trim() : undefined,
          savedAt: isNonEmptyString(art.savedAt) ? art.savedAt : new Date().toISOString(),
        });
      }
    }

    portal = {
      searchProvider: (p.searchProvider as SearchProviderId | undefined) ?? portalDefaults.searchProvider,
      openLinksInNewTab: (p.openLinksInNewTab as boolean | undefined) ?? portalDefaults.openLinksInNewTab,
      temperatureUnit: (p.temperatureUnit as 'c' | 'f' | undefined) ?? portalDefaults.temperatureUnit,
      weatherLocation,
      enabledModules,
      moduleOrder,
      worldClocks,
      customFeeds,
      activeNewsTab: (p.activeNewsTab as PortalNewsTab | undefined) ?? portalDefaults.activeNewsTab,
      starterPreset: (p.starterPreset as PortalPreferences['starterPreset']) ?? portalDefaults.starterPreset,
      starterBannerDismissed:
        (p.starterBannerDismissed as boolean | undefined) ?? portalDefaults.starterBannerDismissed,
      customBoards,
      atmosphere: (p.atmosphere as PortalPreferences['atmosphere']) ?? portalDefaults.atmosphere,
      scratchpad: typeof p.scratchpad === 'string' ? p.scratchpad : portalDefaults.scratchpad,
      readLater,
      densityPreset: (p.densityPreset as PortalDensityPreset | undefined) ?? portalDefaults.densityPreset,
      launcherView: (p.launcherView as PortalLauncherView | undefined) ?? portalDefaults.launcherView,
      launcherTab: (p.launcherTab as PortalLauncherTab | undefined) ?? portalDefaults.launcherTab,
      newsCompact: (p.newsCompact as boolean | undefined) ?? portalDefaults.newsCompact,
      autoFocusOmnibox: (p.autoFocusOmnibox as boolean | undefined) ?? portalDefaults.autoFocusOmnibox,
      omniboxEnterBehavior:
        (p.omniboxEnterBehavior as OmniboxEnterBehavior | undefined) ??
        portalDefaults.omniboxEnterBehavior,
      activeContextId:
        typeof p.activeContextId === 'string' && p.activeContextId.trim()
          ? p.activeContextId.trim()
          : null,
      omniboxHintsDismissed:
        (p.omniboxHintsDismissed as boolean | undefined) ?? portalDefaults.omniboxHintsDismissed,
      briefTopics,
      briefIncludeCustomRss:
        (p.briefIncludeCustomRss as boolean | undefined) ?? portalDefaults.briefIncludeCustomRss,
      mutedNewsKeywords,
      lastBackupAt: isNonEmptyString(p.lastBackupAt) ? p.lastBackupAt.trim() : undefined,
      suggestApps: p.suggestApps !== false,
      showContinueStrip:
        (p.showContinueStrip as boolean | undefined) ?? portalDefaults.showContinueStrip,
    };
  }

  return {
    ok: true,
    value: {
      ...(raw.studio ? {studio:raw.studio as import('../studio/model').Studio} : {}),
      locale: (raw.locale as Locale | undefined) ?? defaults.locale,
      theme: (raw.theme as ThemeMode | undefined) ?? defaults.theme,
      defaultStartSurface: (raw.defaultStartSurface as StartSurface | undefined) ?? defaults.defaultStartSurface,
      reducedMotion: (raw.reducedMotion as boolean | undefined) ?? defaults.reducedMotion,
      recordHistory: (raw.recordHistory as boolean | undefined) ?? defaults.recordHistory,
      notificationsEnabled: (raw.notificationsEnabled as boolean | undefined) ?? defaults.notificationsEnabled,
      hiddenAppIdsInPersonal: hiddenRes.value,
      homeVisibility: homeVis,
      displayName: (raw.displayName as string | undefined) ?? defaults.displayName,
      portal,
    },
  };
}

function validateFocusSession(
  raw: unknown,
  validWorkspaceIds: Set<string>,
  validTaskIds: Set<string>,
  preserveRunning: boolean
): ValidationResult<FocusSessionState> {
  const defaults = createInitialHubState().focusSession;
  if (raw === undefined) return { ok: true, value: defaults };
  if (!isPlainObject(raw)) return { ok: false, error: 'Invalid focusSession object.' };

  if (raw.customGoal !== undefined && typeof raw.customGoal !== 'string') {
    return { ok: false, error: 'Invalid focusSession.customGoal.' };
  }
  const durationMinutes = raw.durationMinutes ?? defaults.durationMinutes;
  if (typeof durationMinutes !== 'number' || !Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 240) {
    return { ok: false, error: 'Invalid focusSession.durationMinutes (must be 1..240).' };
  }
  const remainingSeconds = raw.remainingSeconds ?? durationMinutes * 60;
  if (typeof remainingSeconds !== 'number' || !Number.isFinite(remainingSeconds) || remainingSeconds < 0) {
    return { ok: false, error: 'Invalid focusSession.remainingSeconds.' };
  }
  const pinnedRes = validateAppIdArray(raw.pinnedAppIds ?? defaults.pinnedAppIds, 'focusSession.pinnedAppIds');
  if (!pinnedRes.ok) return pinnedRes;

  if (raw.activeWorkspaceId !== undefined && (!isNonEmptyString(raw.activeWorkspaceId) || !validWorkspaceIds.has(raw.activeWorkspaceId))) {
    return { ok: false, error: 'focusSession.activeWorkspaceId references an unknown workspace.' };
  }
  if (raw.activeTaskId !== undefined && (!isNonEmptyString(raw.activeTaskId) || !validTaskIds.has(raw.activeTaskId))) {
    return { ok: false, error: 'focusSession.activeTaskId references an unknown task.' };
  }
  if (raw.endsAt !== undefined && (typeof raw.endsAt !== 'number' || !Number.isFinite(raw.endsAt))) {
    return { ok: false, error: 'Invalid focusSession.endsAt timestamp.' };
  }

  if (raw.phase !== undefined && !isValidEnum(raw.phase, VALID_POMODORO_PHASES)) {
    return { ok: false, error: `Invalid focusSession.phase "${String(raw.phase)}".` };
  }
  const shortBreakMinutes = raw.shortBreakMinutes ?? defaults.shortBreakMinutes ?? 5;
  if (typeof shortBreakMinutes !== 'number' || !Number.isFinite(shortBreakMinutes) || shortBreakMinutes < 1 || shortBreakMinutes > 60) {
    return { ok: false, error: 'Invalid focusSession.shortBreakMinutes.' };
  }
  const longBreakMinutes = raw.longBreakMinutes ?? defaults.longBreakMinutes ?? 15;
  if (typeof longBreakMinutes !== 'number' || !Number.isFinite(longBreakMinutes) || longBreakMinutes < 1 || longBreakMinutes > 90) {
    return { ok: false, error: 'Invalid focusSession.longBreakMinutes.' };
  }
  const cyclesBeforeLongBreak = raw.cyclesBeforeLongBreak ?? defaults.cyclesBeforeLongBreak ?? 4;
  if (typeof cyclesBeforeLongBreak !== 'number' || !Number.isFinite(cyclesBeforeLongBreak) || cyclesBeforeLongBreak < 2 || cyclesBeforeLongBreak > 8) {
    return { ok: false, error: 'Invalid focusSession.cyclesBeforeLongBreak.' };
  }
  const completedFocusCycles = raw.completedFocusCycles ?? defaults.completedFocusCycles ?? 0;
  if (typeof completedFocusCycles !== 'number' || !Number.isFinite(completedFocusCycles) || completedFocusCycles < 0) {
    return { ok: false, error: 'Invalid focusSession.completedFocusCycles.' };
  }
  if (raw.autoAdvance !== undefined && typeof raw.autoAdvance !== 'boolean') {
    return { ok: false, error: 'Invalid focusSession.autoAdvance.' };
  }
  if (raw.soundEnabled !== undefined && typeof raw.soundEnabled !== 'boolean') {
    return { ok: false, error: 'Invalid focusSession.soundEnabled.' };
  }

  const isRunning = preserveRunning ? Boolean(raw.isRunning) : false;
  return {
    ok: true,
    value: {
      activeTaskId: raw.activeTaskId,
      activeWorkspaceId: raw.activeWorkspaceId,
      customGoal: (raw.customGoal as string | undefined) ?? '',
      pinnedAppIds: pinnedRes.value,
      durationMinutes: Math.round(durationMinutes),
      remainingSeconds: Math.round(remainingSeconds),
      isRunning,
      endsAt: isRunning && typeof raw.endsAt === 'number' ? raw.endsAt : undefined,
      phase: (raw.phase as PomodoroPhase | undefined) ?? defaults.phase ?? 'focus',
      shortBreakMinutes: Math.round(shortBreakMinutes),
      longBreakMinutes: Math.round(longBreakMinutes),
      cyclesBeforeLongBreak: Math.round(cyclesBeforeLongBreak),
      completedFocusCycles: Math.round(completedFocusCycles),
      autoAdvance: raw.autoAdvance ?? defaults.autoAdvance ?? false,
      soundEnabled: raw.soundEnabled ?? defaults.soundEnabled ?? true,
    },
  };
}

function validateHabitItem(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>
): ValidationResult<HabitItem> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid habit at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing habit id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.title)) return { ok: false, error: `Missing habit title at ${fieldPath}.` };
  if (!isValidEnum(raw.cadence, VALID_HABIT_CADENCES)) {
    return { ok: false, error: `Invalid habit cadence "${String(raw.cadence)}" at ${fieldPath}.` };
  }
  if (!Array.isArray(raw.completedDates)) {
    return { ok: false, error: `Invalid completedDates at ${fieldPath}.` };
  }
  const completedDates: string[] = [];
  for (let i = 0; i < raw.completedDates.length; i++) {
    const d = raw.completedDates[i];
    if (!isIsoDateOnly(d)) {
      return { ok: false, error: `Invalid ISO date at ${fieldPath}.completedDates[${i}].` };
    }
    completedDates.push(d);
  }
  if (raw.workspaceId !== undefined && (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId))) {
    return { ok: false, error: `Habit at ${fieldPath} references unknown workspaceId.` };
  }
  if (raw.archived !== undefined && typeof raw.archived !== 'boolean') {
    return { ok: false, error: `Invalid archived flag at ${fieldPath}.` };
  }
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      title: raw.title.trim().slice(0, 120),
      cadence: raw.cadence,
      completedDates: Array.from(new Set(completedDates)).sort(),
      workspaceId: raw.workspaceId,
      archived: Boolean(raw.archived),
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    },
  };
}

function validateTimeBlock(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>,
  validTaskIds: Set<string>
): ValidationResult<TimeBlock> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid time block at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing time block id at ${fieldPath}.` };
  if (!isIsoDateOnly(raw.date)) return { ok: false, error: `Invalid time block date at ${fieldPath}.` };
  if (
    typeof raw.startMinutes !== 'number' ||
    !Number.isFinite(raw.startMinutes) ||
    raw.startMinutes < 0 ||
    raw.startMinutes >= 1440
  ) {
    return { ok: false, error: `Invalid startMinutes at ${fieldPath}.` };
  }
  if (
    typeof raw.endMinutes !== 'number' ||
    !Number.isFinite(raw.endMinutes) ||
    raw.endMinutes <= raw.startMinutes ||
    raw.endMinutes > 1440
  ) {
    return { ok: false, error: `Invalid endMinutes at ${fieldPath}.` };
  }
  if (!isNonEmptyString(raw.title)) return { ok: false, error: `Missing time block title at ${fieldPath}.` };
  if (!isValidEnum(raw.category, VALID_TIME_BLOCK_CATEGORIES)) {
    return { ok: false, error: `Invalid time block category "${String(raw.category)}" at ${fieldPath}.` };
  }
  if (raw.workspaceId !== undefined && (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId))) {
    return { ok: false, error: `Time block at ${fieldPath} references unknown workspaceId.` };
  }
  if (raw.taskId !== undefined && (!isNonEmptyString(raw.taskId) || !validTaskIds.has(raw.taskId))) {
    return { ok: false, error: `Time block at ${fieldPath} references unknown taskId.` };
  }
  if (raw.completed !== undefined && typeof raw.completed !== 'boolean') {
    return { ok: false, error: `Invalid completed flag at ${fieldPath}.` };
  }
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      date: raw.date,
      startMinutes: Math.floor(raw.startMinutes),
      endMinutes: Math.floor(raw.endMinutes),
      title: raw.title.trim().slice(0, 140),
      category: raw.category,
      taskId: raw.taskId,
      workspaceId: raw.workspaceId,
      completed: Boolean(raw.completed),
    },
  };
}

function validateFocusLogEntry(
  raw: unknown,
  fieldPath: string,
  validWorkspaceIds: Set<string>,
  validTaskIds: Set<string>
): ValidationResult<FocusLogEntry> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid focus log at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing focus log id at ${fieldPath}.` };
  if (!isIsoDateOnly(raw.date)) return { ok: false, error: `Invalid focus log date at ${fieldPath}.` };
  if (typeof raw.durationMinutes !== 'number' || !Number.isFinite(raw.durationMinutes) || raw.durationMinutes < 1 || raw.durationMinutes > 240) {
    return { ok: false, error: `Invalid focus log durationMinutes at ${fieldPath}.` };
  }
  if (!isValidEnum(raw.phase, VALID_POMODORO_PHASES)) {
    return { ok: false, error: `Invalid focus log phase at ${fieldPath}.` };
  }
  if (!isOptionalString(raw.goal)) return { ok: false, error: `Invalid focus log goal at ${fieldPath}.` };
  if (raw.workspaceId !== undefined && (!isNonEmptyString(raw.workspaceId) || !validWorkspaceIds.has(raw.workspaceId))) {
    return { ok: false, error: `Focus log at ${fieldPath} references unknown workspaceId.` };
  }
  if (raw.taskId !== undefined && (!isNonEmptyString(raw.taskId) || !validTaskIds.has(raw.taskId))) {
    return { ok: false, error: `Focus log at ${fieldPath} references unknown taskId.` };
  }
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      date: raw.date,
      completedAt: isNonEmptyString(raw.completedAt) ? raw.completedAt : new Date().toISOString(),
      durationMinutes: Math.floor(raw.durationMinutes),
      phase: raw.phase,
      goal: raw.goal?.trim().slice(0, 160),
      taskId: raw.taskId,
      workspaceId: raw.workspaceId,
    },
  };
}

function validateDocumentTemplate(
  raw: unknown,
  fieldPath: string
): ValidationResult<DocumentTemplate> {
  if (!isPlainObject(raw)) return { ok: false, error: `Invalid template at ${fieldPath}.` };
  if (!isNonEmptyString(raw.id)) return { ok: false, error: `Missing template id at ${fieldPath}.` };
  if (!isNonEmptyString(raw.name)) return { ok: false, error: `Missing template name at ${fieldPath}.` };
  if (typeof raw.content !== 'string' || raw.content.length > 50000) {
    return { ok: false, error: `Invalid template content at ${fieldPath}.` };
  }
  const tagsRes = validateStringArray(raw.tags ?? [], `${fieldPath}.tags`);
  if (!tagsRes.ok) return tagsRes;
  return {
    ok: true,
    value: {
      id: raw.id.trim(),
      name: raw.name.trim().slice(0, 80),
      description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 160) : '',
      content: raw.content,
      tags: tagsRes.value,
      builtIn: false,
      createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : new Date().toISOString(),
    },
  };
}

function validateUniqueCollection<T extends { id: string }>(
  raw: unknown,
  fieldPath: string,
  itemValidator: (item: unknown, path: string) => ValidationResult<T>
): ValidationResult<T[]> {
  if (raw === undefined) return { ok: true, value: [] };
  if (!Array.isArray(raw)) return { ok: false, error: `Expected array at ${fieldPath}.` };
  const items: T[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < raw.length; i++) {
    const res = itemValidator(raw[i], `${fieldPath}[${i}]`);
    if (!res.ok) return res;
    if (ids.has(res.value.id)) {
      return { ok: false, error: `Duplicate identifier "${res.value.id}" in ${fieldPath}.` };
    }
    ids.add(res.value.id);
    items.push(res.value);
  }
  return { ok: true, value: items };
}

/**
 * Strictly validates a parsed full Hub backup payload.
 * Rejects unsupported schema versions, invalid enums, malformed nested records,
 * unsafe URL protocols, duplicate IDs, and dangling relationships.
 */
export function validateHubBackupPayload(
  parsed: unknown,
  options?: { preserveRunningFocus?: boolean }
): { ok: true; state: HubState } | { ok: false; error: string } {
  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Invalid THIEPN Hub backup: expected a JSON object.' };
  }

  if (parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup schemaVersion "${String(parsed.schemaVersion)}". Expected version ${CURRENT_SCHEMA_VERSION}.`,
    };
  }

  const prefsRes = validatePreferences(parsed.preferences);
  if (!prefsRes.ok) return prefsRes;

  const favRes = validateAppIdArray(parsed.favoriteAppIds ?? [], 'favoriteAppIds');
  if (!favRes.ok) return favRes;

  const pinnedRes = validateAppIdArray(parsed.pinnedAppIds ?? [], 'pinnedAppIds');
  if (!pinnedRes.ok) return pinnedRes;

  const workspacesRes = validateUniqueCollection(parsed.workspaces, 'workspaces', validateWorkspace);
  if (!workspacesRes.ok) return workspacesRes;
  const validWorkspaceIds = new Set(workspacesRes.value.map((w) => w.id));

  if (parsed.activeWorkspaceId !== undefined && parsed.activeWorkspaceId !== null) {
    if (!isNonEmptyString(parsed.activeWorkspaceId) || !validWorkspaceIds.has(parsed.activeWorkspaceId)) {
      return {
        ok: false,
        error: `activeWorkspaceId "${String(parsed.activeWorkspaceId)}" does not match any workspace in backup.`,
      };
    }
  }

  const tasksRes = validateUniqueCollection(parsed.plannerTasks, 'plannerTasks', (item, path) =>
    validatePlannerTask(item, path, validWorkspaceIds)
  );
  if (!tasksRes.ok) return tasksRes;
  const validTaskIds = new Set(tasksRes.value.map((t) => t.id));

  const inboxRes = validateUniqueCollection(parsed.inboxItems, 'inboxItems', (item, path) =>
    validateInboxItem(item, path, validWorkspaceIds)
  );
  if (!inboxRes.ok) return inboxRes;

  const docsRes = validateUniqueCollection(parsed.localDocuments, 'localDocuments', (item, path) =>
    validateLocalDocument(item, path, validWorkspaceIds)
  );
  if (!docsRes.ok) return docsRes;

  const shortcutsRes = validateUniqueCollection(parsed.customShortcuts, 'customShortcuts', (item, path) =>
    validateCustomShortcut(item, path, validWorkspaceIds)
  );
  if (!shortcutsRes.ok) return shortcutsRes;

  const sitesRes = validateUniqueCollection(parsed.externalSites, 'externalSites', (item, path) =>
    validateExternalSite(item, path, validWorkspaceIds)
  );
  if (!sitesRes.ok) return sitesRes;

  const flowsRes = validateUniqueCollection(parsed.customFlows, 'customFlows', (item, path) =>
    validateFlowDefinition(item, path, validWorkspaceIds)
  );
  if (!flowsRes.ok) return flowsRes;

  // Validate workspace.flowIds references
  const validFlowIds = new Set([...BUILT_IN_FLOW_IDS, ...flowsRes.value.map((f) => f.id)]);
  for (const ws of workspacesRes.value) {
    for (const fid of ws.flowIds) {
      if (!validFlowIds.has(fid)) {
        return {
          ok: false,
          error: `Workspace "${ws.name}" references unknown workflow "${fid}".`,
        };
      }
    }
  }

  const activityRes = validateUniqueCollection(parsed.activityHistory, 'activityHistory', (item, path) =>
    validateActivityEvent(item, path, validWorkspaceIds)
  );
  if (!activityRes.ok) return activityRes;

  const searchesRes = validateStringArray(parsed.recentSearches ?? [], 'recentSearches');
  if (!searchesRes.ok) return searchesRes;

  const atlasLinksRes = validateUniqueCollection(parsed.atlasLinks, 'atlasLinks', validateAtlasLink);
  if (!atlasLinksRes.ok) return atlasLinksRes;

  const atlasPosRes = validateAtlasPositions(parsed.atlasPositions);
  if (!atlasPosRes.ok) return atlasPosRes;

  const focusRes = validateFocusSession(
    parsed.focusSession,
    validWorkspaceIds,
    validTaskIds,
    Boolean(options?.preserveRunningFocus)
  );
  if (!focusRes.ok) return focusRes;

  const habitsRes = validateUniqueCollection(parsed.habits, 'habits', (item, path) =>
    validateHabitItem(item, path, validWorkspaceIds)
  );
  if (!habitsRes.ok) return habitsRes;

  const timeBlocksRes = validateUniqueCollection(parsed.timeBlocks, 'timeBlocks', (item, path) =>
    validateTimeBlock(item, path, validWorkspaceIds, validTaskIds)
  );
  if (!timeBlocksRes.ok) return timeBlocksRes;

  const focusLogsRes = validateUniqueCollection(parsed.focusLogs, 'focusLogs', (item, path) =>
    validateFocusLogEntry(item, path, validWorkspaceIds, validTaskIds)
  );
  if (!focusLogsRes.ok) return focusLogsRes;

  const templatesRes = validateUniqueCollection(
    parsed.documentTemplates,
    'documentTemplates',
    validateDocumentTemplate
  );
  if (!templatesRes.ok) return templatesRes;

  return {
    ok: true,
    state: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      preferences: prefsRes.value,
      favoriteAppIds: favRes.value,
      pinnedAppIds: pinnedRes.value,
      customShortcuts: shortcutsRes.value,
      externalSites: sitesRes.value,
      atlasLinks: atlasLinksRes.value,
      atlasPositions: atlasPosRes.value,
      workspaces: workspacesRes.value,
      activeWorkspaceId:
        typeof parsed.activeWorkspaceId === 'string' ? parsed.activeWorkspaceId : null,
      activityHistory: activityRes.value,
      recentSearches: searchesRes.value.slice(0, 16),
      plannerTasks: tasksRes.value,
      inboxItems: inboxRes.value,
      localDocuments: docsRes.value,
      customFlows: flowsRes.value,
      focusSession: focusRes.value,
      habits: habitsRes.value,
      timeBlocks: timeBlocksRes.value,
      focusLogs: focusLogsRes.value,
      documentTemplates: templatesRes.value,
    },
  };
}

export function validateHubBackupJson(
  raw: string,
  options?: { preserveRunningFocus?: boolean }
): { ok: true; state: HubState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(raw);
    return validateHubBackupPayload(parsed, options);
  } catch {
    return { ok: false, error: 'Could not parse backup JSON file.' };
  }
}

/**
 * Strictly validates a portable single-workspace bundle (`thiepn-workspace-v1`).
 */
export function validateWorkspaceBundleJson(
  raw: string
): { ok: true; bundle: PortableWorkspaceBundle } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Could not parse workspace JSON file.' };
  }

  if (!isPlainObject(parsed) || parsed.bundleType !== 'thiepn-workspace-v1') {
    return {
      ok: false,
      error: 'Invalid THIEPN workspace bundle: expected bundleType "thiepn-workspace-v1".',
    };
  }

  const wsRes = validateWorkspace(parsed.workspace, 'workspace');
  if (!wsRes.ok) return wsRes;

  const validWorkspaceIds = new Set([wsRes.value.id]);

  const tasksRes = validateUniqueCollection(parsed.tasks, 'tasks', (item, path) =>
    validatePlannerTask(item, path, validWorkspaceIds)
  );
  if (!tasksRes.ok) return tasksRes;

  const docsRes = validateUniqueCollection(parsed.documents, 'documents', (item, path) =>
    validateLocalDocument(item, path, validWorkspaceIds)
  );
  if (!docsRes.ok) return docsRes;

  const shortcutsRes = validateUniqueCollection(parsed.shortcuts, 'shortcuts', (item, path) =>
    validateCustomShortcut(item, path, validWorkspaceIds)
  );
  if (!shortcutsRes.ok) return shortcutsRes;

  const sitesRes = validateUniqueCollection(parsed.externalSites, 'externalSites', (item, path) =>
    validateExternalSite(item, path, validWorkspaceIds)
  );
  if (!sitesRes.ok) return sitesRes;

  const flowsRes = validateUniqueCollection(parsed.customFlows, 'customFlows', (item, path) =>
    validateFlowDefinition(item, path, validWorkspaceIds)
  );
  if (!flowsRes.ok) return flowsRes;

  const validFlowIds = new Set([...BUILT_IN_FLOW_IDS, ...flowsRes.value.map((f) => f.id)]);
  for (const fid of wsRes.value.flowIds) {
    if (!validFlowIds.has(fid)) {
      return {
        ok: false,
        error: `Workspace bundle references unknown workflow "${fid}".`,
      };
    }
  }

  const atlasLinksRes = validateUniqueCollection(parsed.atlasLinks, 'atlasLinks', validateAtlasLink);
  if (!atlasLinksRes.ok) return atlasLinksRes;

  return {
    ok: true,
    bundle: {
      bundleType: 'thiepn-workspace-v1',
      exportedAt: isNonEmptyString(parsed.exportedAt) ? parsed.exportedAt : new Date().toISOString(),
      workspace: wsRes.value,
      tasks: tasksRes.value,
      documents: docsRes.value,
      shortcuts: shortcutsRes.value,
      externalSites: sitesRes.value,
      customFlows: flowsRes.value,
      atlasLinks: atlasLinksRes.value,
    },
  };
}
