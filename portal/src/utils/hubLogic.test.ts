import { recentWork, suggestedApps, workspaceScope } from "./continuity";
import { resetHubUI, withContext } from "./store";
import {exportSingleWorkspaceBundle,mergeImportedWorkspaceBundle,parseWorkspaceBundle} from './workspaceBundle';
import {loadLocale} from '../i18n/load';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_FLOWS,
  getAppById,
  getPublicApps,
  USE_CASE_CLUSTERS,
  WORKSPACE_TEMPLATES,
} from '../data/registry';
import {
  createExternalSiteRecord,
  exportBookmarksHtml,
  extractDomainLabel,
  getDeskExternalSites,
  getDeskMatchingFlows,
  getUnifiedExternalSites,
  normalizeExternalUrl,
  parseBookmarksImport,
} from './sites';
import {
  computeContextualRecommendations,
  computeNextRecurrenceDate,
  computeResurfaceItems,
  hasReturningUserData,
} from './intelligence';
import { isHighConfidenceLocalMatch, scoreFuzzyMatch, searchHub, searchOmnibox } from './search';
import { TRANSLATIONS } from '../i18n/translations';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { PRODUCTIVITY_TRANSLATIONS } from '../i18n/productivityTranslations';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import {
  completePomodoroPhase,
  computeHabitStreaks,
  computeWeeklyReview,
  getBuiltInDocumentTemplates,
  getWeekStartIso,
  parseSmartCaptureQuery,
  toggleHabitDate,
} from './productivity';
import {
  parseMarkdownBlocks,
  toggleMarkdownCheckboxLine,
} from '../components/workbench/MarkdownPreview';
import {
  buildExternalSearchUrl,
  detectDirectUrl,
  SEARCH_CATEGORY_ORDER,
  SEARCH_PROVIDERS,
} from './portalSearch';
import {
  addDaysToDate,
  calculateDateDifference,
  convertUnit,
  evaluateMathExpression,
  getTextStats,
  transformText,
  tryInlineCalculation,
} from './utilities';
import { describeWmoCode, parseRssOrAtomXml } from './liveFeeds';
import {
  clearDocumentDraft,
  getDocumentDraft,
  NEW_DOC_DRAFT_ID,
  saveDocumentDraft,
} from './drafts';
import {
  computeRemainingFocusSeconds,
  createInitialHubState,
  createInboxItemRecord,
  createLocalDocumentRecord,
  createPlannerTaskRecord,
  createShortcutRecord,
  createWorkspaceRecord,
  getDensityPresetPatch,
  mergeImportedState,
  parseHubRoute,
  pauseFocusTimer,
  promoteInboxItemToShortcut,
  promoteInboxItemToTask,
  promoteInboxItemToWorkspaceLink,
  recordActivity,
  reorderItemsById,
  reorderList,
  reorderStringIds,
  resetFocusTimer,
  restoreDocumentRevision,
  startFocusTimer,
  syncFocusTimerTick,
  toggleInList,
  toggleTaskCompletionWithRecurrence,
  unifyLegacyShortcutsIntoSites,
  updateDocumentWithRevision,
} from './store';
import {
  applyTransferPayload,
  buildMyBriefArticles,
  buildPortableTransferPayload,
  decodeAndValidateTransferCode,
  encodeTransferCode,
  estimateTransferByteSize,
  extractTransferCode,
} from './transfer';
import { parseExternalStorageEvent, reconcileCrossTabWrite } from './sync';
import {
  validateHubBackupJson,
  validateWorkspaceBundleJson,
} from './validation';
import {
  collectSiteBangs,
  evaluateOmniboxInlineUtility,
  parseSiteBangQuery,
} from './omnibox';
import { getStarterSitesForPreset, STARTER_PRESETS } from './presets';
import {
  BoundedLruCache,
  FixedWindowRateLimiter,
  isPrivateOrReservedIp,
  parseStartPageParams,
  readResponseTextWithLimit,
  validateOutboundRssUrl,
} from './rssProxyGuard';

await Promise.all([loadLocale('en'),loadLocale('de'),loadLocale('ko')]);

test('V3.1 public catalogue preserves exact 14 apps in canonical order and valid cluster flows', () => {
  const apps = getPublicApps();
  assert.equal(apps.length, 14);
  assert.deepEqual(
    apps.map((a) => a.name),
    [
      'Notes',
      'Canvas',
      'Tiny Tools',
      'Library',
      'Manuscript',
      'PDF Studio',
      'WordStrike',
      'TBC',
      'Duel',
      'TMS60',
      'Gomoku',
      'Artikelwerk',
      'Micro Arcade',
      'VoidCut',
    ]
  );
  for (const app of apps) {
    assert.ok(app.url.startsWith('https://') && ['thiepn.dev', 'tms60.thiepn.dev'].includes(new URL(app.url).hostname), `Invalid URL for ${app.name}`);
  }
  assert.equal(getAppById('artikelwerk')?.order, 12);
  assert.equal(getAppById('nonexistent-future-app'), undefined);

  // Every use-case cluster defaultFlowId must resolve to a real built-in flow
  for (const cluster of USE_CASE_CLUSTERS) {
    assert.ok(
      BUILT_IN_FLOWS.some((f) => f.id === cluster.defaultFlowId),
      `Missing built-in flow for cluster ${cluster.id}: ${cluster.defaultFlowId}`
    );
  }
  assert.ok(WORKSPACE_TEMPLATES.length >= 4);
});

test('fuzzy search ranks exact/partial matches across EN, DE, KO and indexes tasks & inbox truthfully', () => {
  let state = createInitialHubState();
  assert.ok(scoreFuzzyMatch('manuscript', 'Manuscript') > scoreFuzzyMatch('mnscrpt', 'Manuscript'));
  assert.ok(scoreFuzzyMatch('mnscrpt', 'Manuscript') > 0);

  const germanResults = searchHub('Artikel', state, 'de');
  assert.equal(germanResults[0]?.id, 'app-artikelwerk');
  assert.equal(germanResults[0]?.action.type, 'inspect_app');
  assert.equal(germanResults[0]?.externalUrl, 'https://thiepn.dev/artikelwerk/');

  const koreanResults = searchHub('오목', state, 'ko');
  assert.ok(koreanResults.some((r) => r.id === 'app-gomoku'));

  const commandResults = searchHub('Deutsch', state, 'en');
  assert.ok(commandResults.some((r) => r.id === 'cmd-locale-de'));

  // Tasks & Inbox indexing + quick_task command
  const task = createPlannerTaskRecord({ title: 'Submit seminar thesis outline', priority: 'high' });
  const inbox = createInboxItemRecord({ kind: 'idea', title: 'Quantum notes reading list' });
  state = { ...state, plannerTasks: [task], inboxItems: [inbox] };

  const taskMatches = searchHub('seminar thesis', state, 'en');
  assert.ok(taskMatches.some((r) => r.kind === 'task' && r.action.type === 'focus_task'));
  assert.ok(taskMatches.some((r) => r.action.type === 'quick_task'));

  const inboxMatches = searchHub('Quantum', state, 'en');
  assert.ok(inboxMatches.some((r) => r.kind === 'inbox' && r.action.type === 'open_inbox'));
});

test('route parser preserves all Hub routes and deep identifiers', () => {
  assert.equal(parseHubRoute('/').section, 'gateway');
  assert.equal(parseHubRoute('/apps/voidcut').appId, 'voidcut');
  assert.equal(parseHubRoute('/today').personalMode, 'today');
  assert.equal(parseHubRoute('/focus').personalMode, 'focus');
  assert.equal(parseHubRoute('/workspaces/ws_123').workspaceId, 'ws_123');
  assert.equal(parseHubRoute('/planner').organizeTab, 'planner');
  assert.equal(parseHubRoute('/inbox').organizeTab, 'inbox');
  assert.equal(parseHubRoute('/documents').organizeTab, 'documents');
  assert.equal(parseHubRoute('/flows').organizeTab, 'flows');
  assert.equal(parseHubRoute('/account').systemTab, 'account');
  assert.equal(parseHubRoute('/connections').systemTab, 'connections');
  assert.equal(parseHubRoute('/settings').systemTab, 'settings');
  assert.equal(parseHubRoute('/about').systemTab, 'about');
});

test('recurring task date computation and completion spawning work deterministically', () => {
  assert.equal(computeNextRecurrenceDate('2026-06-10', 'daily', '2026-06-10'), '2026-06-11');
  assert.equal(computeNextRecurrenceDate('2026-06-10', 'weekly', '2026-06-10'), '2026-06-17');
  // Friday 2026-06-12 -> next weekday is Monday 2026-06-15
  assert.equal(computeNextRecurrenceDate('2026-06-12', 'weekdays', '2026-06-12'), '2026-06-15');
  // Overdue recurring task advances from todayIso, not the stale past date
  assert.equal(computeNextRecurrenceDate('2026-05-01', 'daily', '2026-06-10'), '2026-06-11');

  const recurring = createPlannerTaskRecord({
    title: 'Practice German articles',
    dueDate: '2026-06-10',
    recurrence: 'daily',
    appId: 'artikelwerk',
  });

  const nextDue = computeNextRecurrenceDate(recurring.dueDate, recurring.recurrence!, '2026-06-10');
  const res = toggleTaskCompletionWithRecurrence([recurring], recurring.id, nextDue);
  assert.ok(res.spawnedTask);
  assert.equal(res.spawnedTask?.dueDate, '2026-06-11');
  assert.equal(res.spawnedTask?.completed, false);
  assert.equal(res.spawnedTask?.appId, 'artikelwerk');
  assert.equal(res.tasks.length, 2);
});

test('deterministic resurfacing and contextual recommendations stay silent on clean state and reflect real local data', () => {
  const clean = createInitialHubState();
  assert.equal(hasReturningUserData(clean), false);
  assert.deepEqual(computeResurfaceItems(clean, '2026-06-10'), []);
  const cleanRec = computeContextualRecommendations(clean);
  assert.deepEqual(cleanRec.apps, []);
  assert.equal(cleanRec.flow, null);

  const overdue = createPlannerTaskRecord({
    title: 'Return library PDF',
    dueDate: '2026-06-08',
    priority: 'high',
  });
  const dueToday = createPlannerTaskRecord({
    title: 'Draft lab notes',
    dueDate: '2026-06-10',
  });
  const doc = createLocalDocumentRecord({ title: 'Thesis outline', content: 'Chapter 1' });
  const populated = {
    ...clean,
    pinnedAppIds: ['notes'],
    plannerTasks: [overdue, dueToday],
    localDocuments: [doc],
    focusSession: {
      ...clean.focusSession,
      customGoal: 'Finish reading',
      remainingSeconds: 600,
    },
  };

  assert.equal(hasReturningUserData(populated), true);
  const resurfaced = computeResurfaceItems(populated, '2026-06-10');
  assert.ok(resurfaced.some((i) => i.kind === 'paused_focus'));
  assert.ok(resurfaced.some((i) => i.kind === 'overdue_task'));
  assert.ok(resurfaced.some((i) => i.kind === 'due_today'));
  assert.ok(resurfaced.some((i) => i.kind === 'recent_doc'));

  const recs = computeContextualRecommendations(populated);
  assert.ok(recs.apps.length > 0);
  assert.ok(recs.apps.every((r) => r.app.id !== 'notes'));
  assert.ok(recs.flow !== null);
});

