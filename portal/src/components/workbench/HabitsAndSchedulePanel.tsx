import {
  Archive,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Flame,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useHub } from '../../context/HubContext';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import type { HabitCadence, TimeBlockCategory } from '../../types/hub';
import { getTodayIsoDate } from '../../utils/intelligence';
import {
  computeHabitStreaks,
  formatMinutesToHHMM,
  getLastNDaysIso,
  getTimeBlocksForDate,
  parseHHMMToMinutes,
  shiftIsoDate,
} from '../../utils/productivity';

const SCHEDULE_HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00..22:00

const CATEGORY_ACCENT: Record<TimeBlockCategory, string> = {
  focus: 'border-l-[#2563EB] bg-[#EFF6FF]/60 dark:bg-[#1E293B]/70',
  meeting: 'border-l-[#D97706] bg-[#FFFBEB]/70 dark:bg-[#292014]/60',
  study: 'border-l-[#7C3AED] bg-[#F5F3FF]/70 dark:bg-[#221A33]/60',
  personal: 'border-l-[#16A34A] bg-[#F0FDF4]/70 dark:bg-[#14291E]/60',
};

export function HabitsAndSchedulePanel() {
  const {
    state,
    locale,
    addHabit,
    toggleHabitForDate,
    archiveHabit,
    addTimeBlock,
    toggleTimeBlockComplete,
    deleteTimeBlock,
    showToast,
  } = useHub();

  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const todayIso = getTodayIsoDate();
  const localeTag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';

  // --- Habits state ---
  const [habitTitle, setHabitTitle] = useState('');
  const [habitCadence, setHabitCadence] = useState<HabitCadence>('daily');

  const activeHabits = useMemo(
    () => (state.habits ?? []).filter((h) => !h.archived),
    [state.habits]
  );

  const last7Days = useMemo(() => getLastNDaysIso(todayIso, 7), [todayIso]);

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    addHabit(habitTitle.trim(), habitCadence, state.activeWorkspaceId ?? undefined);
    setHabitTitle('');
  };

  // --- Time-Blocking state ---
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [blockTitle, setBlockTitle] = useState('');
  const [blockStart, setBlockStart] = useState('09:00');
  const [blockDuration, setBlockDuration] = useState(60);
  const [blockCategory, setBlockCategory] = useState<TimeBlockCategory>('focus');
  const [linkedTaskId, setLinkedTaskId] = useState<string | undefined>(undefined);

  const dayBlocks = useMemo(
    () => getTimeBlocksForDate(state.timeBlocks ?? [], selectedDate),
    [state.timeBlocks, selectedDate]
  );

  const scheduledTaskIds = useMemo(
    () => new Set(dayBlocks.map((b) => b.taskId).filter(Boolean)),
    [dayBlocks]
  );

  const unscheduledTasks = useMemo(
    () =>
      state.plannerTasks
        .filter((t) => !t.completed && !scheduledTaskIds.has(t.id))
        .slice(0, 5),
    [state.plannerTasks, scheduledTaskIds]
  );

  const now = new Date();
  const currentHour = now.getHours();
  const isViewingToday = selectedDate === todayIso;

  const formattedSelectedDate = useMemo(() => {
    const d = new Date(`${selectedDate}T12:00:00`);
    return new Intl.DateTimeFormat(localeTag, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(d);
  }, [selectedDate, localeTag]);

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const startMins = parseHHMMToMinutes(blockStart);
    if (!blockTitle.trim() || startMins === null) return;
    const endMins = Math.min(1440, startMins + blockDuration);
    if (endMins <= startMins) return;
    const id = addTimeBlock({
      date: selectedDate,
      startMinutes: startMins,
      endMinutes: endMins,
      title: blockTitle.trim(),
      category: blockCategory,
      taskId: linkedTaskId,
      workspaceId: state.activeWorkspaceId ?? undefined,
    });
    if (id) {
      showToast(`${prod.timeBlocks.addedToast}: "${blockTitle.trim()}"`);
      setBlockTitle('');
      setLinkedTaskId(undefined);
    }
  };

  const handleQuickScheduleTask = (taskId: string, title: string, workspaceId?: string) => {
    const startMins = parseHHMMToMinutes(blockStart) ?? 9 * 60;
    const endMins = Math.min(1440, startMins + 60);
    const id = addTimeBlock({
      date: selectedDate,
      startMinutes: startMins,
      endMinutes: endMins,
      title,
      category: 'focus',
      taskId,
      workspaceId,
    });
    if (id) {
      showToast(`${prod.timeBlocks.addedToast}: "${title}"`);
      // Advance next suggested start time by 60m up to 21:00
      const nextStart = Math.min(21 * 60, endMins);
      setBlockStart(formatMinutesToHHMM(nextStart));
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left 5 cols: Daily Habits & Routine Streaks */}
      <section
        aria-labelledby="habits-panel-heading"
        className="xl:col-span-5 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <h2
                id="habits-panel-heading"
                className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {prod.habits.title}
              </h2>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {prod.habits.subtitle}
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] shrink-0">
            {prod.habits.sevenDayLabel}
          </span>
        </div>

        <form onSubmit={handleAddHabit} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder={prod.habits.addPlaceholder}
              aria-label={prod.habits.addPlaceholder}
              className="flex-1 min-w-0 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{prod.habits.addBtn}</span>
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {(['daily', 'weekdays'] as HabitCadence[]).map((cad) => {
              const active = habitCadence === cad;
              return (
                <button
                  key={cad}
                  type="button"
                  onClick={() => setHabitCadence(cad)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                      : 'border-[#E2E6ED] dark:border-[#262F3D] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {cad === 'daily' ? prod.habits.cadenceDaily : prod.habits.cadenceWeekdays}
                </button>
              );
            })}
          </div>
        </form>

        {activeHabits.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#334155] p-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {prod.habits.emptyState}
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E6ED] dark:divide-[#262F3D]">
            {activeHabits.map((habit) => {
              const streak = computeHabitStreaks(habit, todayIso);
              const doneSet = new Set(habit.completedDates);
              return (
                <li key={habit.id} className="py-3 first:pt-1 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleHabitForDate(habit.id, todayIso)}
                      className="flex items-start gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      {streak.completedToday ? (
                        <CheckCircle2
                          className="w-4 h-4 mt-0.5 text-[#16A34A] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="w-4 h-4 mt-0.5 text-[#94A3B8] group-hover:text-[#2563EB] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            streak.completedToday
                              ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                              : 'text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA]'
                          }`}
                        >
                          {habit.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                          {habit.cadence === 'weekdays'
                            ? prod.habits.cadenceWeekdays
                            : prod.habits.cadenceDaily}{' '}
                          · {streak.currentStreak}d {prod.habits.streakLabel} · {streak.bestStreak}d{' '}
                          {prod.habits.bestLabel}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveHabit(habit.id)}
                      aria-label={`${prod.habits.archiveLabel}: ${habit.title}`}
                      title={prod.habits.archiveLabel}
                      className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer shrink-0"
                    >
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* 7-Day Interactive History Matrix */}
                  <div className="grid grid-cols-7 gap-1 pl-6">
                    {last7Days.map((iso) => {
                      const checked = doneSet.has(iso);
                      const isToday = iso === todayIso;
                      const weekdayShort = new Intl.DateTimeFormat(localeTag, {
                        weekday: 'narrow',
                      }).format(new Date(`${iso}T12:00:00`));
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => toggleHabitForDate(habit.id, iso)}
                          aria-pressed={checked}
                          aria-label={`${habit.title} — ${iso}`}
                          title={iso}
                          className={`h-7 rounded-md text-[11px] font-mono flex items-center justify-center border transition-colors cursor-pointer ${
                            checked
                              ? 'bg-[#2563EB] dark:bg-[#3B82F6] border-[#2563EB] text-white font-semibold'
                              : isToday
                              ? 'border-[#2563EB]/60 bg-[#EFF6FF]/60 dark:bg-[#1E293B]/60 text-[#2563EB] dark:text-[#60A5FA]'
                              : 'border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-[#64748B] dark:text-[#94A3B8] hover:border-[#2563EB]'
                          }`}
                        >
                          {weekdayShort}
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Right 7 cols: Visual Daily Time-Blocking Schedule (06:00 - 22:00) */}
      <section
        aria-labelledby="schedule-panel-heading"
        className="xl:col-span-7 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <h2
                id="schedule-panel-heading"
                className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {prod.timeBlocks.title}
              </h2>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {prod.timeBlocks.subtitle}
            </p>
          </div>

          {/* Date Switcher */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] p-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
              aria-label={prod.timeBlocks.prevDay}
              className="p-1.5 rounded-md text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayIso)}
              className="px-2 py-1 text-xs font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] tabular-nums cursor-pointer"
            >
              {isViewingToday ? `${prod.timeBlocks.todayBtn} · ` : ''}
              {formattedSelectedDate}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
              aria-label={prod.timeBlocks.nextDay}
              className="p-1.5 rounded-md text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Add Time Block Form */}
        <form onSubmit={handleAddBlock} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={blockTitle}
              onChange={(e) => setBlockTitle(e.target.value)}
              placeholder={prod.timeBlocks.titlePlaceholder}
              aria-label={prod.timeBlocks.titlePlaceholder}
              className="flex-1 min-w-0 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{prod.timeBlocks.addBlockBtn}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="time"
              value={blockStart}
              onChange={(e) => setBlockStart(e.target.value)}
              aria-label={prod.timeBlocks.startLabel}
              className="min-w-[126px] px-2.5 h-8 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <select
              value={blockDuration}
              onChange={(e) => setBlockDuration(Number(e.target.value))}
              aria-label={prod.timeBlocks.durationLabel}
              className="px-2.5 h-8 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {[30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m}m
                </option>
              ))}
            </select>
            <select
              value={blockCategory}
              onChange={(e) => setBlockCategory(e.target.value as TimeBlockCategory)}
              aria-label={prod.timeBlocks.categoryLabel}
              className="flex-1 min-w-[120px] px-2.5 h-8 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {(['focus', 'meeting', 'study', 'personal'] as TimeBlockCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {prod.timeBlocks.categories[cat]}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Quick-schedule open tasks */}
        {unscheduledTasks.length > 0 && (
          <div className="pt-1 space-y-1.5">
            <div className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {prod.timeBlocks.unscheduledTasks} ({blockStart})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {unscheduledTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleQuickScheduleTask(task.id, task.title, task.workspaceId)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] hover:border-[#2563EB] text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer max-w-[240px]"
                >
                  <Plus className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="truncate">{task.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Hourly Schedule Grid (06:00 - 22:00) */}
        <div className="rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] divide-y divide-[#E2E6ED] dark:divide-[#262F3D] max-h-[460px] overflow-y-auto">
          {SCHEDULE_HOURS.map((hour) => {
            const hourStart = hour * 60;
            const hourEnd = (hour + 1) * 60;
            const hourLabel = formatMinutesToHHMM(hourStart);
            const startingBlocks = dayBlocks.filter(
              (b) => b.startMinutes >= hourStart && b.startMinutes < hourEnd
            );
            const isNowHour = isViewingToday && currentHour === hour;

            return (
              <div
                key={hour}
                className={`relative flex items-stretch gap-3 px-3 py-2 min-h-[42px] transition-colors ${
                  isNowHour ? 'bg-[#EFF6FF]/40 dark:bg-[#1E293B]/40' : ''
                }`}
              >
                {isNowHour && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 top-0 h-[2px] bg-[#2563EB] dark:bg-[#60A5FA]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setBlockStart(hourLabel)}
                  className="w-12 shrink-0 text-left font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] hover:text-[#2563EB] dark:hover:text-[#60A5FA] tabular-nums pt-0.5 cursor-pointer"
                  title={`${prod.timeBlocks.startLabel}: ${hourLabel}`}
                >
                  {hourLabel}
                </button>
                <div className="flex-1 min-w-0 space-y-1.5">
                  {startingBlocks.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setBlockStart(hourLabel)}
                      aria-label={`${prod.timeBlocks.startLabel} ${hourLabel}`}
                      className="w-full h-full min-h-[24px] text-left text-[11px] text-transparent hover:text-[#94A3B8] transition-colors cursor-pointer"
                    >
                      + {hourLabel}
                    </button>
                  ) : (
                    startingBlocks.map((block) => (
                      <div
                        key={block.id}
                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] border-l-[3px] ${
                          CATEGORY_ACCENT[block.category]
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleTimeBlockComplete(block.id)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          {block.completed ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#16A34A] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                          )}
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-medium truncate ${
                                block.completed
                                  ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                                  : 'text-[#0F172A] dark:text-[#F1F5F9]'
                              }`}
                            >
                              {block.title}
                            </div>
                            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                              {formatMinutesToHHMM(block.startMinutes)}–
                              {formatMinutesToHHMM(block.endMinutes)} ·{' '}
                              {prod.timeBlocks.categories[block.category]}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTimeBlock(block.id)}
                          aria-label={`${prod.timeBlocks.removeBlock}: ${block.title}`}
                          className="p-1 rounded text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {dayBlocks.length === 0 && (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{prod.timeBlocks.emptyDay}</p>
        )}
      </section>
    </div>
  );
}
