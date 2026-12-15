export {collectSiteBangs, parseSiteBangQuery, evaluateOmniboxInlineUtility} from './omnibox';
export {parseSmartCaptureQuery} from './productivity';
import { recentWork } from './continuity';
import { BUILT_IN_FLOWS, getPublicApps } from '../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { CATEGORY_LABELS, pickText, TRANSLATIONS } from '../i18n/translations';
import type { HubState, Locale, SearchCategoryId, SearchProviderId } from '../types/hub';
import { buildExternalSearchUrl, detectDirectUrl, getSearchProviderMeta } from './portalSearch';
import { tryInlineCalculation } from './utilities';

export type SearchResultKind =
  | 'calc'
  | 'web'
  | 'app'
  | 'app_deeplink'
  | 'site'
  | 'task'
  | 'inbox'
  | 'workspace'
  | 'document'
  | 'shortcut'
  | 'page'
  | 'command';

export interface SearchResultItem {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  meta?: string;
  externalUrl?: string;
  appId?: string;
  score: number;
  action:
    | { type: 'copy_calc'; expression: string; formatted: string }
    | { type: 'web_search'; url: string; query: string; provider: SearchProviderId; category: SearchCategoryId }
    | { type: 'direct_url'; url: string; hostname: string }
    | { type: 'inspect_app'; appId: string; url: string }
    | { type: 'open_deeplink'; appId: string; url: string; label: string }
    | { type: 'open_site'; siteId: string; url: string; workspaceId?: string }
    | { type: 'navigate'; route: string }
    | { type: 'switch_workspace'; workspaceId: string }
    | { type: 'launch_shortcut'; shortcutId: string; url: string }
    | { type: 'open_document'; documentId: string }
    | { type: 'focus_task'; taskId: string }
    | { type: 'open_inbox' }
    | { type: 'quick_capture'; text: string }
    | { type: 'quick_task'; text: string }
    | { type: 'studio' }
    | { type: 'set_locale'; locale: Locale }
    | { type: 'set_theme'; theme: 'light' | 'dark' | 'system' }
    | { type: 'run_flow'; flowId: string };
}

/**
 * Returns true when a local app, app deep-link, or saved website is an unambiguous
 * high-confidence match so pressing Enter in the hero Omnibox launches it directly.
 */
export function isHighConfidenceLocalMatch(query: string, item?: SearchResultItem): boolean {
  const q = query.trim();
  if (!q || !item) return false;
  if (q.split(/\s+/).length > 4) return false;
  if (item.kind === 'app' || item.kind === 'app_deeplink' || item.kind === 'site') {
    if (item.score < 105) return false;
    const titleScore = scoreFuzzyMatch(q, item.title);
    if (titleScore >= 75) return true;
    if (item.kind === 'app_deeplink') {
      const actionPart = item.title.split('·').pop()?.trim() ?? '';
      if (scoreFuzzyMatch(q, actionPart) >= 75) return true;
    }
  }
  return false;
}

export interface SearchHubOptions {
  category?: SearchCategoryId;
  provider?: SearchProviderId;
  includeWebSearch?: boolean;
}

/**
 * Lightweight deterministic fuzzy + partial-word scorer.
 * Returns 0 if no match, higher positive score for stronger matches.
 */
export function scoreFuzzyMatch(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  const t = target.trim().toLowerCase();
  if (!q) return 1;
  if (!t) return 0;

  if (t === q) return 120;
  if (t.startsWith(q)) return 95;

  const words = t.split(/[\s\-_/·,.]+/).filter(Boolean);
  if (words.some((w) => w.startsWith(q))) return 80;
  if (t.includes(q)) return 65;

  // Multi-token partial matching
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => t.includes(tok))) {
    return 70;
  }

  // Ordered subsequence fuzzy match
  let qi = 0;
  let consecutive = 0;
  let maxConsecutive = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      consecutive++;
      if (consecutive > maxConsecutive) maxConsecutive = consecutive;
    } else {
      consecutive = 0;
    }
  }
  if (qi === q.length) {
    const density = q.length / t.length;
    return Math.round(25 + maxConsecutive * 5 + density * 20);
  }
  return 0;
}

