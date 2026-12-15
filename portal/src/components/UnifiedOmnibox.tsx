import { Cue } from './Cue';
import { workspaceScope } from '../utils/continuity';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Flame,
  Globe,
  HelpCircle,
  Languages,
  Search,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHub } from '../context/HubContext';
import { BUILT_IN_FLOWS, getAppById } from '../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { PRODUCTIVITY_TRANSLATIONS } from '../i18n/productivityTranslations';
import type { OmniboxEnterBehavior, SearchProviderId } from '../types/hub';
import {
  fetchExchangeRates,
  getCachedRates,
  type ExchangeRatesData,
} from '../utils/liveFeeds';
import {
  buildExternalSearchUrl,
  detectDirectUrl,
  SEARCH_PROVIDERS,
} from '../utils/portalSearch';
import { getStarterSitesForPreset } from '../utils/presets';
import {
  formatMinutesToHHMM,
  type SmartCaptureIntent,
} from '../utils/productivity';
import type { SearchResultItem } from '../utils/search';

interface UnifiedOmniboxProps {
  variant: 'hero' | 'modal';
}

function triggerAnchorNavigation(url: string, openInNewTab: boolean) {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = url;
  if (openInNewTab) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function UnifiedOmnibox({ variant }: UnifiedOmniboxProps) {
  const {
    state, profile,
    locale,
    dict,
    isOnline,
    portalPrefs,
    commandOpen,
    setCommandOpen, setCustomizeDrawerOpen,
    initialOmniboxQuery,
    setInitialOmniboxQuery,
    updatePortalPrefs,
    updatePreferences,
    navigate,
    launchApp,
    launchExternalUrl,
    selectWorkspace,
    setActiveDocumentId,
    startFocusForTask,
    captureToInbox,
    addTask,
    addTimeBlock,
    toggleOrCreateHabitByTitle,
    startPomodoroFocus,
    startFlowRunner,
    addRecentSearch,
    showToast,
    openUtilitiesDrawer,
  } = useHub();

  const workspaceId = workspaceScope(state) ?? undefined;
  const pt = PORTAL_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [userNavigatedList, setUserNavigatedList] = useState(false);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [manualHintsOpen, setManualHintsOpen] = useState(false);
  const [fxData, setFxData] = useState<ExchangeRatesData | null>(
    () => getCachedRates('EUR')
  );
  const [hintIndex, setHintIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const markOmniboxUsed = () => {
    if (!portalPrefs.omniboxHintsDismissed) {
      updatePortalPrefs({ omniboxHintsDismissed: true });
    }
  };

  const isModal = variant === 'modal';
  const isVisible = isModal ? commandOpen : true;

  const rotatingHints = useMemo(
    () => [
      pt.ultimate.omniboxRotate1,
      pt.ultimate.omniboxRotate2,
      pt.ultimate.omniboxRotate3,
      pt.ultimate.omniboxRotate4,
    ],
    [
      pt.ultimate.omniboxRotate1,
      pt.ultimate.omniboxRotate2,
      pt.ultimate.omniboxRotate3,
      pt.ultimate.omniboxRotate4,
    ]
  );

  // Rotate smart placeholder hints while unfocused (respects reduced motion)
  useEffect(() => {
    if (isModal || focused || query.length > 0 || state.preferences.reducedMotion) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHintIndex((prev) => (prev + 1) % rotatingHints.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isModal, focused, query.length, state.preferences.reducedMotion, rotatingHints.length]);

  const activeHeroPlaceholder = rotatingHints[hintIndex % rotatingHints.length] ?? pt.ultimate.omniboxPlaceholder;

  // Fetch cached/live ECB EUR rates once when user types currency-like tokens
  useEffect(() => {
    if (!/^\d+(?:[.,]\d+)?\s*[a-z]{3}\s+(?:to|in|->|=>)\s+[a-z]{3}$/i.test(query.trim())) return;
    if (fxData || !isOnline) return;
    fetchExchangeRates('EUR')
      .then((res) => setFxData(res))
      .catch(() => {});
  }, [query, fxData, isOnline]);

  // Optional auto-focus on desktop hero start-page when opted in
  useEffect(() => {
    if (isModal || !portalPrefs.autoFocusOmnibox) return;
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    const timer = window.setTimeout(() => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (!activeTag || activeTag === 'body') {
        inputRef.current?.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isModal, portalPrefs.autoFocusOmnibox]);

  // Apply ?q= OpenSearch prefill when present without wiping on subsequent renders
  useEffect(() => {
    if (!isModal || !commandOpen || !initialOmniboxQuery) return;
    setQuery(initialOmniboxQuery);
    setInitialOmniboxQuery(null);
    setSelectedIndex(0);
  }, [commandOpen, isModal, initialOmniboxQuery, setInitialOmniboxQuery]);

  // Autofocus modal input when opened, and reset query cleanly when closed
  useEffect(() => {
    if (!isModal) return;
    if (commandOpen) {
      setSelectedIndex(0);
      setUserNavigatedList(false);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
    setQuery('');
    setUserNavigatedList(false);
  }, [commandOpen, isModal]);

  // Close hero dropdown on outside click
  useEffect(() => {
    if (isModal || !focused) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [isModal, focused]);

  const effectiveSites = useMemo(() => {
    if ((state.externalSites ?? []).length > 0) return state.externalSites;
    return getStarterSitesForPreset(portalPrefs.starterPreset ?? 'general', locale);
  }, [state.externalSites, portalPrefs.starterPreset, locale]);

  const [engine, setEngine] = useState<typeof import('../utils/search')>();
  const allBangs = useMemo(
    () => engine?.collectSiteBangs(effectiveSites, locale) ?? [],
    [engine, effectiveSites, locale]
  );

  const bangMatch = useMemo(
    () => engine?.parseSiteBangQuery(query, effectiveSites, locale),
    [engine, query, effectiveSites, locale]
  );

  const text = query.trim();
  const scoped = (/^[>!#:]/.test(text) && !bangMatch) || /^(resume|weiter|이어하기)$/i.test(text);
  const localOnly = scoped || /^[@=+]/.test(text);
  const [failed, setFailed] = useState(false);
  const pending = useRef<{query: string; alternate: boolean} | null>(null);
  const active = isModal ? commandOpen : focused;
  useEffect(() => {
    if (!active || engine) return;
    let cancelled = false;
    setFailed(false);
    import('../utils/search').then(module => {
      if (!cancelled) setEngine(module);
    }).catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, [active, engine]);

  const inlineAnswer = useMemo(
    () =>
      engine?.evaluateOmniboxInlineUtility(query, {
        locale,
        eurRates: fxData,
      }),
    [engine, query, locale, fxData]
  );

  const directUrl = useMemo(
    () => (scoped || bangMatch ? null : detectDirectUrl(query)),
    [query, bangMatch, scoped]
  );

  const smartIntent = useMemo(
    () => (scoped || bangMatch || directUrl || inlineAnswer ? null : engine?.parseSmartCaptureQuery(query)),
    [engine, query, bangMatch, directUrl, inlineAnswer, scoped]
  );

  const localResults = useMemo(() => {
    if (!engine || bangMatch || /^[@=]/.test(text)) return [];
    const mergedState =
      (state.externalSites ?? []).length > 0
        ? state
        : { ...state, externalSites: effectiveSites };
    return engine.searchOmnibox(query, mergedState, locale)
      .slice(0, isModal ? 10 : 7);
  }, [state, effectiveSites, query, locale, engine, text, bangMatch, isModal]);

  const matchingBangSuggestions = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed.startsWith('@') || bangMatch?.query) return [];
    const prefix = trimmed.slice(1).toLowerCase();
    return allBangs
      .filter(
        (b) =>
          b.bang.startsWith(prefix) ||
          b.label.toLowerCase().includes(prefix)
      )
      .slice(0, 6);
  }, [query, bangMatch, allBangs]);

  useEffect(() => {
    setSelectedIndex(0);
    setUserNavigatedList(false);
  }, [query]);

  const provider = portalPrefs.searchProvider;
  const providerMeta =
    SEARCH_PROVIDERS.find((p) => p.id === provider) ?? SEARCH_PROVIDERS[0];
  const openNewTab = portalPrefs.openLinksInNewTab;
  const enterMode: OmniboxEnterBehavior = portalPrefs.omniboxEnterBehavior ?? 'smart';

  const closeOverlay = () => {
    pending.current = null;
    setFocused(false);
    if (isModal) setCommandOpen(false);
  };

  const handleCopyAnswer = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedAnswer(true);
    markOmniboxUsed();
    showToast(`${ct.omnibox.copiedAnswerToast}: ${text}`);
    window.setTimeout(() => setCopiedAnswer(false), 1600);
  };

  const executeLocalResult = (item: SearchResultItem) => {
    markOmniboxUsed();
    if (query.trim()) addRecentSearch(query.trim());
    const act = item.action;
    switch (act.type) {
      case 'copy_calc':
        handleCopyAnswer(act.formatted);
        break;
      case 'direct_url':
        launchExternalUrl(act.hostname, act.url, 'resource_open');
        triggerAnchorNavigation(act.url, openNewTab);
        break;
      case 'web_search':
        launchExternalUrl(item.title, act.url, 'resource_open');
        triggerAnchorNavigation(act.url, openNewTab);
        break;
      case 'inspect_app': {
        const app = getAppById(act.appId);
        if (app) {
          launchApp(app);
          triggerAnchorNavigation(app.url, openNewTab);
        }
        break;
      }
      case 'open_deeplink': {
        const app = getAppById(act.appId);
        if (app) {
          const suffix = act.url.startsWith(app.url) ? act.url.slice(app.url.length) : undefined;
          launchApp(app, suffix);
          triggerAnchorNavigation(act.url, openNewTab);
        }
        break;
      }
      case 'open_site':
        launchExternalUrl(item.title, act.url, 'resource_open');
        triggerAnchorNavigation(act.url, openNewTab);
        break;
      case 'launch_shortcut':
        launchExternalUrl(item.title, act.url, 'shortcut_launch');
        triggerAnchorNavigation(act.url, openNewTab);
        break;
      case 'navigate':
        navigate(act.route);
        break;
      case 'switch_workspace':
        selectWorkspace(act.workspaceId);
        navigate(`/workspaces/${act.workspaceId}`);
        break;
      case 'open_document':
        setActiveDocumentId(act.documentId);
        navigate('/documents');
        break;
      case 'focus_task':
        startFocusForTask(act.taskId);
        break;
      case 'open_inbox':
        navigate('/inbox');
        break;
      case 'quick_capture':
        captureToInbox({ workspaceId, kind: 'note', title: act.text });
        break;
      case 'quick_task':
        addTask({ workspaceId, title: act.text, priority: 'medium' });
        showToast(`${pt.daily.addTaskBtn}: "${act.text}"`);
        break;
      case 'studio':
        setCustomizeDrawerOpen('studio');
        break;
      case 'set_locale':
        updatePreferences({ locale: act.locale });
        break;
      case 'set_theme':
        updatePreferences({ theme: act.theme });
        break;
      case 'run_flow': {
        const flow = [...BUILT_IN_FLOWS, ...state.customFlows].find((f) => f.id === act.flowId);
        if (flow) {
          startFlowRunner(flow);
          navigate('/flows');
        }
        break;
      }
    }
    closeOverlay();
  };

  const executeSmartIntent = (intent: SmartCaptureIntent) => {
    markOmniboxUsed();
    addRecentSearch(query.trim());
    if (intent.kind === 'task') {
      addTask({
        title: intent.title,
        workspaceId,
        priority: intent.priority,
        dueDate: intent.dueDate,
        dueTime: intent.dueTime,
        tags: intent.tags,
      });
      showToast(`${prod.smartCapture.capturedTaskToast}: "${intent.title}"`);
    } else if (intent.kind === 'block') {
      addTimeBlock({
        workspaceId,
        date: intent.date,
        startMinutes: intent.startMinutes,
        endMinutes: intent.endMinutes,
        title: intent.title,
        category: intent.category,
      });
      showToast(
        `${prod.smartCapture.capturedBlockToast}: "${intent.title}" (${formatMinutesToHHMM(
          intent.startMinutes
        )}–${formatMinutesToHHMM(intent.endMinutes)})`
      );
    } else if (intent.kind === 'habit') {
      toggleOrCreateHabitByTitle(intent.title);
      showToast(`${prod.smartCapture.capturedHabitToast}: "${intent.title}"`);
    } else if (intent.kind === 'focus') {
      startPomodoroFocus(intent.durationMinutes, intent.goal);
      showToast(`${prod.smartCapture.startedFocusToast} (${intent.durationMinutes}m)`);
    }
    setQuery('');
    closeOverlay();
  };

  const activeLocal =
    selectedIndex >= 0 && selectedIndex < localResults.length
      ? localResults[selectedIndex]
      : undefined;
  const isHighConfLocal = Boolean(
    query.trim() && activeLocal && engine?.isHighConfidenceLocalMatch(query.trim(), activeLocal)
  );
  const hasPrimaryDirectAction = Boolean(
    (bangMatch && bangMatch.query) || directUrl || inlineAnswer || smartIntent
  );
  const willEnterRunLocal = Boolean(
    query.trim() &&
      !hasPrimaryDirectAction &&
      activeLocal &&
      ((scoped && text.length > 1) || userNavigatedList || (!scoped && enterMode === 'smart' && isHighConfLocal))
  );
  const willEnterRunWeb = Boolean(
    query.trim() && !hasPrimaryDirectAction && !willEnterRunLocal
  );

  const runWebSearch = (trimmed: string) => {
    const searchUrl = buildExternalSearchUrl(trimmed, provider, 'web', locale);
    addRecentSearch(trimmed);
    launchExternalUrl(`${providerMeta.name}: ${trimmed}`, searchUrl, 'resource_open');
    triggerAnchorNavigation(searchUrl, openNewTab);
    closeOverlay();
  };

  const executePrimarySubmit = (useAlternateAction = false) => {
    const trimmed = query.trim();
    if (!engine && active) {
      pending.current = {query, alternate: useAlternateAction};
      return;
    }
    if (userNavigatedList && activeLocal && !useAlternateAction) {
      executeLocalResult(activeLocal);
      return;
    }
    if (scoped) {
      if (activeLocal && (text.length > 1 || userNavigatedList)) executeLocalResult(activeLocal);
      return;
    }
    if ((localOnly || bangMatch) && !hasPrimaryDirectAction) return;
    if (!trimmed) {
      if (localResults[selectedIndex]) {
        executeLocalResult(localResults[selectedIndex]);
      }
      return;
    }

    markOmniboxUsed();

    // Shift+Enter executes the alternate behavior:
    // - In Smart-first mode: always search the web
    // - In Web-search mode: execute top local/smart match if available
    if (useAlternateAction && !localOnly && !smartIntent && !bangMatch) {
      if (enterMode === 'smart') {
        runWebSearch(trimmed);
        return;
      }
      if (inlineAnswer) {
        if (inlineAnswer.kind === 'translate' && inlineAnswer.url) {
          addRecentSearch(trimmed);
          launchExternalUrl(inlineAnswer.label, inlineAnswer.url, 'resource_open');
          triggerAnchorNavigation(inlineAnswer.url, openNewTab);
          closeOverlay();
          return;
        }
        if ('copyValue' in inlineAnswer && inlineAnswer.copyValue) {
          addRecentSearch(trimmed);
          handleCopyAnswer(inlineAnswer.copyValue);
          return;
        }
      }
      if (smartIntent) {
        executeSmartIntent(smartIntent);
        return;
      }
      if (activeLocal) {
        executeLocalResult(activeLocal);
        return;
      }
      runWebSearch(trimmed);
      return;
    }

    // 1. @bang search
    if (bangMatch && bangMatch.query) {
      addRecentSearch(trimmed);
      launchExternalUrl(
        `${bangMatch.bang.label}: ${bangMatch.query}`,
        bangMatch.url,
        'resource_open'
      );
      triggerAnchorNavigation(bangMatch.url, openNewTab);
      closeOverlay();
      return;
    }

    // 2. Direct URL
    if (directUrl) {
      addRecentSearch(trimmed);
      launchExternalUrl(directUrl.hostname, directUrl.url, 'resource_open');
      triggerAnchorNavigation(directUrl.url, openNewTab);
      closeOverlay();
      return;
    }

    // 3. Inline instant answer (translate opens URL; calc/FX/unit/time copies result on Enter)
    if (inlineAnswer) {
      if (inlineAnswer.kind === 'translate' && inlineAnswer.url) {
        addRecentSearch(trimmed);
        launchExternalUrl(inlineAnswer.label, inlineAnswer.url, 'resource_open');
        triggerAnchorNavigation(inlineAnswer.url, openNewTab);
        closeOverlay();
        return;
      }
      if ('copyValue' in inlineAnswer && inlineAnswer.copyValue) {
        addRecentSearch(trimmed);
        handleCopyAnswer(inlineAnswer.copyValue);
        return;
      }
    }

    // 3.5 Smart natural-language productivity capture
    if (smartIntent) {
      executeSmartIntent(smartIntent);
      return;
    }

    // 4. Local match:
    // - Explicit arrow-key selection always runs the selected row
    // - In Smart-first mode, high-confidence app / deep-link / site matches open directly
    // - Freeform web queries in BOTH hero and modal Omnibox go to Web Search instead of capturing notes
    if (willEnterRunLocal && activeLocal) {
      executeLocalResult(activeLocal);
      return;
    }

    // 5. Default web search via selected provider
    runWebSearch(trimmed);
  };

  useEffect(() => {
    const next = pending.current;
    if (!active || failed || next?.query !== query) pending.current = null;
    else if (engine && next) {
      pending.current = null;
      executePrimarySubmit(next.alternate);
    }
  }, [engine, active, query, failed]);

  useEffect(() => {
    if (userNavigatedList) containerRef.current?.querySelector('[data-selected=true]')?.scrollIntoView({block:'nearest'});
  }, [selectedIndex, userNavigatedList]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (localResults.length > 0) {
        setSelectedIndex((prev) => (userNavigatedList ? (prev + 1) % localResults.length : 0));
        setUserNavigatedList(true);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (localResults.length > 0) {
        setSelectedIndex((prev) =>
          userNavigatedList
            ? (prev - 1 + localResults.length) % localResults.length
            : localResults.length - 1
        );
        setUserNavigatedList(true);
      }
    } else if (e.key === 'Tab' && matchingBangSuggestions.length > 0) {
      e.preventDefault();
      setQuery(`@${matchingBangSuggestions[0].bang} `);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executePrimarySubmit(e.shiftKey);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlay();
      inputRef.current?.blur();
    }
  };

  if (!isVisible) return null;

  const showHeroDropdown =
    !isModal &&
    focused &&
    (query.trim().length > 0 ||
      state.recentSearches.length > 0 ||
      localResults.length > 0);

  const renderInlineAnswerBanner = () => {
    if (!inlineAnswer) return null;
    const icon =
      inlineAnswer.kind === 'calc' ? (
        <Calculator className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
      ) : inlineAnswer.kind === 'time' ? (
        <Clock className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
      ) : inlineAnswer.kind === 'translate' ? (
        <Languages className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
      ) : (
        <ArrowLeftRight className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
      );

    const copyText = 'copyValue' in inlineAnswer ? inlineAnswer.copyValue : undefined;
    const actionUrl = inlineAnswer.kind === 'translate' ? inlineAnswer.url : undefined;

    return (
      <div className="px-4 py-3 bg-[#F7F9FC] dark:bg-[#1C2330] border-b border-[#E2E6ED] dark:border-[#262F3D] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2E6ED] dark:border-[#262F3D] flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
              {pt.ultimate.omniboxInstantAnswer} · {inlineAnswer.label}
            </div>
            <div className="font-mono text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate tabular-nums">
              {inlineAnswer.primary}
            </div>
            {inlineAnswer.secondary && (
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                {inlineAnswer.secondary}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {copyText && (
            <button
              type="button"
              onClick={() => handleCopyAnswer(copyText)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
            >
              {copiedAnswer ? (
                <Check className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{pt.utilities.calcCopy}</span>
              <span className="hidden sm:inline font-mono text-[10px] text-[#64748B]">Enter</span>
            </button>
          )}
          {actionUrl && (
            <a
              href={actionUrl}
              target={openNewTab ? '_blank' : '_self'}
              rel={openNewTab ? 'noopener noreferrer' : undefined}
              onClick={() => {
                launchExternalUrl(inlineAnswer.label, actionUrl, 'resource_open');
                closeOverlay();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-medium hover:bg-[#1D4ED8]"
            >
              <span>{pt.utilities.textTranslate}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
          {(inlineAnswer.kind === 'calc' ||
            inlineAnswer.kind === 'currency' ||
            inlineAnswer.kind === 'unit') && (
            <button
              type="button"
              onClick={() => {
                closeOverlay();
                openUtilitiesDrawer(
                  inlineAnswer.kind === 'currency'
                    ? 'currency'
                    : inlineAnswer.kind === 'unit'
                    ? 'units'
                    : 'calc'
                );
              }}
              className="hidden sm:inline-flex items-center px-2 py-1.5 rounded-lg text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              {pt.ultimate.quickToolsLabel}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderDropdownBody = () => {
    const webUrl = query.trim()
      ? buildExternalSearchUrl(query.trim(), provider, 'web', locale)
      : '';

    return (
      <div className="divide-y divide-[#E2E6ED] dark:divide-[#262F3D] max-h-[62vh] overflow-y-auto">
        {!text && <div className="flex flex-wrap gap-2 p-3 text-xs">
          {[
            ['>', dict.command.groupCommands], ['!', dict.command.groupWorkspaces],
            ['#', locale === 'ko' ? '태그' : 'Tags'], [':', ({en:'Local',de:'Lokal',ko:'로컬'})[locale]],
            ['resume', pt.ultimate.continueStripTitle],
          ].map(([key,label]) => <button type="button" key={key}
            className="rounded-lg border border-slate-400/40 px-2 py-1 hover:text-blue-500"
            onClick={() => {setQuery(key); inputRef.current?.focus();}}>
            <strong>{key}</strong> {label}
          </button>)}
        </div>}
        {failed && <div role="alert" className="p-3 text-sm">{({en:'Search unavailable. Reopen to retry.',de:'Suche nicht verfügbar. Zum Wiederholen erneut öffnen.',ko:'검색을 사용할 수 없습니다. 다시 열어 주세요.'})[locale]}</div>}
        {engine && scoped && !localResults.length && <div role="status" className="p-3 text-sm">{dict.command.noResults}</div>}
        {renderInlineAnswerBanner()}

        {/* Smart Natural-Language Productivity Capture */}
        {smartIntent && (() => {
          const existingHabitMatch =
            smartIntent.kind === 'habit'
              ? (state.habits ?? []).some(
                  (h) => !h.archived && h.title.toLowerCase() === smartIntent.title.toLowerCase()
                )
              : false;
          const actionLabel =
            smartIntent.kind === 'task'
              ? prod.smartCapture.createTaskAction
              : smartIntent.kind === 'block'
              ? prod.smartCapture.createBlockAction
              : smartIntent.kind === 'habit'
              ? existingHabitMatch
                ? prod.smartCapture.toggleHabitAction
                : prod.smartCapture.createHabitAction
              : prod.smartCapture.startFocusAction;

          const primaryText =
            smartIntent.kind === 'focus'
              ? smartIntent.goal || `${smartIntent.durationMinutes}${prod.review.minutesUnit}`
              : smartIntent.title;

          const metaParts: string[] = [];
          if (smartIntent.kind === 'task') {
            if (smartIntent.dueDate) metaParts.push(smartIntent.dueDate);
            if (smartIntent.dueTime) metaParts.push(smartIntent.dueTime);
            metaParts.push(smartIntent.priority.toUpperCase());
            if (smartIntent.tags.length > 0) {
              metaParts.push(smartIntent.tags.map((t) => `#${t}`).join(' '));
            }
          } else if (smartIntent.kind === 'block') {
            metaParts.push(
              `${formatMinutesToHHMM(smartIntent.startMinutes)}–${formatMinutesToHHMM(
                smartIntent.endMinutes
              )}`
            );
            metaParts.push(smartIntent.date);
            metaParts.push(prod.timeBlocks.categories[smartIntent.category]);
          } else if (smartIntent.kind === 'focus') {
            metaParts.push(`${smartIntent.durationMinutes}${prod.review.minutesUnit}`);
            metaParts.push(prod.pomodoro.phases.focus);
          } else if (smartIntent.kind === 'habit') {
            metaParts.push(prod.habits.cadenceDaily);
          }

          return (
            <button
              type="button"
              onClick={() => executeSmartIntent(smartIntent)}
              className="w-full px-4 py-3 bg-[#EFF6FF] dark:bg-[#1E293B]/70 hover:bg-[#DBEAFE]/70 dark:hover:bg-[#1E293B] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#161B22] border border-[#BFDBFE] dark:border-[#334155] flex items-center justify-center shrink-0 text-[#2563EB] dark:text-[#60A5FA]">
                  {smartIntent.kind === 'task' ? (
                    <CheckSquare className="w-4 h-4" aria-hidden="true" />
                  ) : smartIntent.kind === 'block' ? (
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                  ) : smartIntent.kind === 'habit' ? (
                    <Flame className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Timer className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    {prod.smartCapture.sectionTitle} · {actionLabel}
                  </div>
                  <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {primaryText}
                  </div>
                  {metaParts.length > 0 && (
                    <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] truncate tabular-nums">
                      {metaParts.join(' · ')}
                    </div>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-medium shrink-0">
                <span>Enter</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>
          );
        })()}

        {/* Active @bang scope action */}
        {bangMatch && (
          <div className="px-4 py-3 bg-[#EFF6FF] dark:bg-[#1E293B]/60 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-medium text-[#2563EB] dark:text-[#60A5FA]">
                @{bangMatch.bang.bang} · {pt.ultimate.omniboxBangActive}
              </div>
              <div className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {pt.ultimate.omniboxOpenIn} {bangMatch.bang.label}
                {bangMatch.query ? `: "${bangMatch.query}"` : ''}
              </div>
            </div>
            {bangMatch.query ? (
              <a
                href={bangMatch.url}
                target={openNewTab ? '_blank' : '_self'}
                rel={openNewTab ? 'noopener noreferrer' : undefined}
                onClick={() => {
                  addRecentSearch(query.trim());
                  launchExternalUrl(
                    `${bangMatch.bang.label}: ${bangMatch.query}`,
                    bangMatch.url,
                    'resource_open'
                  );
                  closeOverlay();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-medium shrink-0"
              >
                <span>Enter</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-xs text-[#475569] dark:text-[#94A3B8] shrink-0">
                ...
              </span>
            )}
          </div>
        )}

        {/* @bang autocomplete suggestions */}
        {matchingBangSuggestions.length > 0 && (
          <div className="p-2 grid grid-cols-2 sm:grid-cols-3 gap-1">
            {matchingBangSuggestions.map((b) => (
              <button
                key={b.bang}
                type="button"
                onClick={() => {
                  setQuery(`@${b.bang} `);
                  inputRef.current?.focus();
                }}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs hover:bg-[#F1F5F9] dark:hover:bg-[#1C2330] cursor-pointer"
              >
                <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {b.label}
                </span>
                <span className="font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA] shrink-0">
                  @{b.bang}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Direct URL row */}
        {directUrl && (
          <a
            href={directUrl.url}
            target={openNewTab ? '_blank' : '_self'}
            rel={openNewTab ? 'noopener noreferrer' : undefined}
            onClick={() => {
              addRecentSearch(query.trim());
              launchExternalUrl(directUrl.hostname, directUrl.url, 'resource_open');
              closeOverlay();
            }}
            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Globe className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {directUrl.hostname}
                </div>
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                  {pt.searchDirectOpen} · {directUrl.url}
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
          </a>
        )}

        {/* Local matches (Apps, Sites, Boards, Tasks, Docs, Commands) */}
        {localResults.length > 0 && (
          <div className="py-1.5">
            {localResults.map((item, idx) => {
              const rowWillEnter =
                idx === selectedIndex &&
                (userNavigatedList ||
                  (!query.trim() && idx === 0) ||
                  (willEnterRunLocal && idx === selectedIndex));
              return (
                <button
                  key={item.id}
                  data-selected={idx === selectedIndex && userNavigatedList}
                  type="button"
                  onClick={() => executeLocalResult(item)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    rowWillEnter
                      ? 'bg-[#EFF6FF] dark:bg-[#1E293B]/70'
                      : 'hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330]'
                  }`}
                >
                  <Cue name={item.kind} tile />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                      {item.meta ? `${item.meta} · ` : ''}
                      {item.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {rowWillEnter && (
                      <span className="hidden sm:inline font-mono text-[10px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                        {ct.omnibox.enterLaunchHint}
                      </span>
                    )}
                    {item.externalUrl ? (
                      <ArrowUpRight className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Recent searches (when empty query) */}
        {!query.trim() && state.recentSearches.length > 0 && (
          <div className="px-4 py-3 space-y-2">
            <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
              {pt.ultimate.omniboxRecentSearches}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {state.recentSearches.slice(0, 6).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    inputRef.current?.focus();
                  }}
                  className="text-xs text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Web Search action row */}
        {query.trim() && !bangMatch && !localOnly && !smartIntent && (
          <a
            href={webUrl}
            target={openNewTab ? '_blank' : '_self'}
            rel={openNewTab ? 'noopener noreferrer' : undefined}
            onClick={() => {
              markOmniboxUsed();
              addRecentSearch(query.trim());
              launchExternalUrl(`${providerMeta.name}: ${query.trim()}`, webUrl, 'resource_open');
              closeOverlay();
            }}
            className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
              willEnterRunWeb
                ? 'bg-[#EFF6FF] dark:bg-[#1E293B]/70'
                : 'bg-[#F7F9FC]/70 dark:bg-[#0D1117]/40 hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]/60'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 text-xs sm:text-sm">
              <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
              <span className="text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {pt.searchWebAction} ({providerMeta.name}):{' '}
                <strong className="font-semibold">{query.trim()}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`hidden sm:inline font-mono text-[10px] ${
                  willEnterRunWeb
                    ? 'font-semibold text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {willEnterRunWeb
                  ? ct.omnibox.enterWebHint
                  : enterMode === 'smart'
                  ? ct.omnibox.shiftEnterWebHint
                  : ct.omnibox.shiftEnterSmartHint}
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            </div>
          </a>
        )}
      </div>
    );
  };

  const renderEnterModeFooter = () => (
    <div className="px-4 py-2 border-t border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117]/60 flex items-center justify-between gap-3 text-[11px] text-[#475569] dark:text-[#94A3B8]">
      <div className="inline-flex items-center gap-1.5 min-w-0">
        <span className="shrink-0">Enter:</span>
        <div
          role="group"
          aria-label={ct.omnibox.enterBehaviorLabel}
          className="inline-flex items-center rounded-md border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-0.5"
        >
          {(
            [
              ['smart', ct.omnibox.enterModeSmart],
              ['web', ct.omnibox.enterModeWeb],
            ] as Array<[OmniboxEnterBehavior, string]>
          ).map(([mode, label]) => {
            const active = enterMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => updatePortalPrefs({ omniboxEnterBehavior: mode })}
                aria-pressed={active}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <span className="font-mono shrink-0 hidden sm:inline">
        ↑↓ · {localOnly || smartIntent ? 'Enter' : enterMode === 'smart' ? ct.omnibox.shiftEnterWebHint : ct.omnibox.shiftEnterSmartHint} · Esc
      </span>
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-[2px]"
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={dict.nav.command}
        onClick={closeOverlay}
      >
        <div
          className="w-full max-w-2xl rounded-2xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E2E6ED] dark:border-[#262F3D]">
            <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={pt.ultimate.omniboxPlaceholder}
              aria-label={pt.ultimate.omniboxPlaceholder}
              className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
            />
            <select
              value={provider}
              onChange={(e) =>
                updatePortalPrefs({ searchProvider: e.target.value as SearchProviderId })
              }
              aria-label={pt.searchProviderLabel}
              className="px-2 py-1 rounded-md border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
            >
              {SEARCH_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={closeOverlay}
              aria-label={dict.nav.close}
              className="p-1.5 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {renderDropdownBody()}
          {renderEnterModeFooter()}
        </div>
      </div>
    );
  }

  // Hero variant for Daily Portal
  const hasImageAtmosphere =
    portalPrefs.atmosphere === 'scenic' || portalPrefs.atmosphere === 'dusk';

  const exampleTools = [
    { label: prod.smartCapture.hintExample, query: prod.smartCapture.hintExample },
    { label: '250 eur to krw', query: '250 eur to krw' },
    { label: 'time seoul', query: 'time seoul' },
    { label: locale === 'ko' ? 'tr 안녕 to en' : 'tr hello to de', query: locale === 'ko' ? 'tr 안녕 to en' : 'tr hello to de' },
  ];

  return (
    <div ref={containerRef} className="relative w-full max-w-[820px] mx-auto">
      <div
        className={`flex items-center gap-2 rounded-2xl border bg-white/98 dark:bg-[#161B22]/98 backdrop-blur-sm px-3.5 sm:px-4 h-[56px] transition-all duration-150 ${
          focused
            ? 'border-[#2563EB] dark:border-[#3B82F6] ring-4 ring-[#2563EB]/12 dark:ring-[#3B82F6]/20 shadow-md'
            : hasImageAtmosphere
            ? 'border-white/70 dark:border-[#334155] shadow-lg shadow-slate-900/10'
            : 'border-[#E2E6ED] dark:border-[#262F3D] hover:border-[#CBD5E1] dark:hover:border-[#334155] shadow-xs'
        }`}
      >
        <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
        <input
          id="portal-hero-omnibox"
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!focused) setFocused(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={activeHeroPlaceholder}
          aria-label={pt.ultimate.omniboxPlaceholder}
          className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label={pt.utilities.calcClear}
            className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <div className="h-5 w-px bg-[#E2E6ED] dark:bg-[#262F3D] shrink-0" aria-hidden="true" />
        <select
          value={provider}
          onChange={(e) =>
            updatePortalPrefs({ searchProvider: e.target.value as SearchProviderId })
          }
          aria-label={pt.searchProviderLabel}
          className="bg-transparent text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] pr-1 focus:outline-none cursor-pointer shrink-0"
        >
          {SEARCH_PROVIDERS.map((p) => (
            <option key={p.id} value={p.id} className="bg-white dark:bg-[#161B22]">
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setManualHintsOpen((prev) => !prev)}
          aria-expanded={manualHintsOpen || !portalPrefs.omniboxHintsDismissed}
          aria-label={ct.omnibox.syntaxToggleLabel}
          title={ct.omnibox.syntaxToggleLabel}
          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#2563EB] dark:text-[#94A3B8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer shrink-0"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => executePrimarySubmit(false)}
          className="hidden sm:inline-flex items-center justify-center px-4 h-9 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          {pt.searchButton}
        </button>
      </div>

      {/* Collapsible capability hints — auto-collapses after first search/capture for a calmer start page */}
      {((!portalPrefs.omniboxHintsDismissed && profile.hints!=='hide' && profile.simple!=='yes') || manualHintsOpen) && (
        <div
          className={`mt-2 px-1 flex flex-wrap items-center justify-between gap-2 text-xs ${
            portalPrefs.atmosphere === 'dusk'
              ? 'text-slate-200/90'
              : portalPrefs.atmosphere === 'scenic'
              ? 'text-[#334155] dark:text-slate-200/90'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            {(['@yt', '@n', '@gh', '@w'] as const).map((shortcut) => (
              <button
                key={shortcut}
                type="button"
                onClick={() => {
                  setQuery(`${shortcut} `);
                  setFocused(true);
                  inputRef.current?.focus();
                }}
                className={`font-mono text-[11px] px-2 py-0.5 rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  portalPrefs.atmosphere === 'dusk'
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-[#E2E6ED]/90 dark:border-[#262F3D] bg-white/80 dark:bg-[#161B22]/80 text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:text-[#60A5FA]'
                }`}
              >
                {shortcut}
              </button>
            ))}
            <span aria-hidden="true" className="opacity-50">·</span>
            {exampleTools.map((ex, idx) => (
              <button
                key={ex.query}
                type="button"
                onClick={() => {
                  setQuery(ex.query);
                  setFocused(true);
                  inputRef.current?.focus();
                }}
                className={`text-[11px] px-2 py-0.5 rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  idx >= 2 ? 'hidden md:inline-flex' : 'inline-flex'
                } ${
                  portalPrefs.atmosphere === 'dusk'
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-[#E2E6ED]/90 dark:border-[#262F3D] bg-white/80 dark:bg-[#161B22]/80 text-[#334155] dark:text-[#CBD5E1] hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:text-[#60A5FA]'
                }`}
              >
                {ex.label}
              </button>
            ))}
          </div>
          <span className="hidden sm:inline font-mono text-[11px] opacity-80">
            {ct.omnibox.shiftEnterWebHint} · /
          </span>
        </div>
      )}

      {/* Hero dropdown results */}
      {showHeroDropdown && (
        <div className="absolute left-0 right-0 top-[62px] z-40 rounded-2xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] shadow-2xl overflow-hidden">
          {renderDropdownBody()}
          {renderEnterModeFooter()}
        </div>
      )}
    </div>
  );
}