test('inbox smart URL capture, promotions (task, workspace link, shortcut), and document revisions work cleanly', () => {
  let state = createInitialHubState();
  const wsA = createWorkspaceRecord('Studies', 'university', 'Math & CS', ['notes']);
  const wsB = createWorkspaceRecord('Languages', 'language', 'German & Korean', ['artikelwerk']);
  state = { ...state, workspaces: [wsA, wsB] };

  // Smart URL auto-detection in inbox capture
  const urlItem = createInboxItemRecord({
    kind: 'note',
    title: 'https://docs.thiepn.dev/guide',
  });
  assert.equal(urlItem.kind, 'link');
  assert.equal(urlItem.url, 'https://docs.thiepn.dev/guide');
  state = { ...state, inboxItems: [urlItem] };

  const afterLinkPromo = promoteInboxItemToWorkspaceLink(state, urlItem.id, wsA.id);
  assert.equal(afterLinkPromo.inboxItems.length, 0);
  assert.equal(afterLinkPromo.workspaces[0].links.length, 1);

  const shortcutItem = createInboxItemRecord({
    kind: 'link',
    title: 'Course Portal',
    url: 'university.example.edu/portal',
  });
  state = { ...afterLinkPromo, inboxItems: [shortcutItem] };
  const afterShortcutPromo = promoteInboxItemToShortcut(state, shortcutItem.id);
  assert.equal(afterShortcutPromo.inboxItems.length, 0);
  assert.equal(afterShortcutPromo.customShortcuts.length, 1);
  assert.equal(afterShortcutPromo.customShortcuts[0].url, 'https://university.example.edu/portal');

  const reminderItem = createInboxItemRecord({
    kind: 'reminder',
    title: 'Prepare seminar slides',
    body: 'Check differential equations section',
  });
  const promoted = promoteInboxItemToTask({ ...afterShortcutPromo, inboxItems: [reminderItem] }, reminderItem.id);
  assert.equal(promoted.inboxItems.length, 0);
  assert.equal(promoted.plannerTasks[0].priority, 'high');
  assert.equal(promoted.plannerTasks[0].reminder, true);

  const reordered = reorderList([wsA, wsB], 0, 1);
  assert.equal(reordered[0].id, wsB.id);

  const doc = createLocalDocumentRecord({ title: 'Draft v1', content: 'Initial paragraph', workspaceId: wsA.id });
  const initialRevId = doc.revisions[0].id;
  const updated = updateDocumentWithRevision(doc, 'Draft v2', 'Revised paragraph', 'Edited', {
    workspaceId: wsB.id,
    associatedAppId: 'manuscript',
  });
  assert.equal(updated.revisions.length, 2);
  assert.equal(updated.workspaceId, wsB.id);
  assert.equal(updated.associatedAppId, 'manuscript');

  const restored = restoreDocumentRevision(updated, initialRevId);
  assert.equal(restored.title, 'Draft v1');
  assert.equal(restored.content, 'Initial paragraph');
  assert.equal(restored.revisions.length, 3);
});

test('portable single-workspace export and import preserves tasks, documents, shortcuts with fresh IDs', () => {
  let state = createInitialHubState();
  const ws = createWorkspaceRecord('Research Lab', 'research', 'Sources and notes', ['library', 'pdf-studio']);
  const task = createPlannerTaskRecord({ title: 'Annotate paper', workspaceId: ws.id, appId: 'pdf-studio' });
  const doc = createLocalDocumentRecord({ title: 'Literature Notes', content: 'Summary', workspaceId: ws.id });
  const sc = createShortcutRecord('ArXiv', 'https://arxiv.org', ws.id);
  state = {
    ...state,
    workspaces: [ws],
    plannerTasks: [task],
    localDocuments: [doc],
    customShortcuts: [sc],
  };

  const bundle = exportSingleWorkspaceBundle(state, ws.id);
  assert.ok(bundle);
  const parsed = parseWorkspaceBundle(JSON.stringify(bundle));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    const { nextState, newWorkspaceId } = mergeImportedWorkspaceBundle(createInitialHubState(), parsed.bundle);
    assert.notEqual(newWorkspaceId, ws.id);
    assert.equal(nextState.workspaces.length, 1);
    assert.equal(nextState.plannerTasks.length, 1);
    assert.equal(nextState.plannerTasks[0].workspaceId, newWorkspaceId);
    assert.equal(nextState.localDocuments.length, 1);
    assert.equal(nextState.localDocuments[0].workspaceId, newWorkspaceId);
    assert.equal(nextState.customShortcuts.length, 1);
  }
});

test('activity recording respects user privacy setting and backup merge validates safely', () => {
  let state = createInitialHubState();
  state = recordActivity(state, { kind: 'app_launch', title: 'Notes', appId: 'notes' });
  assert.equal(state.activityHistory.length, 1);

  const pausedState = {
    ...state,
    preferences: { ...state.preferences, recordHistory: false },
  };
  const afterPaused = recordActivity(pausedState, { kind: 'app_launch', title: 'Canvas', appId: 'canvas' });
  assert.equal(afterPaused.activityHistory.length, 1);

  assert.deepEqual(toggleInList(['notes'], 'canvas'), ['notes', 'canvas']);
  assert.deepEqual(toggleInList(['notes', 'canvas'], 'notes'), ['canvas']);

  const merged = mergeImportedState(createInitialHubState(), {
    favoriteAppIds: ['notes', 'voidcut'],
    preferences: { ...createInitialHubState().preferences, locale: 'de' },
  });
  assert.equal(merged.preferences.locale, 'de');
  assert.deepEqual(merged.favoriteAppIds, ['notes', 'voidcut']);
});

test('External sites, Workspace Desks helpers, open_site search, and portable bundles work cleanly', () => {
  // Route aliases remain intact
  assert.equal(parseHubRoute('/workbench').section, 'workspace');
  assert.equal(parseHubRoute('/workbench').personalMode, 'today');

  // URL normalization & domain extraction
  const norm = normalizeExternalUrl('developer.mozilla.org/en-US/docs');
  assert.equal(norm?.url, 'https://developer.mozilla.org/en-US/docs');
  assert.equal(norm?.hostname, 'developer.mozilla.org');
  assert.equal(normalizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(extractDomainLabel('https://www.github.com/thiepn'), 'github.com');

  let state = createInitialHubState();
  const ws = createWorkspaceRecord('Web Engineering', 'project', 'Core references and notes', ['notes', 'canvas']);
  const site = createExternalSiteRecord({
    name: 'MDN Web Docs',
    url: 'developer.mozilla.org',
    kind: 'reference',
    workspaceId: ws.id,
  });
  assert.ok(site);

  // Legacy shortcut should automatically surface without duplicating explicit site URLs
  const legacyShortcut = createShortcutRecord('ArXiv Papers', 'https://arxiv.org');
  const dupShortcut = createShortcutRecord('MDN Duplicate', 'https://developer.mozilla.org');
  const wsWithLegacyLink = {
    ...ws,
    links: [{ id: 'lnk_1', label: 'Can I Use', url: 'https://caniuse.com' }],
  };

  state = {
    ...state,
    workspaces: [wsWithLegacyLink],
    externalSites: [site!],
    customShortcuts: [legacyShortcut, dupShortcut],
  };

  assert.equal(hasReturningUserData(state), true);

  const unifiedSites = getUnifiedExternalSites(state);
  assert.equal(unifiedSites.length, 3); // MDN + ArXiv + Can I Use (duplicate MDN skipped)

  // Desk external sites combine explicit externalSites + workspace.links without duplicates
  const deskSites = getDeskExternalSites(state, wsWithLegacyLink);
  assert.equal(deskSites.length, 2);
  assert.ok(deskSites.some((s) => s.name === 'MDN Web Docs'));
  assert.ok(deskSites.some((s) => s.name === 'Can I Use'));

  // Desk matching flows rank workflows with strongest app overlap first
  const deskFlows = getDeskMatchingFlows(state, wsWithLegacyLink);
  assert.ok(deskFlows.length >= 1);
  const writingDesk = createWorkspaceRecord('Write, Reference & Publish', 'writing', 'Drafting', [
    'notes',
    'library',
    'manuscript',
    'pdf-studio',
  ]);
  const writingFlows = getDeskMatchingFlows(state, writingDesk);
  assert.equal(writingFlows[0]?.id, 'flow-writing-desk');

  // Command palette search indexes external sites with open_site action
  const siteSearch = searchHub('MDN Web', state, 'en');
  const mdnHit = siteSearch.find((r) => r.kind === 'site');
  assert.ok(mdnHit);
  assert.equal(mdnHit?.action.type, 'open_site');
  assert.equal(mdnHit?.externalUrl, 'https://developer.mozilla.org/');

  // Portable workspace bundle preserves external sites cleanly with remapped IDs
  const bundle = exportSingleWorkspaceBundle(state, ws.id);
  assert.ok(bundle);
  assert.equal(bundle?.externalSites?.length, 1);

  const parsed = parseWorkspaceBundle(JSON.stringify(bundle));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    const { nextState, newWorkspaceId } = mergeImportedWorkspaceBundle(createInitialHubState(), parsed.bundle);
    assert.equal(nextState.externalSites.length, 1);
    assert.equal(nextState.externalSites[0].workspaceId, newWorkspaceId);
    assert.notEqual(nextState.externalSites[0].id, site!.id);
  }
});