export function searchHub(
  query: string,
  state: HubState,
  locale: Locale,
  options?: SearchHubOptions
): SearchResultItem[] {
  const trimmed = query.trim();
  const dict = TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const results: SearchResultItem[] = [];
  const publicApps = getPublicApps();

  const category: SearchCategoryId = options?.category ?? 'all';
  const provider: SearchProviderId = options?.provider ?? state.preferences.portal?.searchProvider ?? 'google';
  const includeWebSearch = options?.includeWebSearch ?? true;
  const providerMeta = getSearchProviderMeta(provider);

  const isExternalCategory =
    category !== 'all' && category !== 'apps' && category !== 'personal';

  // 0a. Inline Math Expression Preview (zero eval, instant offline)
  if (trimmed) {
    const calc = tryInlineCalculation(trimmed);
    if (calc) {
      results.push({
        id: 'calc-inline',
        kind: 'calc',
        title: `= ${calc.formatted}`,
        subtitle: calc.expression,
        meta: 'Calc',
        score: 260,
        action: { type: 'copy_calc', expression: calc.expression, formatted: calc.formatted },
      });
    }
  }

  // 0b. Direct Website URL Detection
  if (trimmed && category !== 'apps' && category !== 'personal') {
    const direct = detectDirectUrl(trimmed);
    if (direct) {
      results.push({
        id: `direct-${direct.hostname}`,
        kind: 'web',
        title: direct.hostname,
        subtitle: direct.url,
        meta: 'URL',
        externalUrl: direct.url,
        score: 250,
        action: { type: 'direct_url', url: direct.url, hostname: direct.hostname },
      });
    }
  }

  // 0c. External Web Search Action
  if (trimmed && includeWebSearch && category !== 'apps' && category !== 'personal') {
    const targetCat: SearchCategoryId = category === 'all' ? 'web' : category;
    const searchUrl = buildExternalSearchUrl(trimmed, provider, targetCat, locale);
    results.push({
      id: `web-${provider}-${targetCat}`,
      kind: 'web',
      title: `${providerMeta.name}: "${trimmed}"`,
      subtitle: searchUrl.replace(/^https?:\/\//, '').slice(0, 72),
      meta: targetCat === 'web' ? providerMeta.name : `${providerMeta.name} · ${targetCat}`,
      externalUrl: searchUrl,
      score: isExternalCategory ? 240 : 62,
      action: {
        type: 'web_search',
        url: searchUrl,
        query: trimmed,
        provider,
        category: targetCat,
      },
    });
  }

  // 1. Public V3.1 Applications (always available immediately, offline-safe)
  if (category === 'all' || category === 'apps' || isExternalCategory) {
    for (const app of publicApps) {
      const localizedShort = pickText(app.shortDescription, locale);
      const localizedExt = pickText(app.extendedDescription, locale);
      const categoryLabel = pickText(CATEGORY_LABELS[app.category], locale);
      const searchPool = [
        app.name,
        app.id,
        app.subdomain,
        categoryLabel,
        localizedShort,
        localizedExt,
        ...app.tags,
        ...app.integrationCapabilities,
        ...app.supportedLanguages,
      ];
      let best = 0;
      for (let i = 0; i < searchPool.length; i++) {
        const s = scoreFuzzyMatch(trimmed, searchPool[i]);
        const weighted = i === 0 ? s * 1.35 : i <= 3 ? s * 1.1 : s * 0.9;
        if (weighted > best) best = weighted;
      }
      if ((!trimmed && !isExternalCategory) || best > 0) {
        const isPinned = state.pinnedAppIds.includes(app.id);
        results.push({
          id: `app-${app.id}`,
          kind: 'app',
          title: app.name,
          subtitle: localizedShort,
          meta: `${String(app.order).padStart(2, '0')} · ${categoryLabel}`,
          externalUrl: app.url,
          appId: app.id,
          score: trimmed ? best + 10 : (isPinned ? 120 : 100) - app.order,
          action: { type: 'inspect_app', appId: app.id, url: app.url },
        });
      }

      // 1a. Canonical THIEPN App Deep-Links (e.g., "New Note", "Merge PDF", "New Board")
      if (trimmed && Array.isArray(app.deepLinks) && app.deepLinks.length > 0) {
        for (const dl of app.deepLinks) {
          const dlLabel = pickText(dl.label, locale);
          const dlDesc = pickText(dl.description, locale);
          const combinedName = `${app.name} ${dlLabel}`;
          const enCombined = `${app.name} ${dl.label.en}`;
          const dlScore = Math.max(
            scoreFuzzyMatch(trimmed, dlLabel) * 1.32,
            scoreFuzzyMatch(trimmed, dl.label.en) * 1.3,
            scoreFuzzyMatch(trimmed, combinedName) * 1.28,
            scoreFuzzyMatch(trimmed, enCombined) * 1.25,
            scoreFuzzyMatch(trimmed, dlDesc) * 0.9
          );
          if (dlScore >= 72) {
            const fullUrl = `${app.url}${dl.path}`;
            results.push({
              id: `dl-${app.id}-${dl.id}`,
              kind: 'app_deeplink',
              title: `${app.name} · ${dlLabel}`,
              subtitle: dlDesc,
              meta: dl.path,
              externalUrl: fullUrl,
              appId: app.id,
              score: dlScore + 12,
              action: {
                type: 'open_deeplink',
                appId: app.id,
                url: fullUrl,
                label: `${app.name} · ${dlLabel}`,
              },
            });
          }
        }
      }
    }
  }

  // 1b. Connected External Sites & Saved Bookmarks
  if (category === 'all' || category === 'personal' || isExternalCategory) {
    for (const site of state.externalSites ?? []) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, site.name) * 1.25,
        scoreFuzzyMatch(trimmed, site.url) * 0.9,
        scoreFuzzyMatch(trimmed, site.description ?? '') * 0.8,
        scoreFuzzyMatch(trimmed, site.category ?? '') * 0.85,
        ...site.tags.map((t) => scoreFuzzyMatch(trimmed, t) * 0.85)
      );
      if ((!trimmed && !isExternalCategory) || score > 0) {
        results.push({
          id: `site-${site.id}`,
          kind: 'site',
          title: site.name,
          subtitle: site.description || site.url,
          meta: site.category || site.kind,
          externalUrl: site.url,
          score: trimmed ? score + 9 : site.pinned ? 82 : 72,
          action: { type: 'open_site', siteId: site.id, url: site.url, workspaceId: site.workspaceId },
        });
      }
    }
  }

  // 2. Open Planner Tasks
  if (category === 'all' || category === 'personal') {
    for (const task of state.plannerTasks.filter((t) => !t.completed)) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, task.title) * 1.25,
        scoreFuzzyMatch(trimmed, task.notes ?? '') * 0.8
      );
      if ((trimmed || category === 'personal') && score > 0) {
        const ws = task.workspaceId ? state.workspaces.find((w) => w.id === task.workspaceId) : undefined;
        results.push({
          id: `tsk-${task.id}`,
          kind: 'task',
          title: task.title,
          subtitle: [task.dueDate, ws?.name].filter(Boolean).join(' · ') || dict.organize.planner,
          meta: dict.organize.focusThisTask,
          score: trimmed ? score + 6 : 68,
          action: { type: 'focus_task', taskId: task.id },
        });
      }
    }
  }

  // 3. Inbox Items
  if (category === 'all' || category === 'personal') {
    for (const item of state.inboxItems) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, item.title) * 1.15,
        scoreFuzzyMatch(trimmed, item.body ?? '') * 0.8
      );
      if ((trimmed || category === 'personal') && score > 0) {
        results.push({
          id: `inb-${item.id}`,
          kind: 'inbox',
          title: item.title,
          subtitle: item.body || item.url || dict.organize.inbox,
          meta: item.kind,
          score: trimmed ? score + 2 : 60,
          action: { type: 'open_inbox' },
        });
      }
    }
  }

  // 4. Workspaces (active)
  if (category === 'all' || category === 'personal') {
    for (const ws of state.workspaces.filter((w) => !w.archived)) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, ws.name) * 1.25,
        scoreFuzzyMatch(trimmed, ws.description) * 0.85,
        scoreFuzzyMatch(trimmed, ws.purpose) * 0.8
      );
      if (!trimmed || score > 0) {
        results.push({
          id: `ws-${ws.id}`,
          kind: 'workspace',
          title: ws.name,
          subtitle: ws.description || ws.purpose,
          meta: `${ws.appIds.length}`,
          score: trimmed ? score + 5 : 64,
          action: { type: 'switch_workspace', workspaceId: ws.id },
        });
      }
    }
  }

  // 5. User Shortcuts
  if (category === 'all' || category === 'personal') {
    for (const sc of state.customShortcuts) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, sc.label) * 1.2,
        scoreFuzzyMatch(trimmed, sc.url) * 0.75
      );
      if (!trimmed || score > 0) {
        results.push({
          id: `sc-${sc.id}`,
          kind: 'shortcut',
          title: sc.label,
          subtitle: sc.url,
          externalUrl: sc.url,
          score: trimmed ? score : 58,
          action: { type: 'launch_shortcut', shortcutId: sc.id, url: sc.url },
        });
      }
    }
  }

  // 6. Local Hub Documents
  if (category === 'all' || category === 'personal') {
    for (const doc of state.localDocuments) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, doc.title) * 1.2,
        scoreFuzzyMatch(trimmed, doc.summary) * 0.85,
        ...doc.tags.map((t) => scoreFuzzyMatch(trimmed, t) * 0.9)
      );
      if ((trimmed || category === 'personal') && score > 0) {
        results.push({
          id: `doc-${doc.id}`,
          kind: 'document',
          title: doc.title,
          subtitle: doc.summary || doc.content.slice(0, 80),
          meta: `${doc.revisions.length} rev`,
          score: trimmed ? score : 56,
          action: { type: 'open_document', documentId: doc.id },
        });
      }
    }
  }

  // 7. Portal Pages & Navigation
  if (category === 'all') {
    const pages: Array<{ id: string; title: string; subtitle: string; route: string; keywords: string }> = [
      { id: 'pg-gateway', title: dict.nav.gateway, subtitle: dict.gateway.eyebrow, route: '/', keywords: 'home portal public gateway overview ecosystem start' },
      { id: 'pg-boards', title: ct.omnibox.boardsPageTitle, subtitle: ct.omnibox.boardsPageSubtitle, route: '/boards', keywords: 'boards sites bookmarks collections links pins read later 보드 북마크 lesezeichen' },
      { id: 'pg-directory', title: dict.directory.title, subtitle: dict.directory.subtitle, route: '/apps', keywords: 'apps directory catalogue suite v3.1 list' },
      { id: 'pg-today', title: dict.modes.today, subtitle: dict.modes.todaySubtitle, route: '/today', keywords: 'today personal home priorities continue workbench' },
      { id: 'pg-focus', title: dict.modes.focus, subtitle: dict.modes.focusSubtitle, route: '/focus', keywords: 'focus timer deep work session concentration' },
      { id: 'pg-workspaces', title: dict.modes.workspace, subtitle: dict.modes.workspaceSubtitle, route: '/workspaces', keywords: 'workspaces areas projects studies desks' },
      { id: 'pg-planner', title: dict.organize.planner, subtitle: dict.organize.plannerSubtitle, route: '/planner', keywords: 'planner tasks calendar reminders schedule' },
      { id: 'pg-inbox', title: dict.organize.inbox, subtitle: dict.organize.inboxSubtitle, route: '/inbox', keywords: 'inbox quick capture notes ideas' },
      { id: 'pg-documents', title: dict.organize.documents, subtitle: dict.organize.docsSubtitle, route: '/documents', keywords: 'documents revisions export backup' },
      { id: 'pg-flows', title: dict.organize.flows, subtitle: dict.organize.flowsSubtitle, route: '/flows', keywords: 'flows workflows routines multi-app methods' },
      { id: 'pg-account', title: dict.system.account, subtitle: dict.system.accountSubtitle, route: '/account', keywords: 'account sign in guest profile sync' },
      { id: 'pg-connections', title: dict.system.connections, subtitle: dict.system.connectionsSubtitle, route: '/connections', keywords: 'connections integrations permissions consent' },
      { id: 'pg-settings', title: dict.system.settings, subtitle: dict.system.settingsSubtitle, route: '/settings', keywords: 'settings preferences language theme backup reset' },
      { id: 'pg-about', title: dict.system.about, subtitle: dict.system.aboutSubtitle, route: '/about', keywords: 'about status offline privacy release notes' },
    ];

    for (const page of pages) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, page.title) * 1.15,
        scoreFuzzyMatch(trimmed, page.subtitle) * 0.8,
        scoreFuzzyMatch(trimmed, page.keywords) * 0.9
      );
      if (!trimmed || score > 0) {
        results.push({
          id: page.id,
          kind: 'page',
          title: page.title,
          subtitle: page.subtitle,
          meta: page.route,
          score: trimmed ? score : 45,
          action: { type: 'navigate', route: page.route },
        });
      }
    }
  }

  // 8. Real executable commands
  if (category === 'all' || category === 'personal') {
    const commands: Array<{ id: string; title: string; subtitle: string; keywords: string; action: SearchResultItem['action'] }> = [
      {
        id: 'cmd-studio',
        title: 'THIEPN Studio',
        subtitle: { en: 'Customize themes and layouts', de: 'Designs und Layouts anpassen', ko: '테마 및 레이아웃 설정' }[locale],
        keywords: 'studio appearance personalize wallpaper fonts anpassen schrift 배경 글꼴 꾸미기',
        action: { type: 'studio' },
      },
      {
        id: 'cmd-locale-en',
        title: 'Switch language to English',
        subtitle: 'Update interface and localized app metadata',
        keywords: 'language locale english en',
        action: { type: 'set_locale', locale: 'en' },
      },
      {
        id: 'cmd-locale-de',
        title: 'Sprache auf Deutsch umstellen',
        subtitle: 'Oberfläche und App-Metadaten auf Deutsch anzeigen',
        keywords: 'language locale deutsch german de sprache',
        action: { type: 'set_locale', locale: 'de' },
      },
      {
        id: 'cmd-locale-ko',
        title: '한국어로 언어 변경',
        subtitle: '인터페이스와 앱 설명을 한국어로 전환',
        keywords: 'language locale korean ko 한국어 언어',
        action: { type: 'set_locale', locale: 'ko' },
      },
      {
        id: 'cmd-theme-light',
        title: `${dict.system.themeLabel}: ${dict.system.themeLight}`,
        subtitle: `${dict.system.themeLabel} · ${dict.system.themeLight}`,
        keywords: 'theme light mode appearance bright hell 라이트',
        action: { type: 'set_theme', theme: 'light' },
      },
      {
        id: 'cmd-theme-dark',
        title: `${dict.system.themeLabel}: ${dict.system.themeDark}`,
        subtitle: `${dict.system.themeLabel} · ${dict.system.themeDark}`,
        keywords: 'theme dark mode appearance night dunkel 다크',
        action: { type: 'set_theme', theme: 'dark' },
      },
      ...[...BUILT_IN_FLOWS, ...state.customFlows].map((flow) => {
        const flowTitle = flow.localizedName ? pickText(flow.localizedName, locale) : flow.name;
        const flowDesc = flow.localizedDescription ? pickText(flow.localizedDescription, locale) : flow.description;
        return {
          id: `cmd-flow-${flow.id}`,
          title: `${dict.organize.runFlow}: ${flowTitle}`,
          subtitle: flowDesc,
          keywords: `flow workflow routine ${flowTitle} ${flow.name} ${flowDesc}`,
          action: { type: 'run_flow' as const, flowId: flow.id },
        };
      }),
    ];

    for (const cmd of commands) {
      const score = Math.max(
        scoreFuzzyMatch(trimmed, cmd.title) * 1.1,
        scoreFuzzyMatch(trimmed, cmd.keywords) * 0.95
      );
      if ((!trimmed && category === 'all') || score > 0) {
        results.push({
          id: cmd.id,
          kind: 'command',
          title: cmd.title,
          subtitle: cmd.subtitle,
          score: trimmed ? score : 40,
          action: cmd.action,
        });
      }
    }
  }

  // Dynamic quick-capture & quick-task commands when user types freeform text
  if (trimmed.length >= 2 && (category === 'all' || category === 'personal')) {
    results.push({
      id: 'cmd-quick-capture',
      kind: 'command',
      title: `${dict.modes.captureAction}: "${trimmed}"`,
      subtitle: dict.organize.inboxTitle,
      meta: dict.organize.inbox,
      score: 52,
      action: { type: 'quick_capture', text: trimmed },
    });
    results.push({
      id: 'cmd-quick-task',
      kind: 'command',
      title: `${dict.organize.addTaskBtn}: "${trimmed}"`,
      subtitle: dict.organize.plannerTitle,
      meta: dict.organize.planner,
      score: 50,
      action: { type: 'quick_task', text: trimmed },
    });
  }

  return results.sort((a, b) => b.score - a.score);
}

