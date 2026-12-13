import type {
  DocumentTemplate,
  FocusLogEntry,
  FocusSessionState,
  HabitItem,
  HubState,
  Locale,
  PlannerTask,
  PomodoroPhase,
  TaskPriority,
  TaskStatus,
  TimeBlock,
  TimeBlockCategory,
} from '../types/hub';
import { createId, startFocusTimer } from './store';

// --- Date Utilities (UTC-safe YYYY-MM-DD math) ---

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateNoon(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const d = parseIsoDateNoon(iso);
  d.setDate(d.getDate() + deltaDays);
  return toIsoDate(d);
}

export function isWeekdayIso(iso: string): boolean {
  const day = parseIsoDateNoon(iso).getDay();
  return day !== 0 && day !== 6;
}

export function getLastNDaysIso(todayIso: string, count = 7): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    days.push(shiftIsoDate(todayIso, -i));
  }
  return days;
}

/**
 * Returns the Monday (YYYY-MM-DD) of the ISO week containing `isoDate`.
 */
export function getWeekStartIso(isoDate: string): string {
  const d = parseIsoDateNoon(isoDate);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return toIsoDate(d);
}

export function getWeekDaysIso(weekStartIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => shiftIsoDate(weekStartIso, i));
}

// --- Habit Streaks & Mutations ---

export function toggleHabitDate(habit: HabitItem, dateIso: string): HabitItem {
  const has = habit.completedDates.includes(dateIso);
  const nextDates = has
    ? habit.completedDates.filter((d) => d !== dateIso)
    : Array.from(new Set([...habit.completedDates, dateIso])).sort();
  return {
    ...habit,
    completedDates: nextDates,
  };
}

export function computeHabitStreaks(
  habit: Pick<HabitItem, 'cadence' | 'completedDates'>,
  todayIso: string
): { currentStreak: number; bestStreak: number; completedToday: boolean } {
  const doneSet = new Set(habit.completedDates);
  const completedToday = doneSet.has(todayIso);

  // Current streak: count backwards from today (or yesterday if today not yet done)
  let currentStreak = 0;
  let cursor = completedToday ? todayIso : shiftIsoDate(todayIso, -1);

  // Skip weekends when cadence is 'weekdays'
  for (let guard = 0; guard < 400; guard++) {
    if (habit.cadence === 'weekdays' && !isWeekdayIso(cursor)) {
      cursor = shiftIsoDate(cursor, -1);
      continue;
    }
    if (doneSet.has(cursor)) {
      currentStreak += 1;
      cursor = shiftIsoDate(cursor, -1);
    } else {
      break;
    }
  }

  // Best streak across sorted historical dates
  const sorted = Array.from(doneSet).sort();
  let bestStreak = 0;
  let running = 0;
  let prevExpected: string | null = null;

  for (const d of sorted) {
    if (habit.cadence === 'weekdays' && !isWeekdayIso(d)) {
      continue;
    }
    if (!prevExpected) {
      running = 1;
    } else {
      // Advance prevExpected by 1 valid day
      let expectedNext = shiftIsoDate(prevExpected, 1);
      while (habit.cadence === 'weekdays' && !isWeekdayIso(expectedNext)) {
        expectedNext = shiftIsoDate(expectedNext, 1);
      }
      if (d === expectedNext) {
        running += 1;
      } else {
        running = 1;
      }
    }
    prevExpected = d;
    if (running > bestStreak) bestStreak = running;
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    completedToday,
  };
}

// --- Time-Blocking Helpers ---

export function formatMinutesToHHMM(minutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseHHMMToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 24 || m < 0 || m > 59) return null;
  const total = h * 60 + m;
  return total <= 1440 ? total : null;
}

export function getTimeBlocksForDate(blocks: TimeBlock[], dateIso: string): TimeBlock[] {
  return blocks
    .filter((b) => b.date === dateIso)
    .sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes);
}