test('strict runtime validation rejects malformed or unsafe full backups and accepts valid round-tripped backups', () => {
  // Invalid JSON
  assert.equal(validateHubBackupJson('{bad json').ok, false);

  // Unsupported schemaVersion
  const base = createInitialHubState();
  assert.equal(
    validateHubBackupJson(JSON.stringify({ ...base, schemaVersion: 99 })).ok,
    false
  );

  // Invalid locale enum
  assert.equal(
    validateHubBackupJson(
      JSON.stringify({
        ...base,
        preferences: { ...base.preferences, locale: 'fr' },
      })
    ).ok,
    false
  );

  // Unsafe javascript: URL in externalSites
  assert.equal(
    validateHubBackupJson(
      JSON.stringify({
        ...base,
        externalSites: [
          {
            id: 'site_bad',
            name: 'XSS',
            url: 'javascript:alert(1)',
            kind: 'reference',
            createdAt: new Date().toISOString(),
          },
        ],
      })
    ).ok,
    false
  );

  // Dangling activeWorkspaceId relationship
  assert.equal(
    validateHubBackupJson(
      JSON.stringify({
        ...base,
        activeWorkspaceId: 'ws_missing',
      })
    ).ok,
    false
  );

  // Unknown canonical app ID in favorites
  assert.equal(
    validateHubBackupJson(
      JSON.stringify({
        ...base,
        favoriteAppIds: ['not-a-v31-app'],
      })
    ).ok,
    false
  );

  // Duplicate task IDs
  const t1 = createPlannerTaskRecord({ title: 'One' });
  assert.equal(
    validateHubBackupJson(
      JSON.stringify({
        ...base,
        plannerTasks: [t1, { ...t1 }],
      })
    ).ok,
    false
  );

  // Valid populated backup passes
  const ws = createWorkspaceRecord('Thesis', 'research', 'Drafting', ['notes', 'manuscript']);
  const validState = {
    ...base,
    activeWorkspaceId: ws.id,
    workspaces: [ws],
    favoriteAppIds: ['notes'],
    plannerTasks: [createPlannerTaskRecord({ title: 'Write chapter 1', workspaceId: ws.id, appId: 'manuscript' })],
  };
  const validResult = validateHubBackupJson(JSON.stringify(validState));
  assert.equal(validResult.ok, true);
});

test('portable workspace bundles export, validate, and remap custom workflows and forcedWorkspaceId cleanly', () => {
  let state = createInitialHubState();
  const ws = createWorkspaceRecord('Exam Sprint', 'university', 'Revision workflow', ['notes', 'wordstrike']);
  const customFlow = {
    id: 'flow_exam_1',
    name: 'Daily Exam Drill',
    description: 'Review cards then summarize notes',
    workspaceId: ws.id,
    steps: [
      { id: 'stp_1', kind: 'app' as const, label: 'Open WordStrike', appId: 'wordstrike', url: 'https://wordstrike.thiepn.dev' },
      { id: 'stp_2', kind: 'app' as const, label: 'Summarize in Notes', appId: 'notes', url: 'https://notes.thiepn.dev' },
    ],
    builtIn: false,
  };
  const wsWithFlow = { ...ws, flowIds: [customFlow.id] };
  state = {
    ...state,
    workspaces: [wsWithFlow],
    customFlows: [customFlow],
  };

  const bundle = exportSingleWorkspaceBundle(state, wsWithFlow.id);
  assert.ok(bundle);
  assert.equal(bundle?.customFlows?.length, 1);

  // Reject unsafe URL inside bundle custom flow step
  const poisoned = structuredClone(bundle!);
  poisoned.customFlows![0].steps[0].url = 'javascript:alert(1)';
  assert.equal(validateWorkspaceBundleJson(JSON.stringify(poisoned)).ok, false);

  // Valid bundle imports with synchronously pre-generated forcedWorkspaceId and remapped flow/step IDs
  const validated = validateWorkspaceBundleJson(JSON.stringify(bundle));
  assert.equal(validated.ok, true);
  if (validated.ok) {
    const forcedId = 'ws_precomputed_sync_id';
    const { nextState, newWorkspaceId } = mergeImportedWorkspaceBundle(
      createInitialHubState(),
      validated.bundle,
      forcedId
    );
    assert.equal(newWorkspaceId, forcedId);
    assert.equal(nextState.workspaces[0].id, forcedId);
    assert.equal(nextState.customFlows.length, 1);
    const importedFlow = nextState.customFlows[0];
    assert.notEqual(importedFlow.id, customFlow.id);
    assert.equal(importedFlow.workspaceId, forcedId);
    assert.deepEqual(nextState.workspaces[0].flowIds, [importedFlow.id]);
    assert.notEqual(importedFlow.steps[0].id, 'stp_1');
  }
});

test('reopening and re-completing a recurring task never creates duplicate next occurrences', () => {
  const recurring = createPlannerTaskRecord({
    title: 'Daily Korean vocab review',
    dueDate: '2026-06-10',
    recurrence: 'daily',
    appId: 'wordstrike',
  });

  // First completion spawns next occurrence
  const first = toggleTaskCompletionWithRecurrence([recurring], recurring.id, '2026-06-11');
  assert.equal(first.tasks.length, 2);
  assert.ok(first.spawnedTask);
  const completedTask = first.tasks.find((t) => t.id === recurring.id)!;
  assert.equal(completedTask.completed, true);
  assert.equal(completedTask.recurrenceSpawnedTaskId, first.spawnedTask?.id);

  // Reopen the completed task
  const reopened = toggleTaskCompletionWithRecurrence(first.tasks, recurring.id, '2026-06-11');
  assert.equal(reopened.tasks.length, 2);
  assert.equal(reopened.spawnedTask, undefined);
  assert.equal(reopened.tasks.find((t) => t.id === recurring.id)?.completed, false);

  // Complete it a second time -> must NOT spawn a duplicate!
  const second = toggleTaskCompletionWithRecurrence(reopened.tasks, recurring.id, '2026-06-11');
  assert.equal(second.tasks.length, 2);
  assert.equal(second.spawnedTask, undefined);
  assert.equal(second.tasks.find((t) => t.id === recurring.id)?.completed, true);
});

test('timestamp-based Focus timer stays accurate across background throttling and device sleep', () => {
  const base = createInitialHubState().focusSession;
  const t0 = 1_700_000_000_000;
  const started = startFocusTimer(base, t0);
  assert.equal(started.isRunning, true);
  assert.equal(started.endsAt, t0 + 25 * 60 * 1000);

  // Simulate browser throttling / device sleep for 125 seconds
  const afterSleep = syncFocusTimerTick(started, t0 + 125_000);
  assert.equal(afterSleep.completed, false);
  assert.equal(afterSleep.session.remainingSeconds, 25 * 60 - 125);
  assert.equal(computeRemainingFocusSeconds(started, t0 + 125_000), 25 * 60 - 125);

  // Pause preserves exact elapsed time and clears endsAt
  const paused = pauseFocusTimer(started, t0 + 125_000);
  assert.equal(paused.isRunning, false);
  assert.equal(paused.endsAt, undefined);
  assert.equal(paused.remainingSeconds, 25 * 60 - 125);

  // Passing endsAt completes cleanly at 0 remaining seconds
  const finished = syncFocusTimerTick(started, t0 + 26 * 60 * 1000);
  assert.equal(finished.completed, true);
  assert.equal(finished.session.isRunning, false);
  assert.equal(finished.session.endsAt, undefined);
  assert.equal(finished.session.remainingSeconds, 0);

  // Reset helper
  const reset = resetFocusTimer(started, 45);
  assert.equal(reset.durationMinutes, 45);
  assert.equal(reset.remainingSeconds, 45 * 60);
  assert.equal(reset.isRunning, false);
  assert.equal(reset.endsAt, undefined);
});

test('document drafts persist, restore, and clear cleanly in isolated storage', () => {
  const backing = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return backing.size;
    },
    clear() {
      backing.clear();
    },
    getItem(key: string) {
      return backing.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(backing.keys())[index] ?? null;
    },
    removeItem(key: string) {
      backing.delete(key);
    },
    setItem(key: string, value: string) {
      backing.set(key, value);
    },
  };

  saveDocumentDraft(
    {
      docId: NEW_DOC_DRAFT_ID,
      title: 'Unsaved Research Outline',
      content: 'Key points before accidental reload',
      workspaceId: 'ws_1',
      associatedAppId: 'manuscript',
    },
    mockStorage
  );

  const restored = getDocumentDraft(NEW_DOC_DRAFT_ID, mockStorage);
  assert.ok(restored);
  assert.equal(restored?.title, 'Unsaved Research Outline');
  assert.equal(restored?.content, 'Key points before accidental reload');

  clearDocumentDraft(NEW_DOC_DRAFT_ID, mockStorage);
  assert.equal(getDocumentDraft(NEW_DOC_DRAFT_ID, mockStorage), null);
});

test('cross-tab sync detects external overwrites without silently clobbering newer storage data', () => {
  const backing = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return backing.size;
    },
    clear() {
      backing.clear();
    },
    getItem(key: string) {
      return backing.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(backing.keys())[index] ?? null;
    },
    removeItem(key: string) {
      backing.delete(key);
    },
    setItem(key: string, value: string) {
      backing.set(key, value);
    },
  };

  const tabAInitial = JSON.stringify(createInitialHubState());
  const tabBState = {
    ...createInitialHubState(),
    favoriteAppIds: ['voidcut'],
  };
  const tabBSerialized = JSON.stringify(tabBState);

  // Tab B already wrote newer state into localStorage
  mockStorage.setItem('thiepn_hub_v1_state', tabBSerialized);

  // Tab A attempts to write based on its stale snapshot -> conflict detected, storage NOT clobbered
  const tabALocalState = {
    ...createInitialHubState(),
    favoriteAppIds: ['notes'],
  };
  const outcome = reconcileCrossTabWrite({
    nextState: tabALocalState,
    lastKnownSerialized: tabAInitial,
    storage: mockStorage,
  });
  assert.equal(outcome.status, 'conflict');
  assert.equal(mockStorage.getItem('thiepn_hub_v1_state'), tabBSerialized);

  // Storage event parser validates incoming external state
  const parsedEvent = parseExternalStorageEvent({
    key: 'thiepn_hub_v1_state',
    newValue: tabBSerialized,
    lastKnownSerialized: tabAInitial,
  });
  assert.equal(parsedEvent.ok, true);
  if (parsedEvent.ok) {
    assert.deepEqual(parsedEvent.state.favoriteAppIds, ['voidcut']);
  }
  const invalidEvent = parseExternalStorageEvent({
    key: 'thiepn_hub_v1_state',
    newValue: '{"schemaVersion":999}',
    lastKnownSerialized: tabAInitial,
  });
  assert.equal(invalidEvent.ok, false);
});

test('EN, DE, and KO translation dictionaries maintain 100% key parity with non-empty strings', () => {
  const collectKeys = (obj: Record<string, unknown>, prefix = ''): string[] => {
    const keys: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const full = prefix ? `${prefix}.${k}` : k;
      if (Array.isArray(v)) {
        assert.ok(v.length > 0, `Empty translation array at ${full}`);
        for (const item of v) {
          assert.equal(typeof item, 'string', `Expected string item in array at ${full}`);
          assert.ok((item as string).trim().length > 0, `Empty string item in array at ${full}`);
        }
        keys.push(`${full}[${v.length}]`);
      } else if (v && typeof v === 'object') {
        keys.push(...collectKeys(v as Record<string, unknown>, full));
      } else {
        assert.equal(typeof v, 'string', `Expected string at ${full}`);
        assert.ok((v as string).trim().length > 0, `Empty translation string at ${full}`);
        keys.push(full);
      }
    }
    return keys.sort();
  };

  const enKeys = collectKeys(TRANSLATIONS.en as unknown as Record<string, unknown>);
  const deKeys = collectKeys(TRANSLATIONS.de as unknown as Record<string, unknown>);
  const koKeys = collectKeys(TRANSLATIONS.ko as unknown as Record<string, unknown>);

  assert.deepEqual(deKeys, enKeys);
  assert.deepEqual(koKeys, enKeys);

  // Portal dictionary 100% EN / DE / KO key parity
  const portalEn = collectKeys(PORTAL_TRANSLATIONS.en as unknown as Record<string, unknown>);
  const portalDe = collectKeys(PORTAL_TRANSLATIONS.de as unknown as Record<string, unknown>);
  const portalKo = collectKeys(PORTAL_TRANSLATIONS.ko as unknown as Record<string, unknown>);
  assert.deepEqual(portalDe, portalEn);
  assert.deepEqual(portalKo, portalEn);
});

