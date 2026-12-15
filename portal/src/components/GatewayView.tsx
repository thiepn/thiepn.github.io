import { Cue } from './Cue';
import { recentWork } from '../utils/continuity';
import { getAppById } from '../data/registry';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Copy,
  Download,
  FilePlus2,
  Flame,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Ruler,
  Share,
  SlidersHorizontal,
  Sun,
  Timer,
  Trash2,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import duskBackdrop from '../assets/images/masthead_dusk_horizon_1796907372973.jpg';
import scenicBackdrop from '../assets/images/masthead_horizon_scenic_1796907372715.jpg';
import { useHub, type UtilityTabId } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { PRODUCTIVITY_TRANSLATIONS } from '../i18n/productivityTranslations';
import type {
  PomodoroPhase,
  PortalAtmosphereId,
  PortalModuleId,
  PortalWeatherLocation,
} from '../types/hub';
import { getTodayIsoDate } from '../utils/intelligence';
import {
  describeWmoCode,
  fetchLiveWeather,
  getCachedWeather,
  PRESET_CITIES,
  searchWeatherCities,
  type LiveWeatherData,
} from '../utils/liveFeeds';
import {
  computeHabitStreaks,
  formatMinutesToHHMM,
  getDurationForPomodoroPhase,
  getNextUpcomingTimeBlock,
} from '../utils/productivity';
import { usePWAInstall } from '../utils/usePWAInstall';
import { PortalFeedsModule } from './portal/PortalFeedsModule';
import { UnifiedLaunchpad } from './portal/UnifiedLaunchpad';
import { UnifiedOmnibox } from './UnifiedOmnibox';

const DEFAULT_CITY: PortalWeatherLocation = PRESET_CITIES[0];

const COMPANION_MODULES: ReadonlySet<PortalModuleId> = new Set([
  'weather',
  'tasks',
  'calendar',
  'workspaces',
  'utilities',
]);