export function getNextUpcomingTimeBlock(
  blocks: TimeBlock[],
  dateIso: string,
  nowMinutes: number
): TimeBlock | null {
  const todayBlocks = getTimeBlocksForDate(blocks, dateIso).filter((b) => !b.completed);
  return (
    todayBlocks.find((b) => b.endMinutes > nowMinutes) ??
    todayBlocks[0] ??
    null
  );
}

// --- Pomodoro Cycle State Machine ---

export function getDurationForPomodoroPhase(
  session: FocusSessionState,
  phase: PomodoroPhase
): number {
  if (phase === 'short_break') return session.shortBreakMinutes ?? 5;
  if (phase === 'long_break') return session.longBreakMinutes ?? 15;
  return session.durationMinutes || 25;
}

export function completePomodoroPhase(
  session: FocusSessionState,
  nowMs: number = Date.now(),
  todayIso: string = toIsoDate(new Date(nowMs))
): { nextSession: FocusSessionState; logEntry: FocusLogEntry | null } {
  const currentPhase: PomodoroPhase = session.phase ?? 'focus';
  const durationUsed = getDurationForPomodoroPhase(session, currentPhase);
  const cyclesTarget = session.cyclesBeforeLongBreak ?? 4;
  const prevCycles = session.completedFocusCycles ?? 0;

  let logEntry: FocusLogEntry | null = null;
  let nextPhase: PomodoroPhase = 'focus';
  let nextCycles = prevCycles;

  if (currentPhase === 'focus') {
    nextCycles = prevCycles + 1;
    logEntry = {
      id: createId('flog'),
      date: todayIso,
      completedAt: new Date(nowMs).toISOString(),
      durationMinutes: durationUsed,
      phase: 'focus',
      goal: session.customGoal.trim() || undefined,
      taskId: session.activeTaskId,
      workspaceId: session.activeWorkspaceId,
    };
    nextPhase = nextCycles % cyclesTarget === 0 ? 'long_break' : 'short_break';
  } else {
    nextPhase = 'focus';
  }

  const nextDuration = getDurationForPomodoroPhase(session, nextPhase);
  let nextSession: FocusSessionState = {
    ...session,
    phase: nextPhase,
    completedFocusCycles: nextCycles,
    remainingSeconds: nextDuration * 60,
    isRunning: false,
    endsAt: undefined,
  };

  if (session.autoAdvance) {
    nextSession = startFocusTimer(nextSession, nowMs);
  }

  return { nextSession, logEntry };
}

// --- Task Status Helpers ---

export function getTaskStatus(task: Pick<PlannerTask, 'completed' | 'status'>): TaskStatus {
  if (task.completed) return 'done';
  return task.status === 'in_progress' ? 'in_progress' : 'todo';
}

// --- Smart Natural-Language Omnibox Capture Parser (EN / DE / KO) ---

export type SmartCaptureIntent =
  | {
      kind: 'task';
      title: string;
      dueDate?: string;
      dueTime?: string;
      priority: TaskPriority;
      tags: string[];
    }
  | {
      kind: 'block';
      title: string;
      date: string;
      startMinutes: number;
      endMinutes: number;
      category: TimeBlockCategory;
    }
  | {
      kind: 'habit';
      title: string;
    }
  | {
      kind: 'focus';
      durationMinutes: number;
      goal: string;
    };

const WEEKDAY_MAP: Record<string, number> = {
  sun: 0, sunday: 0, sonntag: 0, 일요일: 0,
  mon: 1, monday: 1, montag: 1, 월요일: 1,
  tue: 2, tues: 2, tuesday: 2, dienstag: 2, 화요일: 2,
  wed: 3, wednesday: 3, mittwoch: 3, 수요일: 3,
  thu: 4, thurs: 4, thursday: 4, donnerstag: 4, 목요일: 4,
  fri: 5, friday: 5, freitag: 5, 금요일: 5,
  sat: 6, saturday: 6, samstag: 6, 토요일: 6,
};

