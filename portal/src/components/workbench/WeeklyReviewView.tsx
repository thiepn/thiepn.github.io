import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useHub } from '../../context/HubContext';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import { getTodayIsoDate } from '../../utils/intelligence';
import {
  computeWeeklyReview,
  getWeekStartIso,
  shiftIsoDate,
} from '../../utils/productivity';

function formatDuration(minutes: number, hUnit: string, mUnit: string): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}${mUnit}`;
  if (m === 0) return `${h}${hUnit}`;
  return `${h}${hUnit} ${m}${mUnit}`;
}

export function WeeklyReviewView() {
  const { state, locale, navigate } = useHub();
  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const todayIso = getTodayIsoDate();
  const currentWeekStart = getWeekStartIso(todayIso);

  const [weekStart, setWeekStart] = useState(currentWeekStart);

  const summary = useMemo(
    () => computeWeeklyReview(state, weekStart, todayIso, prod.review.generalWorkspace),
    [state, weekStart, todayIso, prod.review.generalWorkspace]
  );

  const maxDayFocus = useMemo(
    () => Math.max(25, ...summary.days.map((d) => d.focusMinutes)),
    [summary.days]
  );

  const localeTag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';
  const isCurrentWeek = weekStart === currentWeekStart;

  return (
    <div className="space-y-6">
      {/* Header & Week Range Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {prod.review.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            {prod.review.subtitle}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-0.5">
          <button
            type="button"
            onClick={() => setWeekStart((w) => shiftIsoDate(w, -7))}
            aria-label={prod.review.prevWeek}
            className="p-1.5 rounded-md text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setWeekStart(currentWeekStart)}
            className="px-2.5 py-1 text-xs font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] tabular-nums cursor-pointer"
          >
            {isCurrentWeek ? `${prod.review.thisWeek} · ` : ''}
            {summary.weekStartIso} – {summary.weekEndIso}
          </button>
          <button
            type="button"
            onClick={() => setWeekStart((w) => shiftIsoDate(w, 7))}
            aria-label={prod.review.nextWeek}
            className="p-1.5 rounded-md text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Column Summary Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <Clock className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>{prod.review.metricFocusTime}</span>
          </div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {formatDuration(
              summary.totalFocusMinutes,
              prod.review.hoursUnit,
              prod.review.minutesUnit
            )}
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {summary.totalFocusSessions}{' '}
            {summary.totalFocusSessions === 1 && locale === 'en'
              ? 'session'
              : prod.review.sessionsCount}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
            <span>{prod.review.metricTasksDone}</span>
          </div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {summary.totalTasksCompleted}
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            7d
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <Flame className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
            <span>{prod.review.metricHabitRate}</span>
          </div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {summary.overallHabitRate}%
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {summary.habitBreakdown.length} · 7d
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>{prod.review.metricTimeBlocked}</span>
          </div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {formatDuration(
              summary.totalTimeBlockedMinutes,
              prod.review.hoursUnit,
              prod.review.minutesUnit
            )}
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            7d
          </div>
        </div>
      </div>

      {/* 7-Day Daily Focus Minutes Bar Chart */}
      <section className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {prod.review.dailyFocusTitle}
            </h2>
          </div>
          {summary.totalFocusMinutes === 0 && (
            <button
              type="button"
              onClick={() => navigate('/focus')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>{prod.review.openFocusCta}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-40 pt-4">
          {summary.days.map((day) => {
            const pct =
              day.focusMinutes > 0
                ? Math.max(10, Math.round((day.focusMinutes / maxDayFocus) * 100))
                : 0;
            const label = new Intl.DateTimeFormat(localeTag, { weekday: 'short' }).format(
              new Date(`${day.date}T12:00:00`)
            );
            const isToday = day.date === todayIso;
            return (
              <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  {day.focusMinutes > 0 ? `${day.focusMinutes}${prod.review.minutesUnit}` : '–'}
                </span>
                <div className="w-full max-w-[44px] flex-1 flex items-end rounded-t-md bg-[#F1F5F9] dark:bg-[#0D1117] overflow-hidden">
                  <div
                    className={`w-full rounded-t-md transition-[height] duration-300 ${
                      isToday
                        ? 'bg-[#2563EB] dark:bg-[#3B82F6]'
                        : 'bg-[#60A5FA] dark:bg-[#2563EB]/80'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    isToday
                      ? 'text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {summary.totalFocusMinutes === 0 && (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{prod.review.noFocusData}</p>
        )}
      </section>

      {/* Bottom 2-Column Breakdown: Habits & Completed Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <section className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {prod.review.habitBreakdownTitle}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/today')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>{prod.review.openTodayCta}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>

          {summary.habitBreakdown.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-2">
              {prod.review.noHabitData}
            </p>
          ) : (
            <ul className="space-y-3">
              {summary.habitBreakdown.map((item) => (
                <li key={item.habit.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {item.habit.title}
                    </span>
                    <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums shrink-0">
                      {item.completedCount}/{item.expectedCount} · {item.rate}% · {item.currentStreak}d
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F1F5F9] dark:bg-[#0D1117] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] dark:bg-[#60A5FA]"
                      style={{ width: `${item.rate}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {prod.review.tasksBreakdownTitle}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/planner')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>{prod.review.openPlannerCta}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>

          {summary.workspaceBreakdown.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-2">
              {prod.review.noTasksData}
            </p>
          ) : (
            <ul className="divide-y divide-[#E2E6ED] dark:divide-[#262F3D]">
              {summary.workspaceBreakdown.map((ws) => (
                <li
                  key={ws.workspaceId ?? 'general'}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {ws.name}
                  </span>
                  <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums shrink-0">
                    {ws.completedTasks} {prod.review.metricTasksDone}
                    {ws.focusMinutes > 0
                      ? ` · ${formatDuration(
                          ws.focusMinutes,
                          prod.review.hoursUnit,
                          prod.review.minutesUnit
                        )}`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