function WeatherGlyph({ code, className }: { code: number; className?: string }) {
  if (code === 0) return <Sun className={className} aria-hidden="true" />;
  if (code === 45 || code === 48) return <CloudFog className={className} aria-hidden="true" />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain className={className} aria-hidden="true" />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <CloudSnow className={className} aria-hidden="true" />;
  }
  if (code >= 95) return <CloudLightning className={className} aria-hidden="true" />;
  return <Cloud className={className} aria-hidden="true" />;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GatewayView() {
  const {
    state, profile, layout,
    locale,
    dict,
    isOnline,
    portalPrefs,
    navigate,
    launchApp,
    updatePortalPrefs,
    setCustomizeDrawerOpen,
    openUtilitiesDrawer,
    addTask,
    captureToInbox,
    toggleTaskComplete,
    toggleHabitForDate,
    setPomodoroPhase,
    startFocusForTask,
    updateFocusSession,
    createDocument,
    setActiveDocumentId,
    showToast,
  } = useHub();

  const pt = PORTAL_TRANSLATIONS[locale];
  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const openTarget = portalPrefs.openLinksInNewTab ? '_blank' : '_self';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const atmosphere: PortalAtmosphereId = portalPrefs.atmosphere ?? 'nordic';
  const isDusk = atmosphere === 'dusk';
  const isScenic = atmosphere === 'scenic';
  const isPaper = atmosphere === 'paper';

  // Clock & greeting
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const identity = profile.avatar ? <img className="studio-avatar" alt="" src={profile.avatar} /> : profile.initials ? <span className="studio-avatar">{profile.initials}</span> : null;
  const hour = now.getHours();
  const greeting = profile.greeting || (
    hour < 12
      ? pt.daily.greetingMorning
      : hour < 18
      ? pt.daily.greetingAfternoon
      : pt.daily.greetingEvening);

  const localeTag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';
  const editorialDateLabel = profile.date==='iso'?getTodayIsoDate():profile.date==='long'?now.toLocaleDateString(localeTag,{dateStyle:'full'}):new Intl.DateTimeFormat(localeTag, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);
  const dateLabel = new Intl.DateTimeFormat(localeTag, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);
  const timeLabel = new Intl.DateTimeFormat(localeTag, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: profile.clock === '12',
  }).format(now);

  // Weather state — keyed cleanly by primitive coordinates & unit (no stale previous-city leak)
  const weatherLocation = portalPrefs.weatherLocation ?? DEFAULT_CITY;
  const locName = weatherLocation.name;
  const locLat = weatherLocation.latitude;
  const locLon = weatherLocation.longitude;
  const locCountry = weatherLocation.country;
  const tempUnit = portalPrefs.temperatureUnit ?? 'c';

  const [weather, setWeather] = useState<LiveWeatherData | null>(() =>
    getCachedWeather(weatherLocation, tempUnit)
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState(false);
  const [weatherRetryTick, setWeatherRetryTick] = useState(0);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<PortalWeatherLocation[]>([]);
  const [forecastOpen, setForecastOpen] = useState(false);

  useEffect(() => {
    const targetLocation: PortalWeatherLocation = {
      name: locName,
      latitude: locLat,
      longitude: locLon,
      country: locCountry,
    };
    const cached = getCachedWeather(targetLocation, tempUnit);
    if (cached) {
      setWeather(cached);
      setWeatherLoading(false);
      setWeatherError(false);
    } else {
      setWeather(null);
      setWeatherError(false);
      setWeatherLoading(isOnline);
    }

    if (!isOnline) {
      if (!cached) setWeatherError(true);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      fetchLiveWeather(targetLocation, tempUnit)
        .then((data) => {
          if (!active) return;
          setWeather(data);
          setWeatherLoading(false);
          setWeatherError(false);
        })
        .catch(() => {
          if (!active) return;
          setWeatherLoading(false);
          if (!cached) setWeatherError(true);
        });
    }, weatherRetryTick ? 0 : 800);
    return () => {
      window.clearTimeout(timer);
      active = false;
    };
  }, [locName, locLat, locLon, locCountry, tempUnit, isOnline, weatherRetryTick]);

  useEffect(() => {
    if (!cityPickerOpen || cityQuery.trim().length < 2 || !isOnline) {
      setCityResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      searchWeatherCities(cityQuery)
        .then(setCityResults)
        .catch(() => setCityResults([]));
    }, 240);
    return () => window.clearTimeout(timer);
  }, [cityPickerOpen, cityQuery, isOnline]);

  const forecastBounds = useMemo(() => {
    const days = weather?.daily ?? [];
    if (days.length === 0) return { min: 0, max: 1 };
    let min = Infinity;
    let max = -Infinity;
    for (const d of days) {
      if (d.tempMin < min) min = d.tempMin;
      if (d.tempMax > max) max = d.tempMax;
    }
    return { min, max: Math.max(max, min + 1) };
  }, [weather]);

  // Quick capture
  const [quickInput, setQuickInput] = useState('');
  const todayIso = getTodayIsoDate();
  const activeContextId = portalPrefs.activeContextId ?? null;
  const activeContextWorkspaceId = activeContextId?.startsWith('ws:')
    ? activeContextId.slice(3)
    : null;

  const openTasks = useMemo(() => {
    return state.plannerTasks
      .filter((t) => {
        if (t.completed) return false;
        if (activeContextWorkspaceId && t.workspaceId !== activeContextWorkspaceId) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aToday = a.dueDate && a.dueDate <= todayIso ? 0 : 1;
        const bToday = b.dueDate && b.dueDate <= todayIso ? 0 : 1;
        if (aToday !== bToday) return aToday - bToday;
        return a.priority === 'high' ? -1 : b.priority === 'high' ? 1 : 0;
      })
      .slice(0, 3);
  }, [state.plannerTasks, todayIso, activeContextWorkspaceId]);

  // Inline auto-saving Scratchpad (flushes synchronously on blur, unmount, pagehide & visibilitychange)
  const persistedScratchpad = portalPrefs.scratchpad ?? '';
  const [scratchpadDraft, setScratchpadDraft] = useState(persistedScratchpad);
  const [copiedScratchpad, setCopiedScratchpad] = useState(false);
  const scratchpadTimerRef = useRef<number | null>(null);
  const scratchpadDraftRef = useRef(scratchpadDraft);
  const scratchpadDirtyRef = useRef(false);
  const updatePortalPrefsRef = useRef(updatePortalPrefs);

  useEffect(() => {
    updatePortalPrefsRef.current = updatePortalPrefs;
  }, [updatePortalPrefs]);

  useEffect(() => {
    if (!scratchpadDirtyRef.current) {
      setScratchpadDraft(persistedScratchpad);
      scratchpadDraftRef.current = persistedScratchpad;
    }
  }, [persistedScratchpad]);

  const flushScratchpadNow = () => {
    if (scratchpadTimerRef.current) {
      window.clearTimeout(scratchpadTimerRef.current);
      scratchpadTimerRef.current = null;
    }
    if (scratchpadDirtyRef.current) {
      scratchpadDirtyRef.current = false;
      updatePortalPrefsRef.current({ scratchpad: scratchpadDraftRef.current.slice(0, 12000) });
    }
  };

  useEffect(() => {
    const onPageHide = () => flushScratchpadNow();
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushScratchpadNow();
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisChange);
      flushScratchpadNow();
    };
  }, []);

  const handleScratchpadChange = (value: string) => {
    setScratchpadDraft(value);
    scratchpadDraftRef.current = value;
    scratchpadDirtyRef.current = true;
    if (scratchpadTimerRef.current) {
      window.clearTimeout(scratchpadTimerRef.current);
    }
    scratchpadTimerRef.current = window.setTimeout(() => {
      scratchpadTimerRef.current = null;
      scratchpadDirtyRef.current = false;
      updatePortalPrefsRef.current({ scratchpad: scratchpadDraftRef.current.slice(0, 12000) });
    }, 320);
  };

  const handleCopyScratchpad = async () => {
    if (!scratchpadDraft.trim()) return;
    try {
      await navigator.clipboard.writeText(scratchpadDraft);
      setCopiedScratchpad(true);
      showToast(pt.searchCopied);
      window.setTimeout(() => setCopiedScratchpad(false), 1400);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleSaveScratchpadAsDoc = () => {
    const trimmed = scratchpadDraft.trim();
    if (!trimmed) return;
    flushScratchpadNow();
    const firstLine = trimmed.split('\n')[0]?.trim().slice(0, 64);
    const title = firstLine || `${pt.ultimate.scratchpadTitle} · ${dateLabel}`;
    const docId = createDocument({
      title,
      content: trimmed,
      tags: ['portal-note'],
      workspaceId: activeContextWorkspaceId ?? undefined,
    });
    setActiveDocumentId(docId);
    showToast(pt.ultimate.scratchpadPromotedToast);
  };

  const handleClearScratchpad = () => {
    if (!scratchpadDraft) return;
    const previous = scratchpadDraft;
    if (scratchpadTimerRef.current) {
      window.clearTimeout(scratchpadTimerRef.current);
      scratchpadTimerRef.current = null;
    }
    scratchpadDirtyRef.current = false;
    scratchpadDraftRef.current = '';
    setScratchpadDraft('');
    updatePortalPrefs({ scratchpad: '' });
    showToast(pt.ultimate.scratchpadClear, () => {
      scratchpadDirtyRef.current = false;
      scratchpadDraftRef.current = previous;
      setScratchpadDraft(previous);
      updatePortalPrefs({ scratchpad: previous });
    });
  };

  const continueItems = useMemo(() => {
    const list = recentWork(state).slice(0,4);
    if (activeContextWorkspaceId) return list;
    const seen = new Set(list.map(item => item.url));
    for (const saved of (portalPrefs.readLater ?? []).slice(0, 2)) {
      if (seen.has(saved.url)) continue;
      seen.add(saved.url);
      list.push({
        id: `rl-${saved.id}`,
        title: saved.title,
        time: 0,
        url: saved.url,
        isReadLater: true,
      });
      if (list.length >= 6) break;
    }
    return list;
  }, [state, portalPrefs.readLater, activeContextWorkspaceId]);

  const handleAddTask = () => {
    if (!quickInput.trim()) return;
    addTask({
      title: quickInput.trim(),
      priority: 'medium',
      dueDate: todayIso,
      workspaceId: activeContextWorkspaceId ?? undefined,
    });
    setQuickInput('');
  };

  const handleAddNote = () => {
    if (!quickInput.trim()) return;
    captureToInbox({
      kind: 'note',
      title: quickInput.trim(),
      workspaceId: activeContextWorkspaceId ?? undefined,
    });
    setQuickInput('');
  };

  const quickUtilityTriggers: Array<{ id: UtilityTabId; label: string; icon: React.ReactNode }> = [
    { id: 'calc', label: pt.utilities.tabCalc, icon: <Calculator className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'currency', label: pt.utilities.tabCurrency, icon: <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'units', label: pt.utilities.tabUnits, icon: <Ruler className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'clock', label: pt.utilities.tabClock, icon: <Clock className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'text', label: pt.utilities.tabText, icon: <Type className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'date', label: pt.utilities.tabDate, icon: <Calendar className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  const focus = state.focusSession;
  const activePhase: PomodoroPhase = focus.phase ?? 'focus';
  const activePhaseMins = getDurationForPomodoroPhase(focus, activePhase);
  const cyclesTarget = focus.cyclesBeforeLongBreak ?? 4;
  const currentCycleIndex = ((focus.completedFocusCycles ?? 0) % cyclesTarget) + 1;
  const soundEnabled = focus.soundEnabled !== false;
  const activeFocusTask = focus.activeTaskId
    ? state.plannerTasks.find((t) => t.id === focus.activeTaskId)
    : undefined;
  const focusProgressPct =
    activePhaseMins > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((activePhaseMins * 60 - focus.remainingSeconds) / (activePhaseMins * 60)) * 100
            )
          )
        )
      : 0;

  const activeHabits = useMemo(
    () => (state.habits ?? []).filter((h) => !h.archived).slice(0, 5),
    [state.habits]
  );

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nextTimeBlock = useMemo(
    () => getNextUpcomingTimeBlock(state.timeBlocks ?? [], todayIso, nowMinutes),
    [state.timeBlocks, todayIso, nowMinutes]
  );

  const unitSymbol = tempUnit === 'f' ? '°F' : '°C';
  const mastheadBgImage = isScenic ? scenicBackdrop : isDusk ? duskBackdrop : null;

  // Live-connected module visibility & ordering from Customize
  const enabledModules = portalPrefs.enabledModules;
  const moduleOrder = portalPrefs.moduleOrder;
  const launchpadEnabled =
    enabledModules.websites !== false || enabledModules.apps !== false;
  const feedsEnabled = enabledModules.feeds !== false;

  const orderedCompanionIds = useMemo(
    () =>
      moduleOrder.filter(
        (id) => COMPANION_MODULES.has(id) && enabledModules[id] !== false
      ),
    [moduleOrder, enabledModules]
  );

  const feedsBeforeCompanionOnDesktop = useMemo(() => {
    if (!feedsEnabled || orderedCompanionIds.length === 0) return false;
    const feedsIdx = moduleOrder.indexOf('feeds');
    const firstCompanionIdx = moduleOrder.findIndex((id) =>
      orderedCompanionIds.includes(id)
    );
    return feedsIdx !== -1 && firstCompanionIdx !== -1 && feedsIdx < firstCompanionIdx;
  }, [feedsEnabled, moduleOrder, orderedCompanionIds]);

  const renderCompanionModule = (moduleId: PortalModuleId) => {
    switch (moduleId) {
      case 'weather':
        return (
          <div key="weather" data-portal-module="weather" className="p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Cue name="today" tile />{pt.ultimate.todayGlanceTitle}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
                  {dateLabel} · <span className="font-mono">{timeLabel}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updatePortalPrefs({ temperatureUnit: tempUnit === 'c' ? 'f' : 'c' })
                  }
                  aria-label={pt.customizeTempUnit}
                  className="px-2 py-1 rounded-md border border-[var(--hub-border)] text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  {unitSymbol}
                </button>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen((p) => !p)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <MapPin className="w-3 h-3" aria-hidden="true" />
                  <span className="max-w-[100px] truncate">{weatherLocation.name}</span>
                </button>
              </div>
            </div>

            {cityPickerOpen && (
              <div className="p-2.5 rounded-xl bg-[var(--hub-bg)] border border-[var(--hub-border)] space-y-2">
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={pt.weather.searchCityPlaceholder}
                  aria-label={pt.weather.searchCityPlaceholder}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
                {cityResults.length > 0 && (
                  <div className="space-y-1">
                    {cityResults.map((c) => (
                      <button
                        key={`${c.name}-${c.latitude}`}
                        type="button"
                        onClick={() => {
                          updatePortalPrefs({ weatherLocation: c });
                          setCityPickerOpen(false);
                          setCityQuery('');
                        }}
                        className="w-full text-left px-2 py-1 rounded-md hover:bg-[var(--hub-surface)] text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                      >
                        {c.name}
                        {c.country ? ` · ${c.country}` : ''}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_CITIES.map((city) => (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => {
                        updatePortalPrefs({ weatherLocation: city });
                        setCityPickerOpen(false);
                      }}
                      className="px-2 py-1 rounded-md border border-[var(--hub-border)] bg-[var(--hub-surface)] text-[11px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
                    >
                      {city.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {weatherLoading && !weather && (
              <div className="flex items-center gap-2 py-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#2563EB]" aria-hidden="true" />
                <span>{ct.weather.loadingCity}</span>
              </div>
            )}

            {weatherError && !weather && !weatherLoading && (
              <div className="flex items-center justify-between gap-2 py-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span>{ct.weather.failedCity}</span>
                <button
                  type="button"
                  onClick={() => setWeatherRetryTick((t) => t + 1)}
                  className="inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>{ct.weather.retry}</span>
                </button>
              </div>
            )}

            {weather && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <WeatherGlyph
                      code={weather.weatherCode}
                      className="w-8 h-8 text-[#2563EB] dark:text-[#60A5FA] shrink-0"
                    />
                    <div>
                      <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums leading-none">
                        {weather.temperature}
                        {unitSymbol}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                        {describeWmoCode(weather.weatherCode, locale)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-[#64748B] dark:text-[#94A3B8] space-y-0.5 tabular-nums">
                    <div>
                      {pt.weather.feelsLike} {weather.apparentTemperature}
                      {unitSymbol}
                    </div>
                    <div>
                      {pt.weather.wind} {weather.windSpeedKmh} km/h
                    </div>
                  </div>
                </div>

                {weather.daily && weather.daily.length > 0 && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      aria-expanded={forecastOpen}
                      onClick={() => setForecastOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      <span>{forecastOpen ? pt.ultimate.forecastHide : pt.ultimate.forecastShow}</span>
                      {forecastOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>

                    {forecastOpen && (
                      <ul className="pt-1 space-y-1.5 border-t border-[var(--hub-border)]">
                        {weather.daily.slice(0, 4).map((day) => {
                          const span = forecastBounds.max - forecastBounds.min;
                          const leftPct = Math.round(((day.tempMin - forecastBounds.min) / span) * 100);
                          const widthPct = Math.max(
                            14,
                            Math.round(((day.tempMax - day.tempMin) / span) * 100)
                          );
                          const dayDate = new Date(`${day.date}T12:00:00`);
                          const weekday = new Intl.DateTimeFormat(localeTag, {
                            weekday: 'short',
                          }).format(dayDate);

                          return (
                            <li
                              key={day.date}
                              className="grid grid-cols-[44px_20px_30px_1fr_30px] items-center gap-2 text-xs tabular-nums"
                            >
                              <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                {weekday}
                              </span>
                              <WeatherGlyph
                                code={day.weatherCode}
                                className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]"
                              />
                              <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] text-right">
                                {day.tempMin}°
                              </span>
                              <div className="h-1.5 rounded-full bg-[var(--hub-surface-subtle)] relative overflow-hidden">
                                <span
                                  className="absolute top-0 bottom-0 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]"
                                  style={{ left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9] text-right">
                                {day.tempMax}°
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {!isInstalled && (isInstallable || isIOS) && (
              <div className="pt-1">
                {isInstallable ? (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{pt.daily.installAppBtn}</span>
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setIosGuideOpen((p) => !p)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
                    >
                      <Share className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{pt.daily.installIosBtn}</span>
                    </button>
                    {iosGuideOpen && (
                      <div className="p-2.5 rounded-lg bg-[var(--hub-bg)] text-[11px] text-[#475569] dark:text-[#94A3B8] space-y-0.5">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {pt.daily.installIosTitle}
                        </div>
                        <div>{pt.daily.installIosStep1}</div>
                        <div>{pt.daily.installIosStep2}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );

      case 'tasks':
        return (
          <div key="tasks" data-portal-module="tasks" className="divide-y divide-[var(--hub-border)]">
            {/* Synced Pomodoro Mini Focus Timer */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Timer className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {pt.daily.focusTitle}
                  </h2>
                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
                    · {prod.pomodoro.cycleLabel} {currentCycleIndex}/{cyclesTarget}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateFocusSession({ soundEnabled: !soundEnabled })}
                    aria-label={soundEnabled ? prod.pomodoro.soundOn : prod.pomodoro.soundOff}
                    title={soundEnabled ? prod.pomodoro.soundOn : prod.pomodoro.soundOff}
                    className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/focus')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    <span>{pt.daily.focusOpenBtn}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--hub-bg)] border border-[var(--hub-border)]">
                {(['focus', 'short_break', 'long_break'] as PomodoroPhase[]).map((phase) => {
                  const selected = activePhase === phase;
                  return (
                    <button
                      key={phase}
                      type="button"
                      onClick={() => setPomodoroPhase(phase)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer truncate ${
                        selected
                          ? 'bg-[var(--hub-surface)] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs'
                          : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {prod.pomodoro.phases[phase]}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums leading-none">
                    {formatTimer(focus.remainingSeconds)}
                  </div>
                  {(activeFocusTask?.title || focus.customGoal) && (
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate mt-1">
                      {activeFocusTask?.title ?? focus.customGoal}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateFocusSession({ isRunning: !focus.isRunning })}
                    className={`inline-flex items-center gap-1 px-3 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      focus.isRunning
                        ? 'bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A]'
                        : 'bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white'
                    }`}
                  >
                    {focus.isRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{pt.ultimate.miniFocusPause}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{pt.ultimate.miniFocusStart}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPomodoroPhase(activePhase)}
                    aria-label={pt.ultimate.miniFocusReset}
                    title={pt.ultimate.miniFocusReset}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--hub-border)] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-1 rounded-full bg-[var(--hub-surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB] dark:bg-[#60A5FA] transition-[width] duration-300"
                    style={{ width: `${focusProgressPct}%` }}
                  />
                </div>
                {activePhase === 'focus' && (
                  <div className="flex items-center gap-1.5">
                    {[...new Set([profile.focus || 25,15,25,45])].sort((a,b)=>a-b).map((mins) => {
                      const selected = focus.durationMinutes === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() =>
                            updateFocusSession({
                              phase: 'focus',
                              durationMinutes: mins,
                              remainingSeconds: mins * 60,
                              isRunning: false,
                            })
                          }
                          className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                              : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                          }`}
                        >
                          {mins}m
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Today Tasks & Quick Capture */}
            <div className="p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Cue name="tasks" />{pt.daily.dueTodayTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/today')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <span>{pt.ultimate.openMyDesk}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddTask();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  placeholder={pt.daily.quickCapturePlaceholder}
                  aria-label={pt.daily.quickCapturePlaceholder}
                  className="flex-1 min-w-0 px-3 h-9 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <button
                  type="submit"
                  className="px-2.5 h-9 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-medium shrink-0 cursor-pointer"
                >
                  {pt.daily.addTaskBtn}
                </button>
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="px-2.5 h-9 rounded-lg border border-[var(--hub-border)] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] shrink-0 cursor-pointer"
                >
                  {pt.daily.addNoteBtn}
                </button>
              </form>

              {openTasks.length === 0 ? (
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {pt.daily.noTasksToday}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {openTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-2 py-1 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{task.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startFocusForTask(task.id)}
                        aria-label={`${dict.organize.focusThisTask}: ${task.title}`}
                        className="p-1 text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer shrink-0"
                      >
                        <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );

      case 'calendar':
        return (
          <div key="calendar" data-portal-module="calendar" className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {prod.habits.portalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/today')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                <span>{prod.habits.manageLink}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            {nextTimeBlock && (
              <button
                type="button"
                onClick={() => navigate('/today')}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] hover:border-[#2563EB] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0 text-xs">
                  <Calendar className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="font-medium text-[#475569] dark:text-[#94A3B8] shrink-0">
                    {prod.timeBlocks.nextBlockLabel}
                  </span>
                  <span className="font-mono text-[11px] text-[#0F172A] dark:text-[#F1F5F9] tabular-nums shrink-0">
                    {formatMinutesToHHMM(nextTimeBlock.startMinutes)}–{formatMinutesToHHMM(nextTimeBlock.endMinutes)}
                  </span>
                  <span className="truncate font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {nextTimeBlock.title}
                  </span>
                </div>
              </button>
            )}

            {activeHabits.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {prod.habits.emptyPortal}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {activeHabits.map((habit) => {
                  const streak = computeHabitStreaks(habit, todayIso);
                  return (
                    <li key={habit.id} className="flex items-center justify-between gap-2 py-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleHabitForDate(habit.id, todayIso)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                      >
                        {streak.completedToday ? (
                          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#94A3B8] group-hover:text-[#2563EB] shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`truncate ${
                            streak.completedToday
                              ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                              : 'text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA]'
                          }`}
                        >
                          {habit.title}
                        </span>
                      </button>
                      <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
                        {streak.currentStreak}d
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );

      case 'workspaces':
        return (
          <div key="workspaces" data-portal-module="workspaces" className="p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="portal-scratchpad"
                className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <Cue name="document" />{pt.ultimate.scratchpadTitle}
              </label>
              <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                {pt.ultimate.scratchpadSaved}
              </span>
            </div>
            <textarea
              id="portal-scratchpad"
              rows={3}
              value={scratchpadDraft}
              onChange={(e) => handleScratchpadChange(e.target.value)}
              onBlur={flushScratchpadNow}
              placeholder={pt.ultimate.scratchpadPlaceholder}
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#64748B] dark:placeholder-[#94A3B8] resize-y min-h-[76px]"
            />
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!scratchpadDraft.trim()}
                  onClick={() => void handleCopyScratchpad()}
                  className="inline-flex items-center gap-1 font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#2563EB] dark:hover:text-[#60A5FA] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  {copiedScratchpad ? (
                    <Check className="w-3 h-3 text-[#16A34A]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{pt.utilities.textCopy}</span>
                </button>
                <button
                  type="button"
                  disabled={!scratchpadDraft.trim()}
                  onClick={handleSaveScratchpadAsDoc}
                  className="inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <FilePlus2 className="w-3 h-3" aria-hidden="true" />
                  <span>{pt.ultimate.scratchpadPromoteDoc}</span>
                </button>
              </div>
              <button
                type="button"
                disabled={!scratchpadDraft}
                onClick={handleClearScratchpad}
                className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>{pt.ultimate.scratchpadClear}</span>
              </button>
            </div>
          </div>
        );

      case 'utilities':
        return (
          <div key="utilities" data-portal-module="utilities" className="p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              {pt.ultimate.quickToolsLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {quickUtilityTriggers.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => openUtilitiesDrawer(tool.id)}
                  className="flex items-center justify-start gap-2 px-3 py-2 min-h-[38px] rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] hover:border-[#2563EB] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  <span className="text-[#2563EB] dark:text-[#60A5FA] shrink-0">{tool.icon}</span>
                  <span className="truncate">{tool.label}</span>
                </button>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div style={{maxWidth:layout?.width}} data-position={layout?.position} className="studio-home w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-3 md:pt-5 pb-10 space-y-4 md:space-y-6">
      {/* 1a. Mobile Compact Masthead Row (recovers ~65px above the fold below sticky mobile Omnibox) */}
      <div className="md:hidden flex items-center justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums truncate">
            {editorialDateLabel}
          </div>
          <h1 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {identity}{profile.title || greeting}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setCustomizeDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] transition-colors shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{pt.customizeTitle}</span>
        </button>
      </div>

      {/* 1b. Desktop Editorial Masthead & Hero Unified Omnibox */}
      <section
        aria-label={dict.nav.command}
        className={`hidden md:block relative rounded-2xl border overflow-visible transition-colors ${
          isDusk
            ? 'border-[#1E293B] bg-[#0B1220]'
            : isPaper
            ? 'border-[#E5DFD3] dark:border-[#332E28] bg-gradient-to-b from-white via-[#FBF8F1] to-[#F5EFE4]/80 dark:from-[#1E1B18] dark:via-[#191613] dark:to-[#1E1B18]'
            : 'border-[#E2E6ED] dark:border-[#262F3D] bg-gradient-to-b from-white via-[#F7F9FC] to-white/90 dark:from-[#161B22] dark:via-[#111722] dark:to-[#161B22]'
        }`}
      >
        {mastheadBgImage && (
          <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none" aria-hidden="true">
            <img
              src={mastheadBgImage}
              alt=""
              className="w-full h-full object-cover object-center"
            />
            <div
              className={
                isDusk
                  ? 'absolute inset-0 bg-gradient-to-b from-[#09101E]/76 via-[#0F172A]/64 to-[#09101E]/84'
                  : 'absolute inset-0 bg-gradient-to-b from-white/62 via-white/46 to-white/68 dark:from-[#0D1117]/74 dark:via-[#0D1117]/58 dark:to-[#0D1117]/78'
              }
            />
          </div>
        )}

        <div className="relative z-10 px-6 py-5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div
                className={`text-[11px] font-mono tabular-nums ${
                  isDusk
                    ? 'text-slate-300'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                <span>{editorialDateLabel}</span>
              </div>
              <h1
                className={`font-display text-xl font-bold text-balance ${
                  isDusk
                    ? 'text-white'
                    : 'text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {identity}{profile.title || greeting}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCustomizeDrawerOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  isDusk
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-[#E2E6ED]/90 dark:border-[#262F3D] bg-white/85 dark:bg-[#0D1117]/75 text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pt.customizeTitle}</span>
              </button>
            </div>
          </div>

          <div className="pt-0.5">
            <UnifiedOmnibox variant="hero" />
          </div>
        </div>
      </section>

      {(profile.goal || profile.message || profile.title) && <div className="studio-note">
        {profile.title && <strong>{greeting}</strong>}
        {profile.message && <span>{profile.message}</span>}
        {profile.goal && <span><Cue name="tasks" />{profile.goal}</span>}
      </div>}
      {/* 2. Uncapped Unified Launchpad (Favorites | Mixed Collections | All 14 THIEPN Apps) */}
      {launchpadEnabled && <UnifiedLaunchpad />}

      {/* 3. Smart Continue & Read Later Strip (decoupled from Scratchpad via showContinueStrip) */}
      {portalPrefs.showContinueStrip !== false && continueItems.length > 0 && (
        <section
          aria-label={pt.ultimate.continueStripTitle}
          className="flex items-center justify-between gap-3 overflow-x-auto no-scrollbar py-2 border-y border-[var(--hub-border)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] shrink-0">
              <Cue name="resume" />{pt.ultimate.continueStripTitle}
            </span>
            <div className="flex items-center gap-4 min-w-0">
              {continueItems.map((item) =>
                item.url ? (
                  <a
                    key={item.id}
                    href={item.url}
                    onClick={() => {
                      const app = item.appId && getAppById(item.appId);
                      if (app) launchApp(app, item.url?.slice(app.url.length));
                    }}
                    target={openTarget}
                    rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] whitespace-nowrap shrink-0"
                  >
                    {item.isReadLater && (
                      <Bookmark className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                    )}
                    <span className="max-w-[180px] truncate">{item.title}</span>
                    <ArrowUpRight className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.documentId) {
                        setActiveDocumentId(item.documentId);
                        navigate('/documents');
                      } else if (item.route) navigate(item.route);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Cue name={item.documentId ? "document" : "workspace"} /><span className="max-w-[180px] truncate">{item.title}</span>
                    <ArrowRight className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
                  </button>
                )
              )}
            </div>
          </div>

          {(portalPrefs.readLater?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => navigate('/boards')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="w-3 h-3" aria-hidden="true" />
              <span>
                {ct.launchpad.readLaterBoard} ({portalPrefs.readLater?.length})
              </span>
            </button>
          )}
        </section>
      )}

      {/* 4. Customizable Below-the-Fold Workspace (Mobile Launch-First: Today before News; Desktop adapts cleanly) */}
      {layout?.order ? (
        <div className="studio-widgets" style={{'--cols':layout.cols||2} as React.CSSProperties}>
          {layout.order.map(id => enabledModules[id]!==false && !layout.hidden?.includes(id) && (
            <details key={id} open={!layout.closed?.includes(id)} data-wide={layout.wide?.includes(id)}>
              <summary><Cue name={id} />{ct.customize.moduleLabels[id] ?? pt.modules[id]}</summary>
              {id==='feeds'?<PortalFeedsModule />:renderCompanionModule(id)}
            </details>
          ))}
        </div>
      ) : feedsEnabled && orderedCompanionIds.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Today Companion Rail: ALWAYS order-1 on Mobile (Launch-First), respects moduleOrder on Desktop */}
          <aside
            aria-label={pt.ultimate.todayGlanceTitle}
            className={`order-1 ${
              feedsBeforeCompanionOnDesktop ? 'lg:order-2 lg:col-span-4' : 'lg:order-1 lg:col-span-5'
            } rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] divide-y divide-[var(--hub-border)]`}
          >
            {orderedCompanionIds.map((id) => renderCompanionModule(id))}
          </aside>

          {/* Compact Collapsible News Digest: ALWAYS order-2 on Mobile, respects moduleOrder on Desktop */}
          <div
            data-portal-module="feeds"
            className={`order-2 ${
              feedsBeforeCompanionOnDesktop ? 'lg:order-1 lg:col-span-8' : 'lg:order-2 lg:col-span-7'
            }`}
          >
            <PortalFeedsModule />
          </div>
        </div>
      ) : orderedCompanionIds.length > 0 ? (
        /* Focus Mode / News-Hidden Layout: Full-width responsive 2-column grid for remaining active modules */
        <div
          aria-label={pt.ultimate.todayGlanceTitle}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start"
        >
          {orderedCompanionIds.map((id) => (
            <div
              key={id}
              className="rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] overflow-hidden"
            >
              {renderCompanionModule(id)}
            </div>
          ))}
        </div>
      ) : feedsEnabled ? (
        <div data-portal-module="feeds">
          <PortalFeedsModule />
        </div>
      ) : null}
    </div>
  );
}