function parse12Or24Time(token: string): string | null {
  const m24 = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(token);
  if (m24) {
    return `${String(Number(m24[1])).padStart(2, '0')}:${m24[2]}`;
  }
  const m12 = /^(\d{1,2})(?::([0-5]\d))?(am|pm)$/i.exec(token);
  if (m12) {
    let h = Number(m12[1]);
    const min = Number(m12[2] ?? '0');
    const meridiem = m12[3].toLowerCase();
    if (h < 1 || h > 12) return null;
    if (meridiem === 'pm' && h !== 12) h += 12;
    if (meridiem === 'am' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }
  return null;
}

export function parseSmartCaptureQuery(
  raw: string,
  nowDate: Date = new Date()
): SmartCaptureIntent | null {
  const trimmed = raw.trim();
  if (trimmed.length < 3) return null;
  const todayIso = toIsoDate(nowDate);

  // 1. Focus command: "focus 25m Write brief" or "pomo 45 Deep study"
  const focusMatch = /^(?:focus|pomo|pomodoro|집중)\s+(?:(\d{1,3})\s*(?:m|min|분)?\s*)?(.*)$/i.exec(trimmed);
  if (focusMatch) {
    const mins = focusMatch[1] ? Math.max(5, Math.min(180, Number(focusMatch[1]))) : 25;
    const goal = (focusMatch[2] || '').trim();
    if (focusMatch[1] || goal.length > 0) {
      return { kind: 'focus', durationMinutes: mins, goal };
    }
  }

  // 2. Habit command: "habit Read 20 pages" or "습관 물 마시기"
  const habitMatch = /^(?:habit|routine|습관)\s+(.+)$/i.exec(trimmed);
  if (habitMatch && habitMatch[1].trim().length > 0) {
    return { kind: 'habit', title: habitMatch[1].trim().slice(0, 120) };
  }

  // 3. Time Block command: "block 10:00-11:30 Deep coding" or "block 14:00 60m Team sync"
  const blockRangeMatch = /^(?:block|schedule|블록)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\s+(.+)$/i.exec(trimmed);
  if (blockRangeMatch) {
    const start = parseHHMMToMinutes(blockRangeMatch[1]);
    const end = parseHHMMToMinutes(blockRangeMatch[2]);
    const title = blockRangeMatch[3].trim();
    if (start !== null && end !== null && end > start && title) {
      return {
        kind: 'block',
        title: title.slice(0, 140),
        date: todayIso,
        startMinutes: start,
        endMinutes: end,
        category: 'focus',
      };
    }
  }
  const blockDurMatch = /^(?:block|schedule|블록)\s+(\d{1,2}:\d{2})\s+(\d{1,3})\s*(?:m|min|분)\s+(.+)$/i.exec(trimmed);
  if (blockDurMatch) {
    const start = parseHHMMToMinutes(blockDurMatch[1]);
    const dur = Math.max(15, Math.min(360, Number(blockDurMatch[2])));
    const title = blockDurMatch[3].trim();
    if (start !== null && start + dur <= 1440 && title) {
      return {
        kind: 'block',
        title: title.slice(0, 140),
        date: todayIso,
        startMinutes: start,
        endMinutes: start + dur,
        category: 'focus',
      };
    }
  }

  // 4. Smart Task Capture: explicit prefix ("task:", "todo:", "+ ") OR natural metadata tokens (#tag, !high, tomorrow, 14:30)
  let explicitTask = false;
  let body = trimmed;
  const prefixMatch = /^(?:(?:task|todo|할일)\s*:?\s+|\+\s+)(.+)$/i.exec(trimmed);
  if (prefixMatch) {
    explicitTask = true;
    body = prefixMatch[1].trim();
  }

  let dueDate: string | undefined;
  let dueTime: string | undefined;
  let priority: TaskPriority = 'medium';
  const tags: string[] = [];
  let hasNaturalMetadata = false;

  // Handle multi-word phrases first: "in N days", "next week"
  body = body.replace(/\bin\s+(\d{1,2})\s+days?\b/i, (_, nStr: string) => {
    const n = Number(nStr);
    if (n >= 0 && n <= 90) {
      dueDate = shiftIsoDate(todayIso, n);
      hasNaturalMetadata = true;
    }
    return '';
  });
  body = body.replace(/\bnext\s+week\b/i, () => {
    dueDate = shiftIsoDate(todayIso, 7);
    hasNaturalMetadata = true;
    return '';
  });

  const tokens = body.split(/\s+/).filter(Boolean);
  const kept: string[] = [];

  for (const tok of tokens) {
    const lower = tok.toLowerCase();

    // #tags
    if (/^#[\p{L}\p{N}_-]{1,24}$/u.test(tok)) {
      tags.push(tok.slice(1).toLowerCase());
      hasNaturalMetadata = true;
      continue;
    }

    // Priority tokens (!high, !p1, !med, !p2, !low, !p3)
    if (lower === '!high' || lower === '!p1' || lower === '!urgent') {
      priority = 'high';
      hasNaturalMetadata = true;
      continue;
    }
    if (lower === '!med' || lower === '!medium' || lower === '!p2') {
      priority = 'medium';
      hasNaturalMetadata = true;
      continue;
    }
    if (lower === '!low' || lower === '!normal' || lower === '!p3') {
      priority = 'normal';
      hasNaturalMetadata = true;
      continue;
    }

    // Explicit ISO date YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(tok)) {
      dueDate = tok;
      hasNaturalMetadata = true;
      continue;
    }

    // Today / Tomorrow (EN/DE/KO)
    if (lower === 'today' || lower === 'heute' || tok === '오늘') {
      dueDate = todayIso;
      hasNaturalMetadata = true;
      continue;
    }
    if (lower === 'tomorrow' || lower === 'tmr' || lower === 'morgen' || tok === '내일') {
      dueDate = shiftIsoDate(todayIso, 1);
      hasNaturalMetadata = true;
      continue;
    }

    // Weekday names (next occurrence)
    if (lower in WEEKDAY_MAP) {
      const targetDay = WEEKDAY_MAP[lower];
      const currentDay = nowDate.getDay();
      let delta = (targetDay - currentDay + 7) % 7;
      if (delta === 0) delta = 7;
      dueDate = shiftIsoDate(todayIso, delta);
      hasNaturalMetadata = true;
      continue;
    }

    // Time token (14:30, 3pm, 9:30am)
    const parsedTime = parse12Or24Time(tok);
    if (parsedTime) {
      dueTime = parsedTime;
      if (!dueDate) dueDate = todayIso;
      hasNaturalMetadata = true;
      continue;
    }

    kept.push(tok);
  }

  const cleanTitle = kept.join(' ').trim();
  if (!cleanTitle) return null;
  if (!explicitTask && !hasNaturalMetadata) return null;

  return {
    kind: 'task',
    title: cleanTitle.slice(0, 160),
    dueDate,
    dueTime,
    priority,
    tags: Array.from(new Set(tags)),
  };
}

