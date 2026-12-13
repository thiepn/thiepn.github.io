import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  FolderKanban,
  Pin,
  Play,
  Plus,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useHub } from '../context/HubContext';
import { BUILT_IN_FLOWS, getAppById } from '../data/registry';
import { CATEGORY_LABELS, pickText } from '../i18n/translations';
import { useModalFocus } from '../utils/useModalFocus';
import { AppIcon } from './AppIcon';

export function AppDetailDrawer() {
  const {
    inspectedAppId,
    setInspectedAppId,
    state,
    locale,
    dict,
    launchApp,
    toggleFavorite,
    togglePinned,
    updateWorkspace,
    addTask,
    startFlowRunner,
    navigate,
    showToast,
  } = useHub();

  const [copied, setCopied] = useState(false);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const drawerRef = useModalFocus(Boolean(inspectedAppId), () => setInspectedAppId(null));

  if (!inspectedAppId) return null;
  const app = getAppById(inspectedAppId);
  if (!app) return null;

  const isFav = state.favoriteAppIds.includes(app.id);
  const isPinned = state.pinnedAppIds.includes(app.id);
  const relatedApps = app.relatedAppIds
    .map((id) => getAppById(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const activeWorkspaces = state.workspaces.filter((w) => !w.archived);
  const matchingFlows = [...BUILT_IN_FLOWS, ...state.customFlows].filter((flow) =>
    flow.steps.some((step) => step.appId === app.id)
  );

  const accountLabel =
    app.accountRequirement === 'none'
      ? dict.directory.noAccountNeeded
      : app.accountRequirement === 'optional'
        ? dict.directory.optionalAccount
        : dict.directory.accountRequired;

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/apps/${app.id}`;
    try {
      await navigator.clipboard.writeText(`${app.name} — ${app.url} (${shareUrl})`);
    } catch {
      // Clipboard fallback ignored gracefully
    }
    setCopied(true);
    showToast(`${dict.directory.copied}: ${app.url}`);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/35 dark:bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={app.name}
      onClick={() => setInspectedAppId(null)}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="w-full max-w-xl h-full overflow-y-auto bg-white dark:bg-[#121620] border-l border-[#E2E6ED] dark:border-[#242C3D] p-6 sm:p-8 flex flex-col gap-7 focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex items-center justify-center text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
              <AppIcon name={app.iconName} className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#526071] dark:text-[#94A3B8] tabular-nums">
                <span>{String(app.order).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span>{pickText(CATEGORY_LABELS[app.category], locale)}</span>
                {app.version && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>v{app.version}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9] mt-0.5">
                {app.name}
              </h2>
              <p className="font-mono text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5">
                {app.subdomain}.thiepn.dev
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInspectedAppId(null)}
            aria-label={dict.nav.close}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center gap-2.5 pb-6 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => launchApp(app)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <span>{dict.directory.launch}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => togglePinned(app.id)}
            aria-pressed={isPinned}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isPinned
                ? 'border-[#1D4ED8] text-[#1D4ED8] bg-[#1D4ED8]/5 dark:border-[#60A5FA] dark:text-[#60A5FA]'
                : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B]'
            }`}
          >
            <Pin className="w-4 h-4" aria-hidden="true" />
            <span>{isPinned ? dict.directory.unpin : dict.directory.pin}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(app.id)}
            aria-pressed={isFav}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isFav
                ? 'border-[#1D4ED8] text-[#1D4ED8] bg-[#1D4ED8]/5 dark:border-[#60A5FA] dark:text-[#60A5FA]'
                : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B]'
            }`}
          >
            <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>{isFav ? dict.directory.unfavorite : dict.directory.favorite}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-sm font-medium text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B] transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#15803D]" aria-hidden="true" /> : <Share2 className="w-4 h-4" aria-hidden="true" />}
            <span>{copied ? dict.directory.copied : dict.directory.share}</span>
          </button>
        </div>

        {/* Extended Description */}
        <section className="space-y-3">
          <p className="text-[15px] leading-relaxed text-[#111827] dark:text-[#E2E8F0]">
            {pickText(app.extendedDescription, locale)}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526071] dark:text-[#94A3B8]">
            <span className="font-medium text-[#15803D] dark:text-[#4ADE80]">{dict.directory.available}</span>
            <span aria-hidden="true">·</span>
            <span>{accountLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{app.offlineCapable ? dict.directory.offlineReady : dict.directory.onlineOnly}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono uppercase">{app.supportedLanguages.join(' / ')}</span>
          </div>
          <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
            {pickText(app.offlineNotes, locale)}
          </p>
        </section>

        {/* Deep Links */}
        {app.deepLinks.length > 0 && (
          <section className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.directory.deepLinks}
            </h3>
            <div className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] border border-[#E2E6ED] dark:border-[#242C3D] rounded-lg">
              {app.deepLinks.map((dl) => (
                <a
                  key={dl.id}
                  href={`${app.url}${dl.path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => launchApp(app, dl.path)}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#F8F9FB] dark:hover:bg-[#181E2B] transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                      {pickText(dl.label, locale)}
                    </div>
                    <div className="text-xs text-[#526071] dark:text-[#94A3B8]">
                      {pickText(dl.description, locale)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                    <span>{dl.path}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Ecosystem Connections: Workspaces & Quick Task */}
        <section className="space-y-4 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                <FolderKanban className="w-4 h-4 text-[#526071]" aria-hidden="true" />
                <span>{dict.directory.inWorkspaces}</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setInspectedAppId(null);
                  navigate('/workspaces');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                <span>{dict.modes.workspace}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            {activeWorkspaces.length === 0 ? (
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {dict.modes.noWorkspacesBody}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {activeWorkspaces.map((ws) => {
                  const attached = ws.appIds.includes(app.id);
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      aria-pressed={attached}
                      onClick={() => {
                        const next = attached
                          ? ws.appIds.filter((id) => id !== app.id)
                          : [...ws.appIds, app.id];
                        updateWorkspace(ws.id, { appIds: next });
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        attached
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#60A5FA] dark:text-[#60A5FA]'
                          : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {attached ? `✓ ${ws.name}` : `+ ${ws.name}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickTaskTitle.trim()) return;
              addTask({
                title: quickTaskTitle.trim(),
                appId: app.id,
                workspaceId: state.activeWorkspaceId ?? undefined,
              });
              setQuickTaskTitle('');
              showToast(`${dict.organize.planner}: "${quickTaskTitle.trim()}"`);
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="drawer-app-task" className="sr-only">
              {dict.directory.createTaskForApp}
            </label>
            <input
              id="drawer-app-task"
              type="text"
              value={quickTaskTitle}
              onChange={(e) => setQuickTaskTitle(e.target.value)}
              placeholder={`${dict.directory.createTaskForApp}...`}
              className="flex-1 px-3 py-2 min-h-[38px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0B0E14] text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.organize.addTaskBtn}</span>
            </button>
          </form>
        </section>

        {/* Matching Flows */}
        {matchingFlows.length > 0 && (
          <section className="space-y-2.5 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.directory.relatedFlows}
            </h3>
            <div className="space-y-2">
              {matchingFlows.map((flow) => (
                <div
                  key={flow.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                      {flow.localizedName ? pickText(flow.localizedName, locale) : flow.name}
                    </div>
                    <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] truncate">
                      {flow.steps.length} {dict.organize.stepsLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedAppId(null);
                      startFlowRunner(flow);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1D4ED8] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>{dict.organize.runFlow}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Key Features & Metadata Table */}
        <section className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
          <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
            {dict.directory.features}
          </h3>
          <ul className="space-y-2 text-sm text-[#111827] dark:text-[#E2E8F0]">
            {app.features.map((feat, i) => (
              <li key={i} className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[#526071] dark:text-[#94A3B8] tabular-nums">
                  0{i + 1}.
                </span>
                <span>{pickText(feat, locale)}</span>
              </li>
            ))}
          </ul>

          <dl className="grid grid-cols-2 gap-3 pt-4 text-xs">
            <div>
              <dt className="text-[#526071] dark:text-[#94A3B8]">{dict.directory.canonicalId}</dt>
              <dd className="font-mono text-[#111827] dark:text-[#F1F5F9] mt-0.5">{app.id}</dd>
            </div>
            <div>
              <dt className="text-[#526071] dark:text-[#94A3B8]">{dict.directory.capabilities}</dt>
              <dd className="font-mono text-[#111827] dark:text-[#F1F5F9] mt-0.5">
                {app.integrationCapabilities.join(', ')}
              </dd>
            </div>
          </dl>

          <div className="pt-2">
            <a
              href={app.documentationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.directory.documentation} ({app.subdomain}.thiepn.dev/docs)</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Related Applications */}
        {relatedApps.length > 0 && (
          <section className="space-y-3 pt-5 border-t border-[#E2E6ED] dark:border-[#242C3D]">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.directory.relatedApps}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {relatedApps.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => setInspectedAppId(rel.id)}
                  className="text-left p-3 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] hover:border-[#1D4ED8]/50 dark:hover:border-[#3B82F6]/60 bg-[#F8F9FB] dark:bg-[#181E2B] transition-colors cursor-pointer"
                >
                  <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">{rel.name}</div>
                  <div className="text-xs text-[#526071] dark:text-[#94A3B8] line-clamp-2 mt-1">
                    {pickText(rel.shortDescription, locale)}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
