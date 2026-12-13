import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import type { Dictionary } from '../../i18n/translations';
import type {
  HabitCadence,
  HabitItem,
  HubState,
  Locale,
  TaskPriority,
  TaskRecurrence,
  TaskStatus,
  TaskSubtask,
  TimeBlock,
  TimeBlockCategory,
} from '../../types/hub';
import { computeNextRecurrenceDate, getTodayIsoDate } from '../../utils/intelligence';
import { toggleHabitDate } from '../../utils/productivity';
import {
  createId,
  createPlannerTaskRecord,
  toggleTaskCompletionWithRecurrence,
} from '../../utils/store';

interface UseProductivityDomainParams {
  state: HubState;
  setState: Dispatch<SetStateAction<HubState>>;
  locale: Locale;
  dict: Dictionary;
  showToast: (message: string, onUndo?: () => void) => void;
}

export function useProductivityDomain({
  state,
  setState,
  locale,
  dict,
  showToast,
}: UseProductivityDomainParams) {
  const addTask = useCallback(
    (params: {
      title: string;
      priority?: TaskPriority;
      status?: TaskStatus;
      dueDate?: string;
      dueTime?: string;
      recurrence?: TaskRecurrence;
      reminder?: boolean;
      workspaceId?: string;
      appId?: string;
      notes?: string;
      tags?: string[];
      subtasks?: TaskSubtask[];
    }) => {
      if (!params.title.trim()) return;
      const task = createPlannerTaskRecord(params);
      setState((prev) => ({
        ...prev,
        plannerTasks: [task, ...prev.plannerTasks],
      }));
    },
    [setState]
  );

  const updateTask = useCallback(
    (
      taskId: string,
      patch: {
        title?: string;
        priority?: TaskPriority;
        status?: TaskStatus;
        dueDate?: string;
        dueTime?: string;
        recurrence?: TaskRecurrence;
        workspaceId?: string;
        appId?: string;
        reminder?: boolean;
        tags?: string[];
        subtasks?: TaskSubtask[];
      }
    ) => {
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                ...patch,
                recurrence:
                  patch.recurrence === 'none'
                    ? undefined
                    : patch.recurrence ?? t.recurrence,
              }
            : t
        ),
      }));
    },
    [setState]
  );

  const toggleTaskComplete = useCallback(
    (taskId: string) => {
      const target = state.plannerTasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextDue =
        !target.completed && target.recurrence && target.recurrence !== 'none'
          ? computeNextRecurrenceDate(target.dueDate, target.recurrence, getTodayIsoDate())
          : undefined;
      const { tasks, spawnedTask } = toggleTaskCompletionWithRecurrence(
        state.plannerTasks,
        taskId,
        nextDue
      );
      setState((prev) => ({
        ...prev,
        plannerTasks: tasks,
      }));
      if (spawnedTask) {
        showToast(`${dict.toasts.taskRecurringNext} (${spawnedTask.dueDate})`, () => {
          setState((curr) => ({
            ...curr,
            plannerTasks: curr.plannerTasks
              .filter((t) => t.id !== spawnedTask.id)
              .map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      completed: false,
                      status: 'todo' as TaskStatus,
                      completedAt: undefined,
                      recurrenceSpawnedTaskId: undefined,
                    }
                  : t
              ),
          }));
        });
      }
    },
    [dict.toasts.taskRecurringNext, setState, showToast, state.plannerTasks]
  );

  const moveTaskStatus = useCallback(
    (taskId: string, targetStatus: TaskStatus) => {
      setState((prev) => {
        const target = prev.plannerTasks.find((t) => t.id === taskId);
        if (!target) return prev;
        if (targetStatus === 'done') {
          if (target.completed) {
            return {
              ...prev,
              plannerTasks: prev.plannerTasks.map((t) =>
                t.id === taskId ? { ...t, status: 'done' as TaskStatus } : t
              ),
            };
          }
          const nextDue =
            target.recurrence && target.recurrence !== 'none'
              ? computeNextRecurrenceDate(target.dueDate, target.recurrence, getTodayIsoDate())
              : undefined;
          const { tasks } = toggleTaskCompletionWithRecurrence(prev.plannerTasks, taskId, nextDue);
          return { ...prev, plannerTasks: tasks };
        }
        if (target.completed) {
          const { tasks } = toggleTaskCompletionWithRecurrence(prev.plannerTasks, taskId);
          return {
            ...prev,
            plannerTasks: tasks.map((t) =>
              t.id === taskId
                ? { ...t, status: targetStatus, completed: false, completedAt: undefined }
                : t
            ),
          };
        }
        return {
          ...prev,
          plannerTasks: prev.plannerTasks.map((t) =>
            t.id === taskId ? { ...t, status: targetStatus } : t
          ),
        };
      });
    },
    [setState]
  );

  const addTaskSubtask = useCallback(
    (taskId: string, title: string) => {
      const clean = title.trim().slice(0, 140);
      if (!clean) return;
      const sub: TaskSubtask = { id: createId('sub'), title: clean, completed: false };
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) =>
          t.id === taskId ? { ...t, subtasks: [...(t.subtasks ?? []), sub] } : t
        ),
      }));
    },
    [setState]
  );

  const toggleTaskSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: (t.subtasks ?? []).map((s) =>
                  s.id === subtaskId ? { ...s, completed: !s.completed } : s
                ),
              }
            : t
        ),
      }));
    },
    [setState]
  );

  const deleteTaskSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: (t.subtasks ?? []).filter((s) => s.id !== subtaskId),
              }
            : t
        ),
      }));
    },
    [setState]
  );

  const addTaskTag = useCallback(
    (taskId: string, rawTag: string) => {
      const clean = rawTag.trim().replace(/^#+/, '').toLowerCase().slice(0, 24);
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) => {
          if (t.id !== taskId) return t;
          const existing = t.tags ?? [];
          if (existing.includes(clean)) return t;
          return { ...t, tags: [...existing, clean].slice(0, 8) };
        }),
      }));
    },
    [setState]
  );

  const removeTaskTag = useCallback(
    (taskId: string, tag: string) => {
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) =>
          t.id === taskId ? { ...t, tags: (t.tags ?? []).filter((x) => x !== tag) } : t
        ),
      }));
    },
    [setState]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const removed = state.plannerTasks.find((t) => t.id === taskId);
      setState((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.filter((t) => t.id !== taskId),
      }));
      if (removed) {
        showToast(`${dict.toasts.taskDeleted}: "${removed.title}"`, () => {
          setState((curr) => ({ ...curr, plannerTasks: [removed, ...curr.plannerTasks] }));
        });
      }
    },
    [dict.toasts.taskDeleted, setState, showToast, state.plannerTasks]
  );

  const addHabit = useCallback(
    (title: string, cadence: HabitCadence = 'daily', workspaceId?: string): string | null => {
      const clean = title.trim().slice(0, 120);
      if (!clean) return null;
      const habit: HabitItem = {
        id: createId('hab'),
        title: clean,
        cadence,
        workspaceId,
        createdAt: new Date().toISOString(),
        completedDates: [],
        archived: false,
      };
      setState((prev) => ({
        ...prev,
        habits: [habit, ...(prev.habits ?? [])],
      }));
      return habit.id;
    },
    [setState]
  );

  const toggleHabitForDate = useCallback(
    (habitId: string, dateIso: string) => {
      setState((prev) => ({
        ...prev,
        habits: (prev.habits ?? []).map((h) =>
          h.id === habitId ? toggleHabitDate(h, dateIso) : h
        ),
      }));
    },
    [setState]
  );

  const archiveHabit = useCallback(
    (habitId: string) => {
      const prodDict = PRODUCTIVITY_TRANSLATIONS[locale];
      const target = (state.habits ?? []).find((h) => h.id === habitId);
      setState((prev) => ({
        ...prev,
        habits: (prev.habits ?? []).map((h) =>
          h.id === habitId ? { ...h, archived: true } : h
        ),
      }));
      if (target) {
        showToast(`${prodDict.habits.archivedToast}: "${target.title}"`, () => {
          setState((curr) => ({
            ...curr,
            habits: (curr.habits ?? []).map((h) =>
              h.id === habitId ? { ...h, archived: false } : h
            ),
          }));
        });
      }
    },
    [locale, setState, showToast, state.habits]
  );

  const toggleOrCreateHabitByTitle = useCallback(
    (title: string): { created: boolean; title: string } => {
      const clean = title.trim().slice(0, 120);
      const todayIso = getTodayIsoDate();
      const existing = (state.habits ?? []).find(
        (h) => !h.archived && h.title.toLowerCase() === clean.toLowerCase()
      );
      if (existing) {
        setState((prev) => ({
          ...prev,
          habits: (prev.habits ?? []).map((h) =>
            h.id === existing.id
              ? h.completedDates.includes(todayIso)
                ? h
                : toggleHabitDate(h, todayIso)
              : h
          ),
        }));
        return { created: false, title: clean };
      }
      const fresh: HabitItem = {
        id: createId('hab'),
        title: clean,
        cadence: 'daily',
        createdAt: new Date().toISOString(),
        completedDates: [todayIso],
        archived: false,
      };
      setState((prev) => ({
        ...prev,
        habits: [fresh, ...(prev.habits ?? [])],
      }));
      return { created: true, title: clean };
    },
    [setState, state.habits]
  );

  const addTimeBlock = useCallback(
    (params: {
      date: string;
      startMinutes: number;
      endMinutes: number;
      title: string;
      category?: TimeBlockCategory;
      taskId?: string;
      workspaceId?: string;
    }): string | null => {
      const clean = params.title.trim().slice(0, 140);
      if (!clean || params.endMinutes <= params.startMinutes) return null;
      const block: TimeBlock = {
        id: createId('blk'),
        date: params.date,
        startMinutes: Math.max(0, Math.min(1425, Math.floor(params.startMinutes))),
        endMinutes: Math.max(15, Math.min(1440, Math.floor(params.endMinutes))),
        title: clean,
        category: params.category ?? 'focus',
        taskId: params.taskId,
        workspaceId: params.workspaceId,
        completed: false,
      };
      setState((prev) => ({
        ...prev,
        timeBlocks: [...(prev.timeBlocks ?? []), block],
      }));
      return block.id;
    },
    [setState]
  );

  const toggleTimeBlockComplete = useCallback(
    (blockId: string) => {
      setState((prev) => ({
        ...prev,
        timeBlocks: (prev.timeBlocks ?? []).map((b) =>
          b.id === blockId ? { ...b, completed: !b.completed } : b
        ),
      }));
    },
    [setState]
  );

  const deleteTimeBlock = useCallback(
    (blockId: string) => {
      const prodDict = PRODUCTIVITY_TRANSLATIONS[locale];
      const removed = (state.timeBlocks ?? []).find((b) => b.id === blockId);
      setState((prev) => ({
        ...prev,
        timeBlocks: (prev.timeBlocks ?? []).filter((b) => b.id !== blockId),
      }));
      if (removed) {
        showToast(`${prodDict.timeBlocks.removedToast}: "${removed.title}"`, () => {
          setState((curr) => ({
            ...curr,
            timeBlocks: [...(curr.timeBlocks ?? []), removed],
          }));
        });
      }
    },
    [locale, setState, showToast, state.timeBlocks]
  );

  return {
    addTask,
    updateTask,
    toggleTaskComplete,
    moveTaskStatus,
    addTaskSubtask,
    toggleTaskSubtask,
    deleteTaskSubtask,
    addTaskTag,
    removeTaskTag,
    deleteTask,
    addHabit,
    toggleHabitForDate,
    archiveHabit,
    toggleOrCreateHabitByTitle,
    addTimeBlock,
    toggleTimeBlockComplete,
    deleteTimeBlock,
  };
}