// --- Weekly Productivity Review Aggregator ---

export interface WeeklyReviewSummary {
  weekStartIso: string;
  weekEndIso: string;
  days: Array<{
    date: string;
    focusMinutes: number;
    tasksCompleted: number;
    timeBlockedMinutes: number;
  }>;
  totalFocusMinutes: number;
  totalFocusSessions: number;
  totalTasksCompleted: number;
  totalTimeBlockedMinutes: number;
  overallHabitRate: number; // 0..100
  habitBreakdown: Array<{
    habit: HabitItem;
    completedCount: number;
    expectedCount: number;
    rate: number;
    currentStreak: number;
  }>;
  workspaceBreakdown: Array<{
    workspaceId: string | null;
    name: string;
    completedTasks: number;
    focusMinutes: number;
  }>;
}

export function computeWeeklyReview(
  state: Pick<HubState, 'plannerTasks' | 'habits' | 'timeBlocks' | 'focusLogs' | 'workspaces'>,
  weekStartIso: string,
  todayIso: string,
  generalLabel = 'General'
): WeeklyReviewSummary {
  const weekDays = getWeekDaysIso(weekStartIso);
  const weekSet = new Set(weekDays);
  const logs = (state.focusLogs ?? []).filter((l) => l.phase === 'focus' && weekSet.has(l.date));
  const blocks = (state.timeBlocks ?? []).filter((b) => weekSet.has(b.date));
  const completedTasks = state.plannerTasks.filter((t) => {
    if (!t.completed) return false;
    const completedDay = t.completedAt?.slice(0, 10) ?? t.dueDate;
    return Boolean(completedDay && weekSet.has(completedDay));
  });

  const days = weekDays.map((date) => {
    const focusMinutes = logs
      .filter((l) => l.date === date)
      .reduce((sum, l) => sum + l.durationMinutes, 0);
    const tasksCompleted = completedTasks.filter(
      (t) => (t.completedAt?.slice(0, 10) ?? t.dueDate) === date
    ).length;
    const timeBlockedMinutes = blocks
      .filter((b) => b.date === date)
      .reduce((sum, b) => sum + Math.max(0, b.endMinutes - b.startMinutes), 0);
    return { date, focusMinutes, tasksCompleted, timeBlockedMinutes };
  });

  const totalFocusMinutes = days.reduce((s, d) => s + d.focusMinutes, 0);
  const totalTimeBlockedMinutes = days.reduce((s, d) => s + d.timeBlockedMinutes, 0);

  // Habit consistency across active habits
  const activeHabits = (state.habits ?? []).filter((h) => !h.archived);
  let totalExpected = 0;
  let totalDone = 0;

  const habitBreakdown = activeHabits.map((habit) => {
    const doneSet = new Set(habit.completedDates);
    const applicableDays = weekDays.filter((d) =>
      habit.cadence === 'weekdays' ? isWeekdayIso(d) : true
    );
    const completedCount = applicableDays.filter((d) => doneSet.has(d)).length;
    const expectedCount = applicableDays.length;
    totalExpected += expectedCount;
    totalDone += completedCount;
    const streaks = computeHabitStreaks(habit, todayIso);
    return {
      habit,
      completedCount,
      expectedCount,
      rate: expectedCount > 0 ? Math.round((completedCount / expectedCount) * 100) : 0,
      currentStreak: streaks.currentStreak,
    };
  });

  const overallHabitRate = totalExpected > 0 ? Math.round((totalDone / totalExpected) * 100) : 0;

  // Breakdown by workspace
  const wsMap = new Map<string | null, { completedTasks: number; focusMinutes: number }>();
  for (const t of completedTasks) {
    const key = t.workspaceId ?? null;
    const entry = wsMap.get(key) ?? { completedTasks: 0, focusMinutes: 0 };
    entry.completedTasks += 1;
    wsMap.set(key, entry);
  }
  for (const l of logs) {
    const key = l.workspaceId ?? null;
    const entry = wsMap.get(key) ?? { completedTasks: 0, focusMinutes: 0 };
    entry.focusMinutes += l.durationMinutes;
    wsMap.set(key, entry);
  }

  const workspaceBreakdown = Array.from(wsMap.entries())
    .map(([workspaceId, counts]) => {
      const ws = workspaceId ? state.workspaces.find((w) => w.id === workspaceId) : undefined;
      return {
        workspaceId,
        name: ws?.name ?? generalLabel,
        completedTasks: counts.completedTasks,
        focusMinutes: counts.focusMinutes,
      };
    })
    .sort((a, b) => b.completedTasks - a.completedTasks || b.focusMinutes - a.focusMinutes);

  return {
    weekStartIso,
    weekEndIso: weekDays[6],
    days,
    totalFocusMinutes,
    totalFocusSessions: logs.length,
    totalTasksCompleted: completedTasks.length,
    totalTimeBlockedMinutes,
    overallHabitRate,
    habitBreakdown,
    workspaceBreakdown,
  };
}