test('portal universal search providers, categories, direct URL detection, and inline calculation work cleanly', () => {
  assert.ok(SEARCH_PROVIDERS.length >= 6);
  assert.ok(SEARCH_CATEGORY_ORDER.includes('scholar'));
  assert.ok(SEARCH_CATEGORY_ORDER.includes('translate'));

  // Direct URL detection accepts domains and ignores math/spaces/unsafe schemes
  assert.equal(detectDirectUrl('github.com/thiepn')?.url, 'https://github.com/thiepn');
  assert.equal(detectDirectUrl('https://www.naver.com')?.hostname, 'naver.com');
  assert.equal(detectDirectUrl('42 * 12'), null);
  assert.equal(detectDirectUrl('javascript:alert(1)'), null);
  assert.equal(detectDirectUrl('two words.com'), null);

  // External search URL building across providers and categories
  const naverNews = buildExternalSearchUrl('서울 날씨', 'naver', 'news', 'ko');
  assert.ok(naverNews.startsWith('https://search.naver.com/'));
  const googleScholar = buildExternalSearchUrl('transformer architecture', 'google', 'scholar', 'en');
  assert.ok(googleScholar.includes('scholar.google.com'));
  const ddgWeb = buildExternalSearchUrl('TypeScript', 'duckduckgo', 'web', 'en');
  assert.ok(ddgWeb.includes('duckduckgo.com'));

  // Unified searchHub returns inline calc, direct URL, and external search entries
  const state = createInitialHubState();
  const calcRes = searchHub('42 * 12', state, 'en');
  assert.equal(calcRes[0]?.kind, 'calc');
  assert.equal(calcRes[0]?.title, '= 504');

  const urlRes = searchHub('github.com', state, 'en');
  assert.ok(urlRes.some((r) => r.action.type === 'direct_url' && r.externalUrl === 'https://github.com/'));
});

test('everyday utilities: safe math parser, unit conversions, date math, and text transforms', () => {
  const m1 = evaluateMathExpression('(10 + 5) * 2 - 4 / 2');
  assert.equal(m1.ok, true);
  if (m1.ok) assert.equal(m1.value, 28);

  const m2 = evaluateMathExpression('2^10');
  assert.equal(m2.ok, true);
  if (m2.ok) assert.equal(m2.value, 1024);

  assert.equal(evaluateMathExpression('1 / 0').ok, false);
  assert.equal(evaluateMathExpression('alert(1)').ok, false);
  assert.equal(tryInlineCalculation('12345'), null);
  assert.equal(tryInlineCalculation('100 * 1.19')?.value, 119);

  // Unit conversions
  assert.equal(convertUnit(100, 'c', 'f', 'temperature'), 212);
  assert.equal(convertUnit(0, 'c', 'k', 'temperature'), 273.15);
  assert.equal(convertUnit(1, 'km', 'm', 'length'), 1000);
  assert.equal(convertUnit(1, 'gb', 'mb', 'data'), 1024);

  // Date calculations
  const diff = calculateDateDifference('2026-06-01', '2026-06-15');
  assert.deepEqual(diff, { days: 14, weeks: 2, remainingDays: 0 });
  assert.equal(addDaysToDate('2026-06-01', 10), '2026-06-11');
  assert.equal(addDaysToDate('2026-06-01', -1), '2026-05-31');

  // Text tools
  assert.equal(transformText('Hello World 2026!', 'slug'), 'hello-world-2026');
  assert.equal(transformText('a\nb\na\nc', 'dedupe'), 'a\nb\nc');
  assert.deepEqual(getTextStats('one two\nthree'), { words: 3, chars: 13, lines: 2 });
});

test('RSS 2.0 and Atom 1.0 XML parser, WMO weather descriptions, and HTML/JSON bookmark import/export', () => {
  const sampleRss = `<?xml version="1.0"?><rss version="2.0"><channel>
    <item><title><![CDATA[Portal Release & Notes]]></title><link>https://example.org/post-1</link><description>Summary text</description></item>
    <item><title>Unsafe</title><link>javascript:alert(1)</link></item>
  </channel></rss>`;
  const rssItems = parseRssOrAtomXml(sampleRss, 'Example');
  assert.equal(rssItems.length, 1);
  assert.equal(rssItems[0].title, 'Portal Release & Notes');
  assert.equal(rssItems[0].url, 'https://example.org/post-1');

  const sampleAtom = `<feed xmlns="http://www.w3.org/2005/Atom">
    <entry><title>Atom Story</title><link href="https://atom.example.org/1" /><updated>2026-06-10T10:00:00Z</updated></entry>
  </feed>`;
  const atomItems = parseRssOrAtomXml(sampleAtom, 'AtomFeed');
  assert.equal(atomItems.length, 1);
  assert.equal(atomItems[0].url, 'https://atom.example.org/1');

  assert.equal(describeWmoCode(0, 'en'), 'Clear sky');
  assert.equal(describeWmoCode(0, 'de'), 'Klarer Himmel');
  assert.equal(describeWmoCode(0, 'ko'), '맑음');

  // Bookmark HTML export & round-trip import with unsafe URL filtering
  const site = createExternalSiteRecord({
    name: 'GitHub',
    url: 'https://github.com',
    category: 'programming',
  })!;
  const html = exportBookmarksHtml([site]);
  assert.ok(html.includes('NETSCAPE-Bookmark-file-1'));
  const imported = parseBookmarksImport(
    `${html}<A HREF="javascript:alert(1)">Bad</A><A HREF="https://wikipedia.org">Wiki</A>`
  );
  assert.equal(imported.length, 2);
  assert.ok(imported.some((b) => b.name === 'GitHub'));
  assert.ok(imported.some((b) => b.name === 'Wiki'));
});

test('backup validation strictly checks portal preferences while remaining backward compatible with legacy v1 backups', () => {
  const base = createInitialHubState();

  // Legacy v1 backup without preferences.portal must still pass cleanly
  const legacy = structuredClone(base);
  delete legacy.preferences.portal;
  const legacyRes = validateHubBackupJson(JSON.stringify(legacy));
  assert.equal(legacyRes.ok, true);

  // Invalid search provider must be rejected
  const badProvider = structuredClone(base);
  (badProvider.preferences.portal as unknown as { searchProvider: string }).searchProvider = 'unknown-engine';
  assert.equal(validateHubBackupJson(JSON.stringify(badProvider)).ok, false);

  // Unsafe custom RSS feed URL must be rejected
  const badFeed = structuredClone(base);
  badFeed.preferences.portal!.customFeeds = [
    { id: 'f1', name: 'Bad', url: 'javascript:alert(1)', enabled: true },
  ];
  assert.equal(validateHubBackupJson(JSON.stringify(badFeed)).ok, false);
});

test('THIEPN Ultimate Omnibox parses built-in & custom @bangs and evaluates inline FX, units, math, world clocks, and translate', () => {
  const customSite = createExternalSiteRecord({
    name: 'Rust Docs',
    url: 'https://docs.rs',
    boardId: 'build',
    searchBang: 'rs',
    searchTemplateUrl: 'https://docs.rs/releases/search?query={query}',
  })!;
  const bangs = collectSiteBangs([customSite], 'en');
  assert.ok(bangs.some((b) => b.bang === 'rs' && b.custom === true));

  const yt = parseSiteBangQuery('@yt lo-fi study', [customSite], 'en');
  assert.ok(yt);
  assert.equal(yt?.bang.bang, 'yt');
  assert.ok(yt?.url.includes('youtube.com/results?search_query=lo-fi%20study'));

  const custom = parseSiteBangQuery('@rs serde', [customSite], 'en');
  assert.ok(custom);
  assert.equal(custom?.url, 'https://docs.rs/releases/search?query=serde');

  const fx = evaluateOmniboxInlineUtility('250 eur to krw', {
    locale: 'en',
    eurRates: {
      base: 'EUR',
      date: '2026-06-10',
      rates: { EUR: 1, KRW: 1500, USD: 1.1 },
      fetchedAt: '2026-06-10T00:00:00Z',
    },
  });
  assert.equal(fx?.kind, 'currency');
  assert.ok(fx?.primary.includes('375,000') || fx?.primary.includes('375.000'));

  const unit = evaluateOmniboxInlineUtility('100 km to mi');
  assert.equal(unit?.kind, 'unit');
  assert.ok(unit?.primary.includes('62.1'));

  const clock = evaluateOmniboxInlineUtility('time seoul', { locale: 'en' });
  assert.equal(clock?.kind, 'time');
  assert.ok(clock?.primary.includes('Seoul'));

  const tr = evaluateOmniboxInlineUtility('tr hello world', { locale: 'ko' });
  assert.equal(tr?.kind, 'translate');
  assert.ok(tr?.kind === 'translate' && tr.url.includes('papago.naver.com'));
});

test('THIEPN Ultimate starter presets, /boards route, and SSRF outbound RSS proxy guard behave strictly', () => {
  // /boards route parsing
  assert.equal(parseHubRoute('/boards').section, 'boards');
  assert.equal(parseHubRoute('/bookmarks').section, 'boards');
  assert.equal(parseHubRoute('/suite').section, 'directory');

  // Starter presets produce localized sites without polluting initial clean HubState
  const clean = createInitialHubState();
  assert.equal(clean.externalSites.length, 0);
  const devSites = getStarterSitesForPreset('developer', 'en');
  assert.ok(devSites.length >= 5);
  assert.ok(devSites.some((s) => s.searchBang?.replace(/^@+/, '') === 'gh'));
  const koGeneral = getStarterSitesForPreset('general', 'ko');
  assert.ok(koGeneral.some((s) => s.name === 'NAVER'));
  assert.ok(STARTER_PRESETS.student.pinnedAppIds.length >= 3);

  // SSRF guard blocks loopback, private ranges, cloud metadata, and non-HTTP schemes
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);

  assert.equal(validateOutboundRssUrl('http://127.0.0.1/feed').ok, false);
  assert.equal(validateOutboundRssUrl('http://localhost:3000/api/rss').ok, false);
  assert.equal(validateOutboundRssUrl('http://169.254.169.254/latest/meta-data/').ok, false);
  assert.equal(validateOutboundRssUrl('file:///etc/passwd').ok, false);
  assert.equal(validateOutboundRssUrl('https://feeds.bbci.co.uk/news/world/rss.xml').ok, true);
});

