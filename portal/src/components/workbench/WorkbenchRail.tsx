import { PORTAL_TRANSLATIONS } from '../../i18n/portalTranslations';
import { Cue } from '../Cue';
import {
  ArrowUp,
  ArrowUpRight,
  FolderKanban,
  Globe,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import { useHub } from '../../context/HubContext';
import { getAppById } from '../../data/registry';
import { getTodayIsoDate } from '../../utils/intelligence';
import { normalizeExternalUrl } from '../../utils/sites';
import { AppIcon } from '../AppIcon';

export function WorkbenchRail() {
  const {
    state,
    locale,
    dict,
    navigate,
    launchApp,
    launchExternalUrl,
    updateFocusSession,
    captureToInbox,
    addTask,
    addExternalSite,
    selectWorkspace,
    showToast,
  } = useHub();

  const [captureMode, setCaptureMode] = useState<'inbox' | 'task' | 'site'>('inbox');
  const [captureInput, setCaptureInput] = useState('');
  const [captureError, setCaptureError] = useState('');

  const activeWorkspaces = state.workspaces.filter((w) => !w.archived);
  const pinnedApps = state.pinnedAppIds
    .map((id) => getAppById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .slice(0, 6);
  const externalSites = (state.externalSites ?? []).slice(0, 5);

  const focus = state.focusSession;
  const formatClock = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = captureInput.trim();
    if (!cleaned) {
      setCaptureError(dict.hub.captureEmptyError);
      return;
    }
    setCaptureError('');
    const wsId = state.activeWorkspaceId ?? undefined;

    if (captureMode === 'task') {
      addTask({
        title: cleaned,
        priority: 'medium',
        dueDate: getTodayIsoDate(),
        workspaceId: wsId,
      });
      showToast(`${dict.organize.planner}: "${cleaned}"`);
    } else if (captureMode === 'site') {
      const norm = normalizeExternalUrl(cleaned);
      if (!norm) {
        setCaptureError(dict.hub.captureInvalidUrlError);
        return;
      }
      addExternalSite({
        name: norm.hostname,
        url: norm.url,
        kind: 'reference',
        workspaceId: wsId,
      });
    } else {
      captureToInbox({
        kind: /^https?:\/\//i.test(cleaned) ? 'link' : 'note',
        title: cleaned,
        workspaceId: wsId,
      });
    }
    setCaptureInput('');
  };

  return (
    <aside id="desk-tools" tabIndex={-1}
      aria-label={dict.hub.workbenchRailLabel}
      className="scroll-mt-14 lg:order-first w-full lg:w-[308px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] divide-y divide-[#E2E6ED] dark:divide-[#242C3D]"
    >
      <button type="button" className="lg:hidden flex items-center gap-2 p-4 text-sm font-medium"
        aria-controls="desk-content" onClick={() => {
          document.getElementById('desk-content')?.focus({preventScroll:true});
          window.scrollTo({top:0});
        }}>
        <ArrowUp size={16} aria-hidden="true" />{PORTAL_TRANSLATIONS[locale].lenses.desk}
      </button>
      <nav className="p-5 space-y-3" aria-label="THIEPN Account">
        <a href="/?desk" className="flex items-center justify-between font-semibold text-sm text-[#2563EB] dark:text-[#93C5FD]">
          {{en:'Account workspace',de:'Konto-Arbeitsbereich',ko:'계정 작업 공간'}[locale]} <span aria-hidden="true">→</span>
        </a>
        <div className="account-links">
          {([
            ['tasks','Tasks','Aufgaben','할 일'], ['calendar','Calendar','Kalender','캘린더'],
            ['trackers','Trackers','Tracker','트래커'], ['documents','Documents','Dokumente','문서'],
            ['connections','Connections','Verbindungen','연결'], ['settings','Sync & backups','Sync & Backups','동기화 및 백업'],
          ] as const).map(([path,en,de,ko])=>(
            <a key={path} href={`/home/${path}/`} ><Cue name={path} />{{en,de,ko}[locale]}</a>
          ))}
        </div>
      </nav>
      {/* 1. Inline Focus Chronometer */}
      <section className="p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#94A3B8]">
            <Cue name="focus" />{dict.hub.focusChronometer}
          </span>
          <button
            type="button"
            onClick={() => navigate('/focus')}
            className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            {dict.hub.fullView}
          </button>
        </div>

        <div className="flex items-baseline justify-between gap-3">
          <div
            className="font-mono text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9] tabular-nums"
            aria-live="off"
          >
            {formatClock(focus.remainingSeconds)}
          </div>
          <div className="flex items-center gap-1">
            {[15, 25, 45].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() =>
                  updateFocusSession({
                    durationMinutes: mins,
                    remainingSeconds: mins * 60,
                    isRunning: false,
                  })
                }
                aria-pressed={focus.durationMinutes === mins}
                className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                  focus.durationMinutes === mins
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#3B82F6]/20 dark:text-[#60A5FA] font-semibold'
                    : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        <label htmlFor="rail-focus-goal" className="sr-only">
          {dict.modes.focusGoalPlaceholder}
        </label>
        <input
          id="rail-focus-goal"
          type="text"
          value={focus.customGoal}
          onChange={(e) => updateFocusSession({ customGoal: e.target.value })}
          placeholder={dict.modes.focusGoalPlaceholder}
          className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#526071]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateFocusSession({ isRunning: !focus.isRunning })}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-xs font-medium cursor-pointer"
          >
            {focus.isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.modes.focusPause}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.modes.focusStart}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              updateFocusSession({
                isRunning: false,
                remainingSeconds: focus.durationMinutes * 60,
              })
            }
            aria-label={dict.modes.focusReset}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 2. Universal Quick Capture + External Site Drop */}
      <section className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#94A3B8]">
            <Cue name="inbox" />{dict.hub.quickCaptureHeading}
          </span>
          <div className="inline-flex items-center gap-1 text-[11px]">
            {(
              [
                { id: 'inbox', label: dict.hub.captureModeInbox },
                { id: 'task', label: dict.hub.captureModeTask },
                { id: 'site', label: dict.hub.captureModeSite },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setCaptureMode(opt.id);
                  setCaptureError('');
                }}
                aria-pressed={captureMode === opt.id}
                className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                  captureMode === opt.id
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#3B82F6]'
                    : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleQuickSubmit} className="space-y-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="workbench-rail-capture" className="sr-only">
              {dict.hub.quickCaptureHeading}
            </label>
            <input
              id="workbench-rail-capture"
              type="text"
              value={captureInput}
              onChange={(e) => {
                setCaptureInput(e.target.value);
                if (captureError) setCaptureError('');
              }}
              placeholder={
                captureMode === 'site'
                  ? dict.hub.capturePlaceholderSite
                  : captureMode === 'task'
                    ? dict.hub.capturePlaceholderTask
                    : dict.hub.capturePlaceholderInbox
              }
              className="flex-1 min-w-0 px-3 py-2 min-h-[36px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#526071]"
            />
            <button
              type="submit"
              aria-label={dict.hub.captureSubmitLabel}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0B0E14] shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {captureError && (
            <p role="alert" className="text-[11px] text-[#B91C1C] dark:text-[#FCA5A5]">
              {captureError}
            </p>
          )}
        </form>
      </section>

      {/* 3. Workspace Desks */}
      <section className="p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#94A3B8]">
            <Cue name="workspace" />{dict.hub.desksTitle}
          </span>
          <button
            type="button"
            onClick={() => navigate('/workspaces')}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
            <span>{dict.hub.railManage}</span>
          </button>
        </div>

        {activeWorkspaces.length === 0 ? (
          <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
            {dict.hub.railDesksEmpty}
          </p>
        ) : (
          <ul className="space-y-1">
            {activeWorkspaces.slice(0, 5).map((ws) => {
              const isSelected = state.activeWorkspaceId === ws.id;
              return (
                <li key={ws.id} className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      selectWorkspace(ws.id);
                      navigate(`/workspaces/${ws.id}`);
                    }}
                    className={`flex items-center gap-2 min-w-0 flex-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]'
                        : 'text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F8F9FB] dark:hover:bg-[#181E2B]'
                    }`}
                  >
                    <FolderKanban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{ws.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 4. Pinned THIEPN Apps & Saved External Sites */}
      <section className="p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#94A3B8]">
            <Cue name="apps" />{dict.hub.launchDockHeading}
          </span>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            {dict.nav.gateway} →
          </button>
        </div>

        {pinnedApps.length === 0 && externalSites.length === 0 ? (
          <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
            {dict.hub.railDockEmpty}
          </p>
        ) : (
          <div className="space-y-1">
            {pinnedApps.map((app) => (
              <a
                key={app.id}
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => launchApp(app)}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F8F9FB] dark:hover:bg-[#181E2B] text-xs transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0 font-medium text-[#111827] dark:text-[#F1F5F9]">
                  <AppIcon name={app.iconName} className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                  <span className="truncate">{app.name}</span>
                </span>
                <ArrowUpRight className="w-3 h-3 text-[#526071] shrink-0" aria-hidden="true" />
              </a>
            ))}

            {externalSites.map((site) => (
              <a
                key={site.id}
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => launchExternalUrl(site.name, site.url)}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F8F9FB] dark:hover:bg-[#181E2B] text-xs transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0 font-medium text-[#111827] dark:text-[#F1F5F9]">
                  <Globe className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="truncate">{site.name}</span>
                </span>
                <ArrowUpRight className="w-3 h-3 text-[#526071] shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
}