// --- Built-in Localized Document Templates ---

export function getBuiltInDocumentTemplates(locale: Locale): DocumentTemplate[] {
  if (locale === 'de') {
    return [
      {
        id: 'tpl-meeting',
        name: 'Besprechungsnotizen',
        description: 'Agenda, Beschlüsse und konkrete nächste Schritte',
        tags: ['meeting'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# Besprechungsnotizen\n\n## Agenda\n- Wichtigste Punkte klären\n- Offene Fragen abstimmen\n\n## Entscheidungen\n- \n\n## Nächste Schritte\n- [ ] Zusammenfassung teilen\n- [ ] Folge-Termin festlegen\n`,
      },
      {
        id: 'tpl-weekly',
        name: 'Wochenplan',
        description: 'Top-3-Ziele, Schwerpunkte und Rückblick',
        tags: ['planung'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# Wochenplan\n\n## Top-3-Prioritäten\n- [ ] Priorität 1\n- [ ] Priorität 2\n- [ ] Priorität 3\n\n## Fokusblöcke\n- Vormittags: Tiefe Projektarbeit\n- Nachmittags: Kommunikation & Reviews\n\n## Notizen\n> Was macht diese Woche wirklich erfolgreich?\n`,
      },
      {
        id: 'tpl-brief',
        name: 'Projekt-Briefing',
        description: 'Ziel, Umfang, Meilensteine und Risiken',
        tags: ['projekt'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# Projekt-Briefing\n\n## Zielsetzung\nKurzbeschreibung des gewünschten Ergebnisses.\n\n## Meilensteine\n- [ ] Recherche & Entwurf\n- [ ] Umsetzung\n- [ ] Prüfung & Abschluss\n\n## Risiken & Abhängigkeiten\n- \n`,
      },
      {
        id: 'tpl-journal',
        name: 'Tagesjournal',
        description: 'Morgenfokus, Notizen und Abendreflexion',
        tags: ['journal'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# Tagesjournal\n\n## Fokus für heute\n- [ ] Wichtigste Aufgabe zuerst\n\n## Gedanken & Beobachtungen\n- \n\n## Tagesabschluss\n- Was lief heute besonders gut?\n`,
      },
      {
        id: 'tpl-study',
        name: 'Lernzusammenfassung',
        description: 'Kernkonzepte, Beispiele und offene Fragen',
        tags: ['studium'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# Lernzusammenfassung\n\n## Kernkonzepte\n- **Begriff 1**: Kurze Erklärung\n- **Begriff 2**: Kurze Erklärung\n\n## Wiederholungs-Check\n- [ ] In eigenen Worten erklärt\n- [ ] Übungsaufgaben gelöst\n`,
      },
    ];
  }

  if (locale === 'ko') {
    return [
      {
        id: 'tpl-meeting',
        name: '회의록',
        description: '안건, 결정 사항, 실행 항목 체크리스트',
        tags: ['회의'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# 회의록\n\n## 주요 안건\n- 진행 현황 공유\n- 주요 이슈 논의\n\n## 결정 사항\n- \n\n## 실행 항목\n- [ ] 회의 요약 공유\n- [ ] 다음 일정 확정\n`,
      },
      {
        id: 'tpl-weekly',
        name: '주간 계획',
        description: '이번 주 핵심 목표 3가지와 집중 전략',
        tags: ['주간계획'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# 주간 계획\n\n## 핵심 목표 3가지\n- [ ] 목표 1\n- [ ] 목표 2\n- [ ] 목표 3\n\n## 집중 루틴\n- 오전: 핵심 작업 90분 타임블록\n- 오후: 리뷰 및 커뮤니케이션\n\n## 메모\n> 이번 주 가장 중요한 결과물은 무엇인가요?\n`,
      },
      {
        id: 'tpl-brief',
        name: '프로젝트 기획서',
        description: '목표, 범위, 마일스톤, 리스크 정리',
        tags: ['프로젝트'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# 프로젝트 기획서\n\n## 목표\n달성하려는 핵심 가치를 간결하게 작성합니다.\n\n## 마일스톤\n- [ ] 조사 및 설계\n- [ ] 핵심 구현\n- [ ] 검증 및 배포\n\n## 리스크 및 고려사항\n- \n`,
      },
      {
        id: 'tpl-journal',
        name: '데일리 저널',
        description: '오늘의 핵심 집중과 하루 회고',
        tags: ['저널'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# 데일리 저널\n\n## 오늘의 최우선 과제\n- [ ] 가장 중요한 한 가지 완료하기\n\n## 메모 & 아이디어\n- \n\n## 하루 회고\n- 오늘 가장 잘한 일은 무엇인가요?\n`,
      },
      {
        id: 'tpl-study',
        name: '학습 요약 노트',
        description: '핵심 개념, 코드/예시, 복습 체크리스트',
        tags: ['학습'],
        builtIn: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        content: `# 학습 요약 노트\n\n## 핵심 개념\n- **개념 1**: 핵심 요약\n- **개념 2**: 핵심 요약\n\n## 복습 체크리스트\n- [ ] 내 말로 설명해 보기\n- [ ] 예제 직접 풀어보기\n`,
      },
    ];
  }

  return [
    {
      id: 'tpl-meeting',
      name: 'Meeting Notes',
      description: 'Agenda, key decisions, and actionable follow-ups',
      tags: ['meeting'],
      builtIn: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      content: `# Meeting Notes\n\n## Agenda\n- Review milestones and blockers\n- Align on priorities for this week\n\n## Decisions\n- \n\n## Action Items\n- [ ] Share written recap\n- [ ] Schedule follow-up review\n`,
    },
    {
      id: 'tpl-weekly',
      name: 'Weekly Plan',
      description: 'Top 3 outcomes, focus rhythm, and reflection',
      tags: ['planning'],
      builtIn: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      content: `# Weekly Plan\n\n## Top 3 Outcomes\n- [ ] Outcome 1\n- [ ] Outcome 2\n- [ ] Outcome 3\n\n## Deep Work Rhythm\n- Morning: 90m uninterrupted focus block\n- Afternoon: Reviews, email, and errands\n\n## Reflection Prompt\n> What single milestone would make this week a clear win?\n`,
    },
    {
      id: 'tpl-brief',
      name: 'Project Brief',
      description: 'Problem statement, milestones, and open risks',
      tags: ['project'],
      builtIn: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      content: `# Project Brief\n\n## Objective\nDefine the core goal and measurable success criteria.\n\n## Milestones\n- [ ] Discovery & specification\n- [ ] Core implementation\n- [ ] QA & launch\n\n## Open Questions & Risks\n- \n`,
    },
    {
      id: 'tpl-journal',
      name: 'Daily Journal',
      description: 'Morning intention, notes, and evening wrap-up',
      tags: ['journal'],
      builtIn: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      content: `# Daily Journal\n\n## Main Intention\n- [ ] Complete the single most important task first\n\n## Notes & Observations\n- \n\n## Evening Check-In\n- What went well today?\n`,
    },
    {
      id: 'tpl-study',
      name: 'Study Summary',
      description: 'Key concepts, definitions, and self-test checklist',
      tags: ['study'],
      builtIn: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      content: `# Study Summary\n\n## Key Concepts\n- **Concept 1**: Clear summary in your own words\n- **Concept 2**: Clear summary in your own words\n\n## Mastery Checklist\n- [ ] Summarize without looking at notes\n- [ ] Solve practice problems\n`,
    },
  ];
}
