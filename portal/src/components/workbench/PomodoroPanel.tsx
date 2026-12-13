import { Bell, CheckCircle2, Clock, FastForward, Volume2, VolumeX } from 'lucide-react';
import { useMemo } from 'react';
import { useHub } from '../../context/HubContext';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import type { PomodoroPhase } from '../../types/hub';
import { playPomodoroChime } from '../../utils/chime';
import { getTodayIsoDate } from '../../utils/intelligence';

export function PomodoroPanel() {
  const {
    state,
    locale,
    updateFocusSession,
    setPomodoroPhase,
    completeCurrentPomodoroPhase,
  } = useHub();

  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const focus = state.focusSession;
  const activePhase: PomodoroPhase = focus.phase ?? 'focus';
  const cyclesTarget = focus.cyclesBeforeLongBreak ?? 4;
  const completedCycles = focus.completedFocusCycles ?? 0;
  const currentCycleIndex = (completedCycles % cyclesTarget) + 1;
  const soundEnabled = focus.soundEnabled !== false;
  const autoAdvance = Boolean(focus.autoAdvance);
  const shortBreakMins = focus.shortBreakMinutes ?? 5;
  const longBreakMins = focus.longBreakMinutes ?? 15;

  const todayIso = getTodayIsoDate();
  const focusLogs = state.focusLogs ?? [];

  const todayTotalMinutes = useMemo(
    () =>
      focusLogs
        .filter((l) => l.phase === 'focus' && l.date === todayIso)
        .reduce((sum, l) => sum + l.durationMinutes, 0),
    [focusLogs, todayIso]
  );

  const localeTag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 7 cols: Pomodoro Cycle Phases, Durations & Sound Settings */}
      <section className="lg:col-span-7 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Pomodoro · {prod.pomodoro.cycleLabel} {currentCycleIndex}/{cyclesTarget}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={completeCurrentPomodoroPhase}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] hover:border-[#2563EB] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
              <span>{prod.pomodoro.completeNow}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextPhase: PomodoroPhase =
                  activePhase === 'focus'
                    ? 'short_break'
                    : activePhase === 'short_break'
                    ? 'long_break'
                    : 'focus';
                setPomodoroPhase(nextPhase);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] hover:border-[#2563EB] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{prod.pomodoro.skipPhase}</span>
            </button>
          </div>
        </div>

        {/* Phase Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#F7F9FC] dark:bg-[#0D1117] border border-[#E2E6ED] dark:border-[#262F3D]">
          {(['focus', 'short_break', 'long_break'] as PomodoroPhase[]).map((phase) => {
            const active = activePhase === phase;
            return (
              <button
                key={phase}
                type="button"
                onClick={() => setPomodoroPhase(phase)}
                className={`px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#161B22] text-[#2563EB] dark:text-[#60A5FA] shadow-2xs'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {prod.pomodoro.phases[phase]}
              </button>
            );
          })}
        </div>

        {/* Configurable Durations */}
        <div className="grid grid-cols-3 gap-3">
          <label className="space-y-1 text-xs">
            <span className="block text-[#64748B] dark:text-[#94A3B8]">
              {prod.pomodoro.focusDuration}
            </span>
            <select
              value={focus.durationMinutes}
              onChange={(e) => {
                const mins = Number(e.target.value);
                updateFocusSession({
                  durationMinutes: mins,
                  ...(activePhase === 'focus'
                    ? { remainingSeconds: mins * 60, isRunning: false }
                    : {}),
                });
              }}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] font-mono text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {[15, 25, 30, 45, 50, 60].map((m) => (
                <option key={m} value={m}>
                  {m}m
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="block text-[#64748B] dark:text-[#94A3B8]">
              {prod.pomodoro.shortBreakDuration}
            </span>
            <select
              value={shortBreakMins}
              onChange={(e) => {
                const mins = Number(e.target.value);
                updateFocusSession({
                  shortBreakMinutes: mins,
                  ...(activePhase === 'short_break'
                    ? { remainingSeconds: mins * 60, isRunning: false }
                    : {}),
                });
              }}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] font-mono text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {[3, 5, 10, 15].map((m) => (
                <option key={m} value={m}>
                  {m}m
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="block text-[#64748B] dark:text-[#94A3B8]">
              {prod.pomodoro.longBreakDuration}
            </span>
            <select
              value={longBreakMins}
              onChange={(e) => {
                const mins = Number(e.target.value);
                updateFocusSession({
                  longBreakMinutes: mins,
                  ...(activePhase === 'long_break'
                    ? { remainingSeconds: mins * 60, isRunning: false }
                    : {}),
                });
              }}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] font-mono text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {[10, 15, 20, 30].map((m) => (
                <option key={m} value={m}>
                  {m}m
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Toggles: Sound chime & Auto-advance */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E6ED] dark:border-[#262F3D] text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#0F172A] dark:text-[#F1F5F9]">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => updateFocusSession({ soundEnabled: e.target.checked })}
                className="rounded border-[#CBD5E1] text-[#2563EB]"
              />
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
              )}
              <span>{prod.pomodoro.soundChime}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer text-[#0F172A] dark:text-[#F1F5F9]">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => updateFocusSession({ autoAdvance: e.target.checked })}
                className="rounded border-[#CBD5E1] text-[#2563EB]"
              />
              <span>{prod.pomodoro.autoAdvance}</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => playPomodoroChime()}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{prod.pomodoro.testChime}</span>
          </button>
        </div>
      </section>

      {/* Right 5 cols: Recent Focus Sessions Log */}
      <section className="lg:col-span-5 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {prod.pomodoro.logTitle}
          </h3>
          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
            {prod.pomodoro.todayFocused}: {todayTotalMinutes}
            {prod.review.minutesUnit}
          </span>
        </div>

        {focusLogs.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-2">
            {prod.pomodoro.logEmpty}
          </p>
        ) : (
          <ul className="divide-y divide-[#E2E6ED] dark:divide-[#262F3D] max-h-[260px] overflow-y-auto">
            {focusLogs.slice(0, 10).map((entry) => {
              const dt = new Date(entry.completedAt);
              const timeStr = Number.isNaN(dt.getTime())
                ? entry.date
                : new Intl.DateTimeFormat(localeTag, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  }).format(dt);
              return (
                <li
                  key={entry.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {entry.goal || prod.pomodoro.phases[entry.phase]}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {timeStr}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums shrink-0">
                    +{entry.durationMinutes}
                    {prod.review.minutesUnit}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
