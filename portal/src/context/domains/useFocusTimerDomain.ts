import { withContext } from '../../utils/store';
import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import type { Dictionary } from '../../i18n/translations';
import type { HubState, Locale, PomodoroPhase } from '../../types/hub';
import { playPomodoroChime } from '../../utils/chime';
import { completePomodoroPhase, getDurationForPomodoroPhase } from '../../utils/productivity';
import {
  pauseFocusTimer,
  recordActivity,
  resetFocusTimer,
  startFocusTimer,
  syncFocusTimerTick,
} from '../../utils/store';

interface CompletionEvent {
  id: number;
  completedFocusPhase: boolean;
  soundEnabled: boolean;
  notifyOnBreak: boolean;
}

interface UseFocusTimerDomainParams {
  state: HubState;
  setState: Dispatch<SetStateAction<HubState>>;
  locale: Locale;
  dict: Dictionary;
  navigate: (path: string) => void;
  showToast: (message: string, onUndo?: () => void) => void;
}

export function useFocusTimerDomain({
  state,
  setState,
  locale,
  dict,
  navigate,
  showToast,
}: UseFocusTimerDomainParams) {
  const [completionEvent, setCompletionEvent] = useState<CompletionEvent | null>(null);

  // Side-effect handler isolated from React state updaters (StrictMode safe)
  useEffect(() => {
    if (!completionEvent) return;
    if (completionEvent.soundEnabled) {
      playPomodoroChime();
    }
    const prodDict = PRODUCTIVITY_TRANSLATIONS[locale];
    if (completionEvent.completedFocusPhase) {
      showToast(prodDict.pomodoro.sessionCompletedToast);
    } else if (completionEvent.notifyOnBreak) {
      showToast(dict.toasts.focusCompleted);
    }
  }, [completionEvent, dict.toasts.focusCompleted, locale, showToast]);

  // Timestamp-based Focus timer tick (resilient to background throttling & device sleep)
  useEffect(() => {
    if (!state.focusSession.isRunning) return;

    const syncNow = () => {
      const nowMs = Date.now();
      const current = state.focusSession;
      if (!current.isRunning) return;

      const { session, completed } = syncFocusTimerTick(current, nowMs);
      if (completed) {
        const completedFocusPhase = (current.phase ?? 'focus') === 'focus';
        const soundEnabled = current.soundEnabled !== false;
        setState((prev) => {
          if (!prev.focusSession.isRunning) return prev;
          const tick = syncFocusTimerTick(prev.focusSession, nowMs);
          if (!tick.completed) {
            return { ...prev, focusSession: tick.session };
          }
          const { nextSession, logEntry } = completePomodoroPhase(
            { ...prev.focusSession, remainingSeconds: 0, isRunning: false, endsAt: undefined },
            nowMs
          );
          const nextLogs = logEntry
            ? [logEntry, ...(prev.focusLogs ?? [])].slice(0, 500)
            : prev.focusLogs ?? [];
          const goalTitle = prev.focusSession.customGoal.trim() || 'Focus session';
          const phaseWasFocus = (prev.focusSession.phase ?? 'focus') === 'focus';
          return recordActivity(
            {
              ...prev,
              focusSession: nextSession,
              focusLogs: nextLogs,
            },
            {
              kind: 'flow_run',
              title: `${goalTitle} (${getDurationForPomodoroPhase(
                prev.focusSession,
                prev.focusSession.phase ?? 'focus'
              )}m)`,
              subtitle: phaseWasFocus ? 'Focus' : 'Break',
              targetRoute: '/focus',
              workspaceId: prev.focusSession.activeWorkspaceId,
            }
          );
        });
        setCompletionEvent({
          id: nowMs,
          completedFocusPhase,
          soundEnabled,
          notifyOnBreak: true,
        });
        return;
      }

      if (
        session.remainingSeconds !== current.remainingSeconds ||
        session.endsAt !== current.endsAt
      ) {
        setState((prev) => {
          if (!prev.focusSession.isRunning) return prev;
          const nextTick = syncFocusTimerTick(prev.focusSession, Date.now());
          if (
            nextTick.completed ||
            (nextTick.session.remainingSeconds === prev.focusSession.remainingSeconds &&
              nextTick.session.endsAt === prev.focusSession.endsAt)
          ) {
            return prev;
          }
          return {
            ...prev,
            focusSession: nextTick.session,
          };
        });
      }
    };

    syncNow();
    const timer = window.setInterval(syncNow, 500);
    const onVisChange = () => {
      if (document.visibilityState === 'visible') syncNow();
    };
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('focus', syncNow);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('focus', syncNow);
    };
  }, [state.focusSession, setState]);

  const setPomodoroPhase = useCallback(
    (phase: PomodoroPhase) => {
      setState((prev) => {
        const mins = getDurationForPomodoroPhase(prev.focusSession, phase);
        return {
          ...prev,
          focusSession: {
            ...prev.focusSession,
            phase,
            remainingSeconds: mins * 60,
            isRunning: false,
            endsAt: undefined,
          },
        };
      });
    },
    [setState]
  );

  const completeCurrentPomodoroPhase = useCallback(() => {
    const nowMs = Date.now();
    const soundEnabled = state.focusSession.soundEnabled !== false;
    const completedFocusPhase = (state.focusSession.phase ?? 'focus') === 'focus';
    setState((prev) => {
      const { nextSession, logEntry } = completePomodoroPhase(prev.focusSession, nowMs);
      const nextLogs = logEntry
        ? [logEntry, ...(prev.focusLogs ?? [])].slice(0, 500)
        : prev.focusLogs ?? [];
      return {
        ...prev,
        focusSession: nextSession,
        focusLogs: nextLogs,
      };
    });
    setCompletionEvent({
      id: nowMs,
      completedFocusPhase,
      soundEnabled,
      notifyOnBreak: false,
    });
  }, [setState, state.focusSession.phase, state.focusSession.soundEnabled]);

  const startPomodoroFocus = useCallback(
    (durationMinutes: number, goal?: string) => {
      const mins = Math.max(5, Math.min(180, Math.round(durationMinutes)));
      const nowMs = Date.now();
      setState((prev) => {
        const base = {
          ...prev.focusSession,
          phase: 'focus' as PomodoroPhase,
          durationMinutes: mins,
          remainingSeconds: mins * 60,
          customGoal:
            goal !== undefined && goal.trim() ? goal.trim() : prev.focusSession.customGoal,
        };
        return {
          ...prev,
          focusSession: startFocusTimer(base, nowMs),
        };
      });
    },
    [setState]
  );

  const startFocusForTask = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const task = prev.plannerTasks.find((t) => t.id === taskId);
        if (!task) return prev;
        const ws = task.workspaceId
          ? prev.workspaces.find((w) => w.id === task.workspaceId)
          : undefined;
        const tools = Array.from(
          new Set([
            ...(task.appId ? [task.appId] : []),
            ...(ws?.appIds ?? []),
            ...prev.pinnedAppIds,
          ])
        ).slice(0, 6);
        return {
          ...prev,
          focusSession: {
            ...prev.focusSession,
            activeTaskId: task.id,
            activeWorkspaceId: task.workspaceId,
            customGoal: task.title,
            pinnedAppIds: tools.length > 0 ? tools : ['notes', 'manuscript'],
            remainingSeconds: prev.focusSession.durationMinutes * 60,
            isRunning: false,
            endsAt: undefined,
          },
        };
      });
      navigate('/focus');
    },
    [navigate, setState]
  );

  const startFocusForWorkspace = useCallback(
    (workspaceId: string) => {
      setState((prev) => {
        const ws = prev.workspaces.find((w) => w.id === workspaceId);
        if (!ws) return prev;
        const openTask = prev.plannerTasks.find(
          (t) => !t.completed && t.workspaceId === workspaceId
        );
        const tools = ws.appIds.length > 0 ? ws.appIds.slice(0, 6) : ['notes', 'manuscript'];
        return {
          ...withContext(prev, 'ws:' + ws.id),
          focusSession: {
            ...prev.focusSession,
            activeTaskId: openTask?.id,
            activeWorkspaceId: ws.id,
            customGoal: openTask ? openTask.title : ws.name,
            pinnedAppIds: tools,
            remainingSeconds: prev.focusSession.durationMinutes * 60,
            isRunning: false,
            endsAt: undefined,
          },
        };
      });
      navigate('/focus');
    },
    [navigate, setState]
  );

  const updateFocusSession = useCallback(
    (patch: Partial<HubState['focusSession']>) => {
      setState((prev) => {
        const nowMs = Date.now();
        const base = { ...prev.focusSession, ...patch };
        let nextFocus = base;
        if (patch.isRunning === true) {
          nextFocus = startFocusTimer(base, nowMs);
        } else if (patch.isRunning === false) {
          if (typeof patch.durationMinutes === 'number') {
            nextFocus = resetFocusTimer(base, patch.durationMinutes);
          } else if (typeof patch.remainingSeconds === 'number') {
            nextFocus = {
              ...base,
              remainingSeconds: Math.max(0, Math.floor(patch.remainingSeconds)),
              isRunning: false,
              endsAt: undefined,
            };
          } else {
            nextFocus = pauseFocusTimer(prev.focusSession, nowMs);
            nextFocus = { ...nextFocus, ...patch, isRunning: false, endsAt: undefined };
          }
        }
        return {
          ...prev,
          focusSession: nextFocus,
        };
      });
    },
    [setState]
  );

  return {
    setPomodoroPhase,
    completeCurrentPomodoroPhase,
    startPomodoroFocus,
    startFocusForTask,
    startFocusForWorkspace,
    updateFocusSession,
  };
}