test('Homepage Elevation: RSS HTTPS thumbnail extraction, drag-and-drop ID reordering, and atmosphere/readLater validation', () => {
  const xmlWithImages = `<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
    <item>
      <title>BBC Story</title>
      <link>https://www.bbc.com/news/1</link>
      <media:thumbnail url="https://ichef.bbci.co.uk/news/976/cpsprodpb/sample.jpg" />
    </item>
    <item>
      <title>Enclosure Story</title>
      <link>https://example.org/2</link>
      <enclosure url="https://cdn.example.org/hero.webp" type="image/webp" />
    </item>
    <item>
      <title>Tracking Pixel Ignored</title>
      <link>https://example.org/3</link>
      <description><![CDATA[<img src="https://ads.example.org/pixel.gif?width=1x1" /> Body copy]]></description>
    </item>
    <item>
      <title>HTTP Image Ignored</title>
      <link>https://example.org/4</link>
      <media:content url="http://insecure.example.org/photo.jpg" medium="image" />
    </item>
  </channel></rss>`;

  const parsed = parseRssOrAtomXml(xmlWithImages, 'BBC');
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].imageUrl, 'https://ichef.bbci.co.uk/news/976/cpsprodpb/sample.jpg');
  assert.equal(parsed[1].imageUrl, 'https://cdn.example.org/hero.webp');
  assert.equal(parsed[2].imageUrl, undefined);
  assert.equal(parsed[3].imageUrl, undefined);

  const reorderedObjs = reorderItemsById(
    [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
    'd',
    'b'
  );
  assert.deepEqual(
    reorderedObjs.map((x) => x.id),
    ['a', 'd', 'b', 'c']
  );
  assert.deepEqual(reorderStringIds(['notes', 'canvas', 'library'], 'library', 'notes'), [
    'library',
    'notes',
    'canvas',
  ]);
  assert.deepEqual(reorderStringIds(['notes', 'canvas'], 'missing', 'notes'), ['notes', 'canvas']);

  const valid = createInitialHubState();
  valid.preferences.portal!.atmosphere = 'scenic';
  valid.preferences.portal!.activeNewsTab = 'saved';
  valid.preferences.portal!.scratchpad = 'Draft agenda for afternoon review';
  valid.preferences.portal!.readLater = [
    {
      id: 'rl_1',
      title: 'Deep Dive on Web Standards',
      url: 'https://developer.mozilla.org/en-US/',
      source: 'MDN',
      savedAt: '2026-12-10T10:00:00.000Z',
      imageUrl: 'https://developer.mozilla.org/mdn-social-share.png',
    },
  ];
  assert.equal(validateHubBackupJson(JSON.stringify(valid)).ok, true);

  const badAtmosphere = structuredClone(valid);
  (badAtmosphere.preferences.portal as unknown as { atmosphere: string }).atmosphere = 'neon';
  assert.equal(validateHubBackupJson(JSON.stringify(badAtmosphere)).ok, false);

  const badReadLaterUrl = structuredClone(valid);
  badReadLaterUrl.preferences.portal!.readLater = [
    {
      id: 'rl_bad',
      title: 'Unsafe',
      url: 'javascript:alert(1)',
      source: 'Evil',
      savedAt: '2026-12-10T10:00:00.000Z',
    },
  ];
  assert.equal(validateHubBackupJson(JSON.stringify(badReadLaterUrl)).ok, false);

  const enUltimateKeys = Object.keys(PORTAL_TRANSLATIONS.en.ultimate).sort();
  assert.deepEqual(Object.keys(PORTAL_TRANSLATIONS.de.ultimate).sort(), enUltimateKeys);
  assert.deepEqual(Object.keys(PORTAL_TRANSLATIONS.ko.ultimate).sort(), enUltimateKeys);
});

test('Productivity Suite: habit streaks (daily & weekdays), Pomodoro cycle transitions, and Smart Capture EN/DE/KO', () => {
  const dailyHabit = {
    id: 'h1',
    title: 'Read 20 pages',
    cadence: 'daily' as const,
    createdAt: '2026-12-01T00:00:00Z',
    completedDates: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-09', '2026-12-10', '2026-12-11'],
    archived: false,
  };
  const dailyStreak = computeHabitStreaks(dailyHabit, '2026-12-11');
  assert.equal(dailyStreak.completedToday, true);
  assert.equal(dailyStreak.currentStreak, 3);
  assert.equal(dailyStreak.bestStreak, 4);

  const toggledOff = toggleHabitDate(dailyHabit, '2026-12-11');
  assert.equal(toggledOff.completedDates.includes('2026-12-11'), false);

  const weekdayHabit = {
    cadence: 'weekdays' as const,
    completedDates: ['2026-12-10', '2026-12-11', '2026-12-14'],
  };
  const wdStreak = computeHabitStreaks(weekdayHabit, '2026-12-14');
  assert.equal(wdStreak.currentStreak, 3);
  assert.equal(wdStreak.bestStreak, 3);

  const baseSession = createInitialHubState().focusSession;
  baseSession.customGoal = 'Write report';
  const c1 = completePomodoroPhase(baseSession, Date.UTC(2026, 11, 11, 10, 0), '2026-12-11');
  assert.equal(c1.nextSession.phase, 'short_break');
  assert.equal(c1.nextSession.completedFocusCycles, 1);
  assert.equal(c1.logEntry?.durationMinutes, 25);
  assert.equal(c1.logEntry?.goal, 'Write report');

  const c4 = completePomodoroPhase(
    { ...baseSession, completedFocusCycles: 3, phase: 'focus' },
    Date.UTC(2026, 11, 11, 12, 0),
    '2026-12-11'
  );
  assert.equal(c4.nextSession.phase, 'long_break');
  assert.equal(c4.nextSession.completedFocusCycles, 4);
  assert.equal(c4.nextSession.remainingSeconds, 15 * 60);

  const refNow = new Date(2026, 11, 11, 9, 0, 0);
  const tEn = parseSmartCaptureQuery('task Review slides tomorrow 14:30 !high #work #q4', refNow);
  assert.equal(tEn?.kind, 'task');
  if (tEn?.kind === 'task') {
    assert.equal(tEn.title, 'Review slides');
    assert.equal(tEn.dueDate, '2026-12-12');
    assert.equal(tEn.dueTime, '14:30');
    assert.equal(tEn.priority, 'high');
    assert.deepEqual(tEn.tags, ['work', 'q4']);
  }

  const tDe = parseSmartCaptureQuery('task Bericht senden morgen 3pm !p1 #arbeit', refNow);
  assert.equal(tDe?.kind, 'task');
  if (tDe?.kind === 'task') {
    assert.equal(tDe.dueDate, '2026-12-12');
    assert.equal(tDe.dueTime, '15:00');
    assert.equal(tDe.priority, 'high');
    assert.deepEqual(tDe.tags, ['arbeit']);
  }

  const tKo = parseSmartCaptureQuery('할일 발표 준비 내일 #업무', refNow);
  assert.equal(tKo?.kind, 'task');
  if (tKo?.kind === 'task') {
    assert.equal(tKo.title, '발표 준비');
    assert.equal(tKo.dueDate, '2026-12-12');
    assert.deepEqual(tKo.tags, ['업무']);
  }

  const blk = parseSmartCaptureQuery('block 10:00-11:30 Deep coding', refNow);
  assert.equal(blk?.kind, 'block');
  if (blk?.kind === 'block') {
    assert.equal(blk.startMinutes, 600);
    assert.equal(blk.endMinutes, 690);
    assert.equal(blk.title, 'Deep coding');
  }

  const hab = parseSmartCaptureQuery('habit Read 20 pages', refNow);
  assert.deepEqual(hab, { kind: 'habit', title: 'Read 20 pages' });

  const foc = parseSmartCaptureQuery('focus 45m Draft proposal', refNow);
  assert.deepEqual(foc, { kind: 'focus', durationMinutes: 45, goal: 'Draft proposal' });
});

test('Productivity Suite: Weekly Review aggregator, safe Markdown AST & checkbox toggle, templates, backup validation, and i18n parity', () => {
  const revRoute = parseHubRoute('/review');
  assert.equal(revRoute.section, 'workspace');
  assert.equal(revRoute.personalMode, 'review');

  const state = createInitialHubState();
  const wsId = 'ws_dev';
  state.workspaces.push({
    id: wsId,
    name: 'Engineering',
    purpose: 'project',
    description: 'Dev',
    appIds: [],
    flowIds: [],
    links: [],
    archived: false,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  });
  state.plannerTasks.push({
    ...createPlannerTaskRecord({ title: 'Ship v2', priority: 'high', workspaceId: wsId, tags: ['release'] }),
    completed: true,
    status: 'done',
    completedAt: '2026-12-10T15:00:00Z',
  });
  state.habits = [
    {
      id: 'h1',
      title: 'Walk 30m',
      cadence: 'daily',
      createdAt: '2026-12-01T00:00:00Z',
      completedDates: ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'],
      archived: false,
    },
  ];
  state.focusLogs = [
    {
      id: 'fl1',
      date: '2026-12-10',
      completedAt: '2026-12-10T11:00:00Z',
      durationMinutes: 25,
      phase: 'focus',
      workspaceId: wsId,
    },
    {
      id: 'fl2',
      date: '2026-12-11',
      completedAt: '2026-12-11T11:00:00Z',
      durationMinutes: 45,
      phase: 'focus',
      workspaceId: wsId,
    },
  ];
  state.timeBlocks = [
    {
      id: 'tb1',
      date: '2026-12-11',
      startMinutes: 540,
      endMinutes: 660,
      title: 'Deep work',
      category: 'focus',
      completed: false,
    },
  ];

  const weekStart = getWeekStartIso('2026-12-11');
  assert.equal(weekStart, '2026-12-07');
  const review = computeWeeklyReview(state, weekStart, '2026-12-11');
  assert.equal(review.totalFocusMinutes, 70);
  assert.equal(review.totalFocusSessions, 2);
  assert.equal(review.totalTasksCompleted, 1);
  assert.equal(review.totalTimeBlockedMinutes, 120);
  assert.equal(review.overallHabitRate, 100);
  assert.equal(review.workspaceBreakdown[0]?.name, 'Engineering');

  const md = '# Title\n- [ ] First task\n- [x] Done task\n```ts\nconst x = 1;\n```';
  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0]?.type, 'heading');
  assert.equal(blocks[1]?.type, 'list');
  if (blocks[1]?.type === 'list') {
    assert.equal(blocks[1].items[0]?.checked, false);
    assert.equal(blocks[1].items[1]?.checked, true);
  }
  assert.equal(blocks[2]?.type, 'code');
  const toggled = toggleMarkdownCheckboxLine(md, 1);
  assert.ok(toggled.includes('- [x] First task'));

  assert.equal(getBuiltInDocumentTemplates('en').length, 5);
  assert.equal(getBuiltInDocumentTemplates('de').length, 5);
  assert.equal(getBuiltInDocumentTemplates('ko').length, 5);

  assert.equal(validateHubBackupJson(JSON.stringify(state)).ok, true);

  const badTimeBlock = structuredClone(state);
  badTimeBlock.timeBlocks = [
    {
      id: 'bad',
      date: '2026-12-11',
      startMinutes: 600,
      endMinutes: 500,
      title: 'Invalid',
      category: 'focus',
      completed: false,
    },
  ];
  assert.equal(validateHubBackupJson(JSON.stringify(badTimeBlock)).ok, false);

  const badHabit = structuredClone(state);
  (badHabit.habits![0] as unknown as { cadence: string }).cadence = 'hourly';
  assert.equal(validateHubBackupJson(JSON.stringify(badHabit)).ok, false);

  const enTopKeys = Object.keys(PRODUCTIVITY_TRANSLATIONS.en).sort();
  assert.deepEqual(Object.keys(PRODUCTIVITY_TRANSLATIONS.de).sort(), enTopKeys);
  assert.deepEqual(Object.keys(PRODUCTIVITY_TRANSLATIONS.ko).sort(), enTopKeys);
  for (const section of enTopKeys as Array<keyof typeof PRODUCTIVITY_TRANSLATIONS.en>) {
    const enSub = Object.keys(PRODUCTIVITY_TRANSLATIONS.en[section]).sort();
    assert.deepEqual(Object.keys(PRODUCTIVITY_TRANSLATIONS.de[section]).sort(), enSub);
    assert.deepEqual(Object.keys(PRODUCTIVITY_TRANSLATIONS.ko[section]).sort(), enSub);
  }
});

