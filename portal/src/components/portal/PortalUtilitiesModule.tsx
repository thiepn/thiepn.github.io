import {
  ArrowLeftRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Clock,
  Copy,
  Globe,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Type,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHub } from '../../context/HubContext';
import { getAppById } from '../../data/registry';
import { PORTAL_TRANSLATIONS } from '../../i18n/portalTranslations';
import { getTodayIsoDate } from '../../utils/intelligence';
import {
  fetchExchangeRates,
  getCachedRates,
  type ExchangeRatesData,
} from '../../utils/liveFeeds';
import { buildExternalSearchUrl } from '../../utils/portalSearch';
import {
  addDaysToDate,
  calculateDateDifference,
  convertUnit,
  evaluateMathExpression,
  formatWorldClockTime,
  getTextStats,
  transformText,
  UNIT_GROUPS,
  type TextTransformMode,
  type UnitGroup,
} from '../../utils/utilities';

export type UtilityTab = 'calc' | 'units' | 'currency' | 'clock' | 'text' | 'date';

const CURRENCIES = ['EUR', 'USD', 'KRW', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD'] as const;

interface PortalUtilitiesModuleProps {
  initialTab?: UtilityTab;
  embedded?: boolean;
}

export function PortalUtilitiesModule({ initialTab = 'calc', embedded = false }: PortalUtilitiesModuleProps) {
  const { locale, isOnline, portalPrefs, showToast, launchApp, launchExternalUrl } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];

  const [tab, setTab] = useState<UtilityTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // --- Calculator ---
  const [calcExpr, setCalcExpr] = useState('');
  const calcResult = useMemo(() => {
    if (!calcExpr.trim()) return null;
    return evaluateMathExpression(calcExpr);
  }, [calcExpr]);

  // --- Units ---
  const [unitGroup, setUnitGroup] = useState<UnitGroup>('length');
  const [unitValue, setUnitValue] = useState('1');
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('mi');

  const unitConverted = useMemo(() => {
    const num = Number(unitValue);
    if (!Number.isFinite(num)) return null;
    return convertUnit(num, unitFrom, unitTo, unitGroup);
  }, [unitValue, unitFrom, unitTo, unitGroup]);

  const handleSelectUnitGroup = (g: UnitGroup) => {
    setUnitGroup(g);
    const defs = UNIT_GROUPS[g];
    setUnitFrom(defs[0].id);
    setUnitTo(defs[1]?.id ?? defs[0].id);
  };

  // --- Currency ---
  const [fxAmount, setFxAmount] = useState('100');
  const [fxBase, setFxBase] = useState<string>('EUR');
  const [fxTarget, setFxTarget] = useState<string>('KRW');
  const [fxData, setFxData] = useState<ExchangeRatesData | null>(() => getCachedRates('EUR'));
  const [fxLoading, setFxLoading] = useState(false);

  useEffect(() => {
    if (tab !== 'currency') return;
    const cached = getCachedRates(fxBase);
    if (cached) setFxData(cached);
    if (!isOnline) return;
    let active = true;
    setFxLoading(true);
    fetchExchangeRates(fxBase)
      .then((res) => {
        if (active) setFxData(res);
      })
      .catch(() => {
        // Keep cached data if present
      })
      .finally(() => {
        if (active) setFxLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, fxBase, isOnline]);

  const fxConverted = useMemo(() => {
    if (!fxData) return null;
    const amt = Number(fxAmount);
    const rate = fxData.rates[fxTarget];
    if (!Number.isFinite(amt) || typeof rate !== 'number') return null;
    return { value: amt * rate, rate };
  }, [fxAmount, fxData, fxTarget]);

  // --- Clocks, Timer & Stopwatch ---
  const [now, setNow] = useState(() => new Date());
  const [timerMins, setTimerMins] = useState(5);
  const [timerRemainingMs, setTimerRemainingMs] = useState(5 * 60 * 1000);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerEndsAtRef = useRef<number | null>(null);

  const [swElapsedMs, setSwElapsedMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const swStartedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (tab !== 'clock' && !timerRunning && !swRunning) return;
    const handle = window.setInterval(() => {
      const t = Date.now();
      setNow(new Date(t));
      if (timerRunning && timerEndsAtRef.current !== null) {
        const rem = Math.max(0, timerEndsAtRef.current - t);
        setTimerRemainingMs(rem);
        if (rem <= 0) {
          setTimerRunning(false);
          timerEndsAtRef.current = null;
          showToast(pt.utilities.clockTimer);
        }
      }
      if (swRunning && swStartedAtRef.current !== null) {
        setSwElapsedMs(t - swStartedAtRef.current);
      }
    }, 200);
    return () => window.clearInterval(handle);
  }, [tab, timerRunning, swRunning, showToast, pt.utilities.clockTimer]);

  const toggleTimer = () => {
    if (timerRunning) {
      if (timerEndsAtRef.current !== null) {
        setTimerRemainingMs(Math.max(0, timerEndsAtRef.current - Date.now()));
      }
      timerEndsAtRef.current = null;
      setTimerRunning(false);
    } else {
      const rem = timerRemainingMs > 0 ? timerRemainingMs : timerMins * 60 * 1000;
      timerEndsAtRef.current = Date.now() + rem;
      setTimerRunning(true);
    }
  };

  const resetTimer = (mins = timerMins) => {
    setTimerRunning(false);
    timerEndsAtRef.current = null;
    setTimerMins(mins);
    setTimerRemainingMs(mins * 60 * 1000);
  };

  const toggleStopwatch = () => {
    if (swRunning) {
      if (swStartedAtRef.current !== null) {
        setSwElapsedMs(Date.now() - swStartedAtRef.current);
      }
      swStartedAtRef.current = null;
      setSwRunning(false);
    } else {
      swStartedAtRef.current = Date.now() - swElapsedMs;
      setSwRunning(true);
    }
  };

  const resetStopwatch = () => {
    setSwRunning(false);
    swStartedAtRef.current = null;
    setSwElapsedMs(0);
  };

  // --- Text Tools ---
  const [textInput, setTextInput] = useState('');
  const textStats = useMemo(() => getTextStats(textInput), [textInput]);

  // --- Date Calculator ---
  const today = useMemo(() => getTodayIsoDate(), []);
  const [dateStart, setDateStart] = useState(today);
  const [dateEnd, setDateEnd] = useState(() => addDaysToDate(today, 30) ?? today);
  const [dateOffset, setDateOffset] = useState('14');

  const dateDiff = useMemo(() => calculateDateDifference(dateStart, dateEnd), [dateStart, dateEnd]);
  const addedDate = useMemo(
    () => addDaysToDate(dateStart, Number(dateOffset) || 0),
    [dateStart, dateOffset]
  );

  const tinyToolsApp = getAppById('tiny-tools');
  const openTarget = portalPrefs.openLinksInNewTab ? '_blank' : '_self';

  const copyValue = (text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(pt.searchCopied);
  };

  const formatMs = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatSw = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
  };

  const tabs: Array<{ id: UtilityTab; label: string; icon: React.ReactNode }> = [
    { id: 'calc', label: pt.utilities.tabCalc, icon: <Calculator className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'units', label: pt.utilities.tabUnits, icon: <Ruler className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'currency', label: pt.utilities.tabCurrency, icon: <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'clock', label: pt.utilities.tabClock, icon: <Clock className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'text', label: pt.utilities.tabText, icon: <Type className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'date', label: pt.utilities.tabDate, icon: <Calendar className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  return (
    <section
      aria-labelledby={embedded ? undefined : 'portal-utilities-heading'}
      className={
        embedded
          ? 'space-y-4'
          : 'rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-4 sm:p-5 space-y-4'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!embedded ? (
          <h2
            id="portal-utilities-heading"
            className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {pt.utilities.title}
          </h2>
        ) : (
          <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
            {pt.utilities.currencySourceNote}
          </span>
        )}
        {tinyToolsApp && (
          <a
            href={tinyToolsApp.url}
            target={openTarget}
            rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
            onClick={() => launchApp(tinyToolsApp)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
          >
            <span>{pt.utilities.openTinyTools}</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </a>
        )}
      </div>

      {/* Utility Tabs */}
      <div
        role="tablist"
        aria-label={pt.utilities.title}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'bg-[#F5F7FA] dark:bg-[#181E2B] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Calculator */}
      {tab === 'calc' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
              placeholder={pt.utilities.calcPlaceholder}
              aria-label={pt.utilities.tabCalc}
              className="flex-1 px-3 py-2.5 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-sm font-mono text-[#111827] dark:text-[#F1F5F9]"
            />
            <button
              type="button"
              onClick={() => setCalcExpr('')}
              className="px-3 py-2 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              {pt.utilities.calcClear}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 rounded-lg bg-[#F5F7FA] dark:bg-[#181E2B]">
            <div className="min-w-0">
              {calcResult?.ok ? (
                <div className="font-mono text-xl font-semibold text-[#111827] dark:text-[#F1F5F9] tabular-nums">
                  = {calcResult.formatted}
                </div>
              ) : (
                <div className="text-xs text-[#526071] dark:text-[#94A3B8]">
                  {calcExpr.trim() ? pt.utilities.calcInvalid : '= 0'}
                </div>
              )}
            </div>
            {calcResult?.ok && (
              <button
                type="button"
                onClick={() => copyValue(String(calcResult.value))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pt.utilities.calcCopy}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
            {['7', '8', '9', '/', '(', '4', '5', '6', '*', ')', '1', '2', '3', '-', '^', '0', '.', '%', '+', 'pi'].map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCalcExpr((prev) => `${prev}${key}`)}
                  className="py-2 min-h-[36px] rounded-md border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] hover:border-[#1D4ED8]/50 text-xs font-mono font-medium text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                >
                  {key}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* 2. Unit Converter */}
      {tab === 'units' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['length', pt.utilities.unitLength],
                ['weight', pt.utilities.unitWeight],
                ['temperature', pt.utilities.unitTemp],
                ['data', pt.utilities.unitData],
                ['speed', pt.utilities.unitSpeed],
              ] as Array<[UnitGroup, string]>
            ).map(([gid, label]) => (
              <button
                key={gid}
                type="button"
                onClick={() => handleSelectUnitGroup(gid)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  unitGroup === gid
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]'
                    : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-center">
            <div className="flex gap-2">
              <input
                type="number"
                value={unitValue}
                onChange={(e) => setUnitValue(e.target.value)}
                aria-label="Input value"
                className="flex-1 min-w-0 px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-sm font-mono text-[#111827] dark:text-[#F1F5F9]"
              />
              <select
                value={unitFrom}
                onChange={(e) => setUnitFrom(e.target.value)}
                aria-label="From unit"
                className="px-2.5 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              >
                {UNIT_GROUPS[unitGroup].map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                const prevFrom = unitFrom;
                setUnitFrom(unitTo);
                setUnitTo(prevFrom);
              }}
              aria-label={pt.utilities.unitSwap}
              className="mx-auto w-9 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] flex items-center justify-center text-[#526071] hover:text-[#1D4ED8] cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex gap-2">
              <div className="flex-1 min-w-0 px-3 py-2 min-h-[40px] rounded-lg bg-[#F5F7FA] dark:bg-[#181E2B] flex items-center justify-between font-mono text-sm font-semibold text-[#111827] dark:text-[#F1F5F9] tabular-nums">
                <span className="truncate">{unitConverted !== null ? unitConverted : '—'}</span>
                {unitConverted !== null && (
                  <button
                    type="button"
                    onClick={() => copyValue(String(unitConverted))}
                    aria-label={pt.utilities.calcCopy}
                    className="text-[#526071] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <select
                value={unitTo}
                onChange={(e) => setUnitTo(e.target.value)}
                aria-label="To unit"
                className="px-2.5 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              >
                {UNIT_GROUPS[unitGroup].map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 3. Currency Converter (Frankfurter ECB live rates) */}
      {tab === 'currency' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-center">
            <div className="flex gap-2">
              <input
                type="number"
                value={fxAmount}
                onChange={(e) => setFxAmount(e.target.value)}
                aria-label={pt.utilities.currencyBase}
                className="flex-1 min-w-0 px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-sm font-mono text-[#111827] dark:text-[#F1F5F9]"
              />
              <select
                value={fxBase}
                onChange={(e) => setFxBase(e.target.value)}
                aria-label={pt.utilities.currencyBase}
                className="px-2.5 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                const prev = fxBase;
                setFxBase(fxTarget);
                setFxTarget(prev);
              }}
              aria-label={pt.utilities.unitSwap}
              className="mx-auto w-9 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] flex items-center justify-center text-[#526071] hover:text-[#1D4ED8] cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex gap-2">
              <div className="flex-1 min-w-0 px-3 py-2 min-h-[40px] rounded-lg bg-[#F5F7FA] dark:bg-[#181E2B] flex items-center font-mono text-sm font-semibold text-[#111827] dark:text-[#F1F5F9] tabular-nums">
                {fxConverted
                  ? fxConverted.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                  : fxLoading
                  ? '...'
                  : '—'}
              </div>
              <select
                value={fxTarget}
                onChange={(e) => setFxTarget(e.target.value)}
                aria-label={pt.utilities.currencyTarget}
                className="px-2.5 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
            {fxData && fxConverted ? (
              <>
                <span className="font-mono tabular-nums">
                  1 {fxBase} = {fxConverted.rate.toFixed(4)} {fxTarget}
                </span>
                <span>
                  {pt.utilities.currencySourceNote} · {fxData.date}
                </span>
              </>
            ) : (
              <span>{pt.utilities.currencyUnavailable}</span>
            )}
          </div>
        </div>
      )}

      {/* 4. World Clocks, Timer & Stopwatch */}
      {tab === 'clock' && (
        <div className="space-y-3.5">
          {/* World Clocks */}
          <div className="grid grid-cols-3 gap-2">
            {(portalPrefs.worldClocks ?? []).slice(0, 6).map((clk) => {
              const formatted = formatWorldClockTime(clk.timeZone, now, locale);
              return (
                <div
                  key={clk.id}
                  className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#181E2B] space-y-0.5"
                >
                  <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] truncate flex items-center gap-1">
                    <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{clk.label}</span>
                  </div>
                  <div className="font-mono text-base font-semibold text-[#111827] dark:text-[#F1F5F9] tabular-nums">
                    {formatted.time}
                  </div>
                  <div className="text-[10px] text-[#526071] dark:text-[#94A3B8]">
                    {formatted.day}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Timer + Stopwatch side-by-side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                  {pt.utilities.clockTimer}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 5, 15, 25].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => resetTimer(m)}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono cursor-pointer ${
                        timerMins === m
                          ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]'
                          : 'text-[#526071] dark:text-[#94A3B8]'
                      }`}
                    >
                      {m}{pt.utilities.clockMinutes}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xl font-semibold text-[#111827] dark:text-[#F1F5F9] tabular-nums">
                  {formatMs(timerRemainingMs)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleTimer}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-medium cursor-pointer"
                  >
                    {timerRunning ? (
                      <Pause className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{timerRunning ? pt.utilities.clockPause : pt.utilities.clockStart}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetTimer()}
                    aria-label={pt.utilities.clockReset}
                    className="p-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
              <div className="text-xs font-medium text-[#526071] dark:text-[#94A3B8]">
                {pt.utilities.clockStopwatch}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xl font-semibold text-[#111827] dark:text-[#F1F5F9] tabular-nums">
                  {formatSw(swElapsedMs)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleStopwatch}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-medium cursor-pointer"
                  >
                    {swRunning ? (
                      <Pause className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{swRunning ? pt.utilities.clockPause : pt.utilities.clockStart}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetStopwatch}
                    aria-label={pt.utilities.clockReset}
                    className="p-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Quick Text Tools + Dictionary & Translation Lookup */}
      {tab === 'text' && (
        <div className="space-y-2.5">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            rows={3}
            placeholder={pt.utilities.textPlaceholder}
            aria-label={pt.utilities.tabText}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9] resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] tabular-nums">
            <span>
              {textStats.words} {pt.utilities.textWords} · {textStats.chars}{' '}
              {pt.utilities.textChars} · {textStats.lines} {pt.utilities.textLines}
            </span>
            <div className="flex items-center gap-2">
              {textInput.trim() && (
                <>
                  <a
                    href={buildExternalSearchUrl(
                      textInput.trim().slice(0, 120),
                      portalPrefs.searchProvider,
                      'dictionary',
                      locale
                    )}
                    target={openTarget}
                    rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                    onClick={() =>
                      launchExternalUrl(
                        pt.utilities.textLookupDict,
                        buildExternalSearchUrl(
                          textInput.trim().slice(0, 120),
                          portalPrefs.searchProvider,
                          'dictionary',
                          locale
                        ),
                        'resource_open'
                      )
                    }
                    className="inline-flex items-center gap-0.5 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-sans font-medium"
                  >
                    <span>{pt.utilities.textLookupDict}</span>
                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <a
                    href={buildExternalSearchUrl(
                      textInput.trim().slice(0, 400),
                      portalPrefs.searchProvider,
                      'translate',
                      locale
                    )}
                    target={openTarget}
                    rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                    onClick={() =>
                      launchExternalUrl(
                        pt.utilities.textTranslate,
                        buildExternalSearchUrl(
                          textInput.trim().slice(0, 400),
                          portalPrefs.searchProvider,
                          'translate',
                          locale
                        ),
                        'resource_open'
                      )
                    }
                    className="inline-flex items-center gap-0.5 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-sans font-medium"
                  >
                    <span>{pt.utilities.textTranslate}</span>
                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => copyValue(textInput)}
                className="inline-flex items-center gap-1 text-[#111827] dark:text-[#F1F5F9] hover:text-[#1D4ED8] cursor-pointer font-sans font-medium"
              >
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>{pt.utilities.textCopy}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['upper', pt.utilities.textUpper],
                ['lower', pt.utilities.textLower],
                ['title', pt.utilities.textTitle],
                ['slug', pt.utilities.textSlug],
                ['trim', pt.utilities.textTrim],
                ['dedupe', pt.utilities.textDedupe],
              ] as Array<[TextTransformMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTextInput((prev) => transformText(prev, mode))}
                className="px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] hover:border-[#1D4ED8]/50 text-xs font-medium text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6. Date Calculator */}
      {tab === 'date' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-[#F5F7FA] dark:bg-[#181E2B] space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="block text-[11px] text-[#526071] dark:text-[#94A3B8]">
                  {pt.utilities.dateStart}
                </span>
                <input
                  type="date"
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-[#526071] dark:text-[#94A3B8]">
                  {pt.utilities.dateEnd}
                </span>
                <input
                  type="date"
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
                />
              </label>
            </div>
            <div className="text-xs text-[#111827] dark:text-[#F1F5F9] font-mono tabular-nums">
              {pt.utilities.dateDiffResult}:{' '}
              <strong>
                {dateDiff ? `${dateDiff.days} ${pt.utilities.dateDaysUnit}` : '—'}
              </strong>
              {dateDiff && dateDiff.weeks > 0 && (
                <span className="text-[#526071] dark:text-[#94A3B8]">
                  {' '}
                  ({dateDiff.weeks} {pt.utilities.dateWeeksUnit} {dateDiff.remainingDays}{' '}
                  {pt.utilities.dateDaysUnit})
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#F5F7FA] dark:bg-[#181E2B] space-y-2">
            <label className="space-y-1 block">
              <span className="block text-[11px] text-[#526071] dark:text-[#94A3B8]">
                {pt.utilities.dateAddLabel} ({dateStart})
              </span>
              <input
                type="number"
                value={dateOffset}
                onChange={(e) => setDateOffset(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              />
            </label>
            <div className="text-xs text-[#111827] dark:text-[#F1F5F9] font-mono tabular-nums">
              {pt.utilities.dateResultLabel}: <strong>{addedDate ?? '—'}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