// Scopes reuse the same result actions and visibility rules as ordinary search.
// Never replay arbitrary URLs from history or read the account database here.
export function searchOmnibox(raw: string, state: HubState, locale: Locale): SearchResultItem[] {
  const q = raw.trim();
  const local = (text: string, category: SearchCategoryId = 'all') =>
    searchHub(text, state, locale, { category, includeWebSearch: false })
      .filter(item => item.kind !== 'calc' && item.action.type !== 'direct_url');
  const term = q.slice(1).trim().toLowerCase();
  if (q.startsWith('>')) {
    return local(term).filter(item =>
      (item.kind === 'page' || item.kind === 'command') &&
      !item.id.startsWith('cmd-quick-'));
  }
  if (q.startsWith('!')) {
    return local(term, 'personal').filter(item => item.kind === 'workspace');
  }
  if (q.startsWith('#')) {
    const ids = new Set<string>();
    for (const [prefix, records] of [
      ['doc', state.localDocuments], ['site', state.externalSites], ['tsk', state.plannerTasks],
    ] as const) {
      for (const record of records) {
        if (record.tags?.some(tag => tag.toLowerCase().replace(/^#/, '').startsWith(term))) {
          ids.add(prefix + '-' + record.id);
        }
      }
    }
    return local('', 'personal').filter(item => ids.has(item.id));
  }
  if (q.startsWith(':')) {
    return local(term, 'personal').filter(item => item.kind !== 'command');
  }
  if (/^(resume|weiter|이어하기)$/i.test(q)) {
    const matches = new Map([...local('', 'apps'), ...local('', 'personal')].map(item => [item.id,item]));
    return recentWork(state).flatMap(entry => {
      const match = matches.get(entry.id);
      if (!match || (!entry.documentId && !entry.appId)) return [];
      if (entry.appId && entry.url && entry.url !== match.externalUrl) {
        return [{...match, action:{type:'open_deeplink' as const, appId:entry.appId, url:entry.url, label:entry.title}}];
      }
      return [match];
    });
  }
  return local(q);
}