test('Convergence density presets, mixed site-and-app collections, and preference validation', () => {
  const focusPatch = getDensityPresetPatch('focus');
  assert.equal(focusPatch.densityPreset, 'focus');
  assert.equal(focusPatch.enabledModules?.feeds, false);
  assert.equal(focusPatch.enabledModules?.websites, true);
  assert.equal(focusPatch.enabledModules?.apps, true);

  const balancedPatch = getDensityPresetPatch('balanced');
  assert.equal(balancedPatch.densityPreset, 'balanced');
  assert.equal(balancedPatch.enabledModules?.feeds, true);
  assert.equal(balancedPatch.newsCompact, true);

  const commandPatch = getDensityPresetPatch('command');
  assert.equal(commandPatch.densityPreset, 'command');
  assert.equal(commandPatch.launcherView, 'grid');
  assert.equal(commandPatch.newsCompact, true);
  assert.equal(commandPatch.enabledModules?.utilities, true);

  const state = createInitialHubState();
  state.preferences.portal = {
    ...state.preferences.portal!,
    customBoards: [
      {
        id: 'brd-study',
        name: 'Study Suite',
        description: 'Docs and research tools',
        appIds: ['notes', 'library', 'pdf-studio'],
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    ],
    densityPreset: 'focus',
    launcherView: 'tiles',
    launcherTab: 'collections',
    newsCompact: true,
    autoFocusOmnibox: true,
  };
  assert.equal(validateHubBackupJson(JSON.stringify(state)).ok, true);

  const badBoardApp = structuredClone(state);
  badBoardApp.preferences.portal!.customBoards![0].appIds = ['notes', 'nonexistent-app-id'];
  assert.equal(validateHubBackupJson(JSON.stringify(badBoardApp)).ok, false);

  const badPreset = structuredClone(state);
  (badPreset.preferences.portal as unknown as { densityPreset: string }).densityPreset = 'ultra';
  assert.equal(validateHubBackupJson(JSON.stringify(badPreset)).ok, false);

  const badLauncherView = structuredClone(state);
  (badLauncherView.preferences.portal as unknown as { launcherView: string }).launcherView = 'carousel';
  assert.equal(validateHubBackupJson(JSON.stringify(badLauncherView)).ok, false);

  const badLauncherTab = structuredClone(state);
  (badLauncherTab.preferences.portal as unknown as { launcherTab: string }).launcherTab = 'random';
  assert.equal(validateHubBackupJson(JSON.stringify(badLauncherTab)).ok, false);
});

test('Server hardening utilities: BoundedLruCache, FixedWindowRateLimiter, streaming cap, and Start-Page URL params', async () => {
  const cache = new BoundedLruCache<string>(2);
  cache.set('a', '1', 1000, 100);
  cache.set('b', '2', 1000, 110);
  const hitA = cache.get('a', 120);
  assert.equal(hitA?.value, '1');
  assert.equal(hitA?.fresh, true);
  cache.set('c', '3', 1000, 130);
  assert.equal(cache.get('b', 140), null);
  assert.equal(cache.get('a', 140)?.value, '1');
  assert.equal(cache.get('c', 140)?.value, '3');
  assert.equal(cache.get('a', 1200)?.fresh, false);

  const limiter = new FixedWindowRateLimiter(2, 5000);
  assert.equal(limiter.consume('1.2.3.4', 1000).allowed, true);
  assert.equal(limiter.consume('1.2.3.4', 1001).allowed, true);
  assert.equal(limiter.consume('1.2.3.4', 1002).allowed, false);
  assert.equal(limiter.consume('1.2.3.4', 6500).allowed, true);

  const okResp = new Response('hello world');
  assert.equal(await readResponseTextWithLimit(okResp, 64), 'hello world');
  const bigResp = new Response('x'.repeat(200));
  await assert.rejects(
    () => readResponseTextWithLimit(bigResp, 64),
    /too large/i
  );

  const portBlocked = validateOutboundRssUrl('https://example.com:8443/feed.xml');
  assert.equal(portBlocked.ok, false);

  const qRes = parseStartPageParams('?q=250%20eur%20to%20usd');
  assert.equal(qRes.query, '250 eur to usd');
  assert.equal(qRes.clip, null);

  const clipRes = parseStartPageParams(
    '?clip_url=https%3A%2F%2Fexample.org%2Farticle&clip_title=Example%20Article'
  );
  assert.equal(clipRes.clip?.url, 'https://example.org/article');
  assert.equal(clipRes.clip?.title, 'Example Article');

  const unsafeClip = parseStartPageParams('?clip_url=javascript%3Aalert(1)&clip_title=Bad');
  assert.equal(unsafeClip.clip, null);
});

test('CONVERGENCE_TRANSLATIONS maintains 100% EN / DE / KO key parity', () => {
  const enTopKeys = Object.keys(CONVERGENCE_TRANSLATIONS.en).sort();
  assert.deepEqual(Object.keys(CONVERGENCE_TRANSLATIONS.de).sort(), enTopKeys);
  assert.deepEqual(Object.keys(CONVERGENCE_TRANSLATIONS.ko).sort(), enTopKeys);
  for (const section of enTopKeys as Array<keyof typeof CONVERGENCE_TRANSLATIONS.en>) {
    const enSub = Object.keys(CONVERGENCE_TRANSLATIONS.en[section]).sort();
    assert.deepEqual(Object.keys(CONVERGENCE_TRANSLATIONS.de[section]).sort(), enSub);
    assert.deepEqual(Object.keys(CONVERGENCE_TRANSLATIONS.ko[section]).sort(), enSub);
  }
});

test('Interactive Convergence: Omnibox deep-links, high-confidence Enter matching, and legacy shortcut unification', () => {
  const state = createInitialHubState();
  const deepHits = searchHub('New Note', state, 'en');
  const noteDeepLink = deepHits.find((r) => r.kind === 'app_deeplink');
  assert.ok(noteDeepLink, 'Expected canonical app deep-link match for "New Note"');
  assert.equal(noteDeepLink?.action.type, 'open_deeplink');
  assert.equal(isHighConfidenceLocalMatch('new note', noteDeepLink!), true);

  // Ambiguous long natural-language search should NOT trigger high-confidence local hijack
  const wikiSite = createExternalSiteRecord({
    name: 'Wikipedia',
    url: 'https://wikipedia.org',
    pinned: true,
  })!;
  const stateWithSite = { ...state, externalSites: [wikiSite] };
  const exactSiteHits = searchHub('wiki', stateWithSite, 'en');
  const wikiResult = exactSiteHits.find((r) => r.kind === 'site');
  assert.ok(wikiResult);
  assert.equal(isHighConfidenceLocalMatch('wiki', wikiResult!), true);
  assert.equal(
    isHighConfidenceLocalMatch('why is the sky blue wikipedia explanation', wikiResult!),
    false
  );

  // Legacy http(s) shortcuts fold non-destructively into externalSites without duplicating existing URLs
  const dupLegacy = createShortcutRecord('Wiki Old', 'https://wikipedia.org');
  const newLegacy = createShortcutRecord('ArXiv Papers', 'https://arxiv.org');
  const unified = unifyLegacyShortcutsIntoSites({
    ...stateWithSite,
    customShortcuts: [dupLegacy, newLegacy],
  });
  assert.equal(unified.externalSites.length, 2);
  assert.ok(unified.externalSites.some((s) => s.url === 'https://arxiv.org/'));
  assert.equal(unified.customShortcuts.length, 2);
});

test('Interactive Convergence: My Brief interleaving, URL dedupe, and case-insensitive muted keyword filtering', () => {
  const topStories = [
    { id: 't1', title: 'Global Climate Summit Opens', url: 'https://news.example/1', source: 'BBC' },
    { id: 't2', title: 'Celebrity Gossip Weekly', url: 'https://news.example/2', source: 'BBC' },
    { id: 't3', title: 'Shared Tech Story', url: 'https://tech.example/shared', source: 'BBC' },
  ];
  const techStories = [
    { id: 'k1', title: 'WebAssembly 3.0 Draft', url: 'https://tech.example/wasm', source: 'HN' },
    { id: 'k2', title: 'Shared Tech Story Duplicate', url: 'https://tech.example/shared', source: 'HN' },
    { id: 'k3', title: 'Crypto Speculation Surge', url: 'https://tech.example/crypto', source: 'HN' },
  ];

  const brief = buildMyBriefArticles([topStories, techStories], ['celebrity', 'CRYPTO'], 10);
  assert.equal(brief.filteredCount, 2);
  assert.equal(brief.articles.length, 3);
  assert.equal(brief.articles[0].id, 't1');
  assert.equal(brief.articles[1].id, 'k1');
  assert.equal(brief.articles[2].id, 'k2');
});

test('Interactive Convergence: thiepn-xfer-v1 portable transfer round-trip, merge/replace, and strict security rejection', () => {
  const sourceState = createInitialHubState();
  const siteA = createExternalSiteRecord({
    name: 'GitHub',
    url: 'https://github.com',
    pinned: true,
    boardId: 'brd_dev',
  })!;
  sourceState.externalSites = [siteA];
  sourceState.pinnedAppIds = ['notes', 'voidcut'];
  sourceState.preferences.portal = {
    ...sourceState.preferences.portal!,
    customBoards: [
      {
        id: 'brd_dev',
        name: 'Build',
        appIds: ['notes'],
        createdAt: '2026-12-12T00:00:00.000Z',
      },
    ],
    briefTopics: ['top', 'science'],
    mutedNewsKeywords: ['spoiler'],
    showContinueStrip: false,
    lastBackupAt: '2026-12-12T01:00:00.000Z',
  };

  // Validate new portal preference fields cleanly
  assert.equal(validateHubBackupJson(JSON.stringify(sourceState)).ok, true);

  // Round-trip encode -> extract from #transfer= link -> decode & validate
  const payload = buildPortableTransferPayload(sourceState);
  const code = encodeTransferCode(payload);
  assert.ok(code.startsWith('thiepn-xfer-v1.'));
  const extracted = extractTransferCode(`https://hub.thiepn.com/#transfer=${encodeURIComponent(code)}`);
  assert.equal(extracted, code);

  const decoded = decodeAndValidateTransferCode(`#transfer=${encodeURIComponent(code)}`);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.payload.externalSites.length, 1);
    assert.deepEqual(decoded.payload.briefTopics, ['top', 'science']);
    assert.deepEqual(decoded.payload.mutedNewsKeywords, ['spoiler']);

    // Merge preserves target device existing sites while adding incoming sites without duplicates
    const targetState = createInitialHubState();
    const existingSite = createExternalSiteRecord({
      name: 'MDN',
      url: 'https://developer.mozilla.org',
      pinned: true,
    })!;
    targetState.externalSites = [existingSite];

    const merged = applyTransferPayload(targetState, decoded.payload, 'merge');
    assert.equal(merged.externalSites.length, 2);
    assert.ok(merged.externalSites.some((s) => s.name === 'MDN'));
    assert.ok(merged.externalSites.some((s) => s.name === 'GitHub'));

    // Replace overwrites externalSites with incoming payload while preserving unrelated tasks/docs
    const replaced = applyTransferPayload(targetState, decoded.payload, 'replace');
    assert.equal(replaced.externalSites.length, 1);
    assert.equal(replaced.externalSites[0].name, 'GitHub');
  }

  // Atomic rejection of unsafe javascript: URL inside transfer payload
  const poisonedPayload = structuredClone(payload);
  poisonedPayload.externalSites[0].url = 'javascript:alert(1)';
  const poisonedCode = encodeTransferCode(poisonedPayload);
  assert.equal(decodeAndValidateTransferCode(poisonedCode).ok, false);

  // Atomic rejection of unknown app ID inside pinnedAppIds
  const badAppPayload = structuredClone(payload);
  badAppPayload.pinnedAppIds = ['not-a-canonical-app'];
  const badAppCode = encodeTransferCode(badAppPayload);
  assert.equal(decodeAndValidateTransferCode(badAppCode).ok, false);

  // Atomic rejection of malformed / oversized input
  assert.equal(decodeAndValidateTransferCode('thiepn-xfer-v1.not-valid-base64!!!').ok, false);
  assert.equal(decodeAndValidateTransferCode('x'.repeat(100_000)).ok, false);
});

test('Final Polish: calm defaults, omniboxEnterBehavior validation & transfer, freeform Enter safety, and DE/KO search localization', () => {
  const initial = createInitialHubState();
  assert.equal(initial.preferences.portal?.omniboxHintsDismissed, true);
  assert.equal(initial.preferences.portal?.omniboxEnterBehavior, 'smart');

  // omniboxEnterBehavior validates strictly in full JSON backups
  const webModeState = structuredClone(initial);
  webModeState.preferences.portal!.omniboxEnterBehavior = 'web';
  assert.equal(validateHubBackupJson(JSON.stringify(webModeState)).ok, true);

  const badEnterMode = structuredClone(initial);
  (badEnterMode.preferences.portal as unknown as { omniboxEnterBehavior: string }).omniboxEnterBehavior = 'always';
  assert.equal(validateHubBackupJson(JSON.stringify(badEnterMode)).ok, false);

  // Portable transfer preserves omniboxEnterBehavior and reports accurate byte size
  const payload = buildPortableTransferPayload(webModeState);
  assert.equal(payload.omniboxEnterBehavior, 'web');
  const bytes = estimateTransferByteSize(payload);
  assert.ok(bytes > 50 && bytes < 64 * 1024);

  const decoded = decodeAndValidateTransferCode(encodeTransferCode(payload));
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.payload.omniboxEnterBehavior, 'web');
    const replaced = applyTransferPayload(createInitialHubState(), decoded.payload, 'replace');
    assert.equal(replaced.preferences.portal?.omniboxEnterBehavior, 'web');
    const merged = applyTransferPayload(createInitialHubState(), decoded.payload, 'merge');
    assert.equal(merged.preferences.portal?.omniboxEnterBehavior, 'smart');
  }

  // Freeform web queries must NOT trigger high-confidence local hijack (e.g. capture to Inbox)
  const freeformHits = searchHub('weather tokyo', initial, 'en');
  const captureHit = freeformHits.find((r) => r.id === 'cmd-quick-capture');
  if (captureHit) {
    assert.equal(isHighConfidenceLocalMatch('weather tokyo', captureHit), false);
  }
  const nonWebHits = freeformHits.filter((r) => r.action.type !== 'web_search');
  assert.equal(
    nonWebHits.some((r) => isHighConfidenceLocalMatch('weather tokyo', r)),
    false
  );

  // Search commands and page labels localize cleanly in DE and KO
  const dePages = searchHub('Boards', initial, 'de');
  const deBoards = dePages.find((r) => r.id === 'pg-boards');
  assert.equal(deBoards?.title, CONVERGENCE_TRANSLATIONS.de.omnibox.boardsPageTitle);

  const koTheme = searchHub('다크', initial, 'ko');
  const koDark = koTheme.find((r) => r.id === 'cmd-theme-dark');
  assert.ok(koDark);
  assert.equal(
    koDark?.subtitle,
    `${TRANSLATIONS.ko.system.themeLabel} · ${TRANSLATIONS.ko.system.themeDark}`
  );
});





import { approvedFeed } from './approvedFeeds';
import { canonicalId } from '../data/registry';
import launches from '../../../src/generated/launch-manifest.json';
import { HUB_VISIBLE_APP_IDS } from '../../../src/lib/workspace/visible-apps';

test('Portal preserves canonical presentation, aliases and destinations', () => {
  assert.deepEqual(getPublicApps().map(app=>canonicalId(app.id)),[...HUB_VISIBLE_APP_IDS]);
  for (const app of getPublicApps()) {
    assert.equal(app.url,launches.entries.find(e=>e.id===canonicalId(app.id))?.url);
  }
});

test('RSS approval applies to the complete URL including redirect destinations', () => {
  const bbc='https://feeds.bbci.co.uk/news/world/rss.xml';
  assert.ok(approvedFeed(new URL(bbc)));
  for(const url of [bbc+'?other=1','https://feeds.bbci.co.uk/other','https://example.org/', 'https://[::1]/']) {
    assert.equal(approvedFeed(new URL(url)),false);
  }
});

function device(label:string) {
  const state=createInitialHubState();
  const url='https://example.org/'+label;
  const createdAt=new Date(0).toISOString();
  state.externalSites=[{...createExternalSiteRecord({name:label,url,boardId:'board'})!,id:'site'}];
  state.preferences.portal={...state.preferences.portal!,
    customBoards:[{id:'board',name:label,createdAt}],
    customFeeds:[{id:'feed',name:label,url,enabled:true}],
    readLater:[{id:'article',source:label,title:label,url,savedAt:createdAt}]};
  return state;
}
test('Colliding IDs retain both records, membership and repeat-merge stability',()=>{
  const local=device('A'), incoming=buildPortableTransferPayload(device('a'));
  const next=applyTransferPayload(local,incoming,'merge');
  const data=buildPortableTransferPayload(next);
  for(const list of [data.externalSites,data.customBoards,data.customFeeds,data.readLater]) {
    assert.equal(new Set(list.map(item=>item.id)).size,2);
  }
  assert.equal(data.externalSites[1].boardId,data.customBoards[1].id);
  assert.deepEqual(applyTransferPayload(next,incoming,'merge'),next);
  assert.equal(local.externalSites.length,1);
});
test('Reject duplicate IDs, missing boards, partial replacement and invalid final state',()=>{
  const local=device('A'), p=buildPortableTransferPayload(device('B'));
  const legacy={...p,counts:undefined};
  assert.throws(()=>applyTransferPayload(local,legacy,'replace'));
  assert.throws(()=>applyTransferPayload(local,{...p,readLater:[]},'replace'));
  assert.throws(()=>applyTransferPayload(local,{...legacy,customBoards:[]},'merge'));
  for(const key of ['externalSites','customBoards','customFeeds','readLater'] as const) {
    const list=legacy[key];
    assert.throws(()=>applyTransferPayload(local,{...legacy,[key]:[...list,...list]},'merge'));
    assert.throws(()=>applyTransferPayload(local,{...legacy,[key]:[{...list[0],id:'__proto__'}]},'merge'));
  }
  assert.throws(()=>applyTransferPayload({...local,schemaVersion:-1} as typeof local,p,'merge'));
});
test('Every list crosses former export caps intact or the entire code is refused',()=>{
  const source=device('X'), portal=source.preferences.portal!;
  const many=<T extends {id:string}>(item:T,n:number)=>Array.from({length:n},(_,i)=>({...item,id:item.id+i,url:'https://e.org/'+i}));
  source.externalSites=many(source.externalSites[0],121).map(s=>({...s,boardId:'board0'}));
  portal.customBoards=many(portal.customBoards![0],41);
  portal.customFeeds=many(portal.customFeeds![0],31);
  portal.readLater=many(portal.readLater![0],51);
  portal.mutedNewsKeywords=Array.from({length:51},(_,i)=>'word'+i);
  const p=buildPortableTransferPayload(source);
  const decoded=decodeAndValidateTransferCode(encodeTransferCode(p));
  assert.ok(decoded.ok);
  const merged=buildPortableTransferPayload(applyTransferPayload(createInitialHubState(),decoded.payload,'merge'));
  assert.deepEqual([merged.externalSites.length,merged.customBoards.length,merged.customFeeds.length,merged.readLater.length,merged.mutedNewsKeywords.length],[121,41,31,51,51]);
  assert.throws(()=>encodeTransferCode({...p,mutedNewsKeywords:['한'.repeat(30000)]}),/64 KB/);
});

test('quota recovery reclaims only the live response cache and retries once', () => {
  const cache = 'thiepn_portal_live_cache_v1';
  const hub = 'thiepn_hub_v1_state';
  const data = new Map([[cache, 'feed'], ['draft', 'keep'], [hub, 'previous']]);
  let attempts = 0;
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    removeItem: (key: string) => data.delete(key),
    setItem(key: string, value: string) {
      attempts++;
      if (data.has(cache)) throw new DOMException('full', 'QuotaExceededError');
      data.set(key, value);
    },
  };
  const nextState = createInitialHubState();
  const result = reconcileCrossTabWrite({ nextState, storage, lastKnownSerialized: 'previous' });
  assert.equal(result.status, 'saved');
  assert.equal(attempts, 2);
  assert.equal(data.get('draft'), 'keep');
  assert.equal(data.get(hub), JSON.stringify(nextState));
});

test('storage denial and unrecoverable quota preserve existing state and report distinct failures', () => {
  for (const name of ['SecurityError', 'QuotaExceededError']) {
    const data = new Map([['thiepn_hub_v1_state', 'saved'], ['thiepn_portal_live_cache_v1', 'cache']]);
    let attempts = 0;
    const result = reconcileCrossTabWrite({
      nextState: createInitialHubState(), lastKnownSerialized: 'saved',
      storage: {
        getItem: key => data.get(key) ?? null, removeItem: key => data.delete(key),
        setItem() { attempts++; throw new DOMException('failed', name); },
      },
    });
    assert.equal(result.status, 'error');
    assert.equal(Boolean(result.quota), name === 'QuotaExceededError');
    assert.equal(attempts, name === 'QuotaExceededError' ? 2 : 1);
    assert.equal(data.get('thiepn_hub_v1_state'), 'saved');
  }
});

test('universal commands and local scopes exclude unrelated actions', () => {
  const state = createInitialHubState();
  state.workspaces = [createWorkspaceRecord('Work', 'research', 'Projects', ['notes'])];
  state.localDocuments = [{...createLocalDocumentRecord({title:'Budget',content:'private'}),tags:['Research']}];
  const task = {...createPlannerTaskRecord({title:'Call',priority:'medium'}), tags:['research']};
  state.plannerTasks = [task, {...task, id:'done', completed:true}];
  const find = (q: string) => searchOmnibox(q,state,'en');
  assert.equal(find('!work')[0]?.action.type,'switch_workspace');
  assert.deepEqual(find('#res').map(r=>r.kind).sort(),['document','task']);
  assert.deepEqual(find(':Budget').map(r=>r.kind),['document']);
  assert.deepEqual(find('> dark')[0]?.action,{type:'set_theme',theme:'dark'});
  assert.equal(searchOmnibox('> dunkel',state,'de')[0]?.id,'cmd-theme-dark');
  assert.equal(searchOmnibox('> 다크',state,'ko')[0]?.id,'cmd-theme-dark');
  for (const prefix of ['!', '#', ':', '>']) assert.deepEqual(find(prefix+'zzzzzzz'),[]);
});

test('resume deduplicates launches and ignores unknown apps and unrelated workspaces', () => {
  let state = createInitialHubState();
  for (const appId of ['notes','notes','unknown']) {
    state = recordActivity(state,{kind:'app_launch', title:appId, appId});
  }
  state.activeWorkspaceId='work';
  state.localDocuments=[createLocalDocumentRecord({title:'Other',content:'private',workspaceId:'other'})];
  assert.deepEqual(searchOmnibox('resume',state,'en').map(r=>r.id),['app-notes']);
});

test('explicit math and named site searches preserve existing shortcuts', () => {
  assert.equal(evaluateOmniboxInlineUtility('= 125 * 1.08')?.primary,'= 135');
  assert.equal(parseSiteBangQuery('@youtube piano',[],'en')?.url,
    parseSiteBangQuery('@yt piano',[],'en')?.url);
});

test('workspace switches scope launches, documents, and resume without losing other history', () => {
  let state = createInitialHubState();
  const a = createWorkspaceRecord('Lab','research','A');
  const b = createWorkspaceRecord('Study','research','B');
  state.workspaces = [a,b];
  state.localDocuments = [a,b].map(w=>createLocalDocumentRecord({title:w.name,workspaceId:w.id,content:'draft'}));
  for (const ws of [a,b]) {
    state = withContext(state,'ws:'+ws.id);
    state = recordActivity(state,{kind:'app_launch',appId:'notes',title:'Notes',targetUrl:'https://invalid.example/'});
    assert.equal(workspaceScope(state),ws.id);
    assert.deepEqual(recentWork(state).filter(x=>x.documentId).map(x=>x.title),[ws.name]);
    assert.equal(recentWork(state).find(x=>x.appId)?.url,getAppById('notes')?.url);
    assert.equal(searchOmnibox('resume',state,'en').length,2);
  }
  assert.equal(state.activityHistory.length,2);
  state = withContext(state,null);
  assert.equal(state.activeWorkspaceId,null);
  assert.equal(recentWork(state).length,3);
  state.localDocuments[0].ownerScope = 'account-scoped';
  assert.equal(recentWork(state).length,2);
  state.workspaces[1].archived = true;
  assert.equal(workspaceScope(withContext(state,'ws:'+b.id)),null);
  assert.equal(recentWork(state).length,1);
  assert.equal(workspaceScope(withContext(state,'ws:missing')),null);
  state.preferences.recordHistory=false;
  assert.deepEqual(recentWork(state),[]);
});

test('launcher suggestions preserve pins, prioritize favorites, and respect opt out', () => {
  const state = recordActivity(createInitialHubState(),{kind:'app_launch',title:'Notes',appId:'notes'});
  state.favoriteAppIds=['unknown','gomoku','artikelwerk'];
  const pins=['artikelwerk'];
  assert.deepEqual(suggestedApps(state,pins),['gomoku','notes']);
  assert.deepEqual(pins,['artikelwerk']);
  state.preferences.recordHistory=false;
  assert.deepEqual(suggestedApps(state,pins),['gomoku']);
  state.favoriteAppIds = state.favoriteAppIds.filter(id => id !== "unknown");
  state.preferences.portal!.suggestApps=false;
  const parsed=validateHubBackupJson(JSON.stringify(state));
  assert.ok(parsed.ok);
  assert.deepEqual(suggestedApps(parsed.state,pins),[]);
});

import { blank, profileFor, validStudio, validProfile, manualChange, ink, luminance, nightTime, layouts, widgets } from '../studio/model';
import { preset, readProfile } from '../studio/profiles';

test('Studio separates workspace and global choices and round trips backups', () => {
  const state=createInitialHubState();
  const book=blank();
  book.base={theme:'forest',desktop:preset('productivity'),mobile:preset('minimal',true)};
  book.spaces.push(['a',{accent:'#fea923',launcher:'list'}]);
  book.saved.push(['Work',book.base]);
  state.preferences.studio=book;
  const result=validateHubBackupJson(JSON.stringify(state));
  assert.ok(result.ok);
  assert.deepEqual(result.state.preferences.studio,book);
  const updated=manualChange(book,'a',{launcher:'tiles'});
  assert.equal(profileFor(updated,'a').launcher,'tiles');
  assert.equal(profileFor(updated,'b').launcher,undefined);
  assert.equal(profileFor(book,'a').launcher,'list');
  assert.equal(profileFor(updated).theme,'forest');
});

test('Studio rejects unsafe CSS, active content, unsupported settings and malformed layouts', () => {
  for(const entry of [{accent:'red;position:absolute'},{image:'url(https://example.org)'},{avatar:'data:image/svg+xml;base64,QQ=='},
    {desktop:{order:['weather','weather']}},{columns:4},{night:'33:99'},{start:'https://example.org'},{blur:-1},{goal:'x'.repeat(141)}]){
    assert.equal(validProfile(entry),false);
    assert.throws(()=>readProfile(JSON.stringify({format:'thiepn-appearance-v1',profile:entry})));
  }
  assert.equal(validStudio({...blank(),spaces:[['a',{}],['a',{}]]}),false);
  assert.throws(()=>readProfile(JSON.stringify(createInitialHubState())));
  assert.deepEqual(readProfile('{"format":"thiepn-appearance-v1","profile":{"accent":"#123456"}}'),{accent:'#123456'});
});

test('Studio presets retain all widgets and schedule boundaries handle midnight',()=>{
  for(const name of layouts){
    const l=preset(name);
    assert.ok(validProfile({desktop:l}));
    if(name!=='classic') assert.deepEqual(new Set(l.order),new Set(widgets));
  }
  for(const [now,expected] of [['19:00',true],['23:59',true],['00:00',true],['07:00',false]] as const)
    assert.equal(nightTime(now,'07:00','19:00'),expected);
  assert.equal(nightTime('12:00','17:00','10:00'),true);
});

test('Custom accents remain legible on light and dark Hub surfaces',()=>{
  for(const color of ['#ffff00','#111111','#ff6600','#0000ff','#ffffff','#008877']){
    assert.ok(1.05/(luminance(ink(color,false))+.05)>=4.5);
    assert.ok((luminance(ink(color,true))+.05)/.1>=4.5);
  }
});

test('Launch frequency survives history deduplication and respects history opt out',()=>{
  let state=createInitialHubState();
  for(const appId of ['notes','notes','gomoku'])state=recordActivity(state,{kind:'app_launch',appId,title:appId});
  assert.equal(state.activityHistory.length,2);
  assert.equal(suggestedApps(state,[],'frequent')[0],'notes');
  assert.equal(suggestedApps(state,[],'recent')[0],'gomoku');
  state.preferences.recordHistory=false;
  assert.deepEqual(suggestedApps(state,[],'frequent'),[]);
});

test('both UI resets retain personal data, Studio and privacy settings', () => {
  const prefs = createInitialHubState().preferences;
  prefs.recordHistory = false;
  prefs.studio = blank();
  prefs.studio.base = { theme: 'forest' };
  const portal = prefs.portal!;
  Object.assign(portal, {
    scratchpad: 'keep', customBoards: [{ id: 'b', name: 'Board' }], activeContextId: 'board:b',
    readLater: [{ id: 'r' }], customFeeds: [{ id: 'f' }], mutedNewsKeywords: ['example'],
    lastBackupAt: '2026-01-01', launcherView: 'list',
  });
  for (const portalOnly of [true, false]) {
    const next = resetHubUI(prefs, portalOnly);
    assert.deepEqual(next.portal, { ...portal, launcherView: 'tiles' });
    assert.equal(next.recordHistory, false);
    assert.deepEqual(next.studio, prefs.studio);
    assert.equal(portal.launcherView, 'list');
  }
});

test('Studio command opens locally in every language', () => {
  for (const locale of ['en', 'de', 'ko'] as const) {
    assert.equal(searchOmnibox('> studio', createInitialHubState(), locale)[0]?.action.type, 'studio');
  }
});
