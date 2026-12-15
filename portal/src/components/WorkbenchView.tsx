import { Cue } from './Cue';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { ArrowDown, Home } from 'lucide-react';
import { useHub } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { PRODUCTIVITY_TRANSLATIONS } from '../i18n/productivityTranslations';
import { handleTabListKeyDown } from '../utils/useModalFocus';
import { OrganizeView } from './OrganizeView';
import { WorkspaceHubView } from './WorkspaceHubView';
import { WorkbenchRail } from './workbench/WorkbenchRail';

type DeskPillarId = 'today' | 'plan' | 'focus_review' | 'docs_spaces';

interface DeskSubTab {
  id: string;
  label: string;
  path: string;
  active: boolean;
}

interface DeskPillar {
  id: DeskPillarId;
  label: string;
  defaultPath: string;
  active: boolean;
  badgeCount?: number;
  subTabs: DeskSubTab[];
}

export function WorkbenchView() {
  const { state, route, locale, dict, navigate } = useHub();
  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];

  const isToday = route.section === 'workspace' && route.personalMode === 'today';
  const isPlanner = route.section === 'organize' && route.organizeTab === 'planner';
  const isInbox = route.section === 'organize' && route.organizeTab === 'inbox';
  const isFocus = route.section === 'workspace' && route.personalMode === 'focus';
  const isReview = route.section === 'workspace' && route.personalMode === 'review';
  const isWorkspaces = route.section === 'workspace' && route.personalMode === 'workspace';
  const isDocuments = route.section === 'organize' && route.organizeTab === 'documents';
  const isFlows = route.section === 'organize' && route.organizeTab === 'flows';

  const pillars: DeskPillar[] = [
    {
      id: 'today',
      label: ct.desk.pillarToday,
      defaultPath: '/today',
      active: isToday,
      subTabs: [],
    },
    {
      id: 'plan',
      label: ct.desk.pillarPlan,
      defaultPath: '/planner',
      active: isPlanner || isInbox,
      badgeCount: state.inboxItems.length,
      subTabs: [
        { id: 'planner', label: dict.organize.planner, path: '/planner', active: isPlanner },
        {
          id: 'inbox',
          label: `${dict.organize.inbox} (${state.inboxItems.length})`,
          path: '/inbox',
          active: isInbox,
        },
      ],
    },
    {
      id: 'focus_review',
      label: ct.desk.pillarFocusReview,
      defaultPath: '/focus',
      active: isFocus || isReview,
      subTabs: [
        { id: 'focus', label: dict.modes.focus, path: '/focus', active: isFocus },
        { id: 'review', label: prod.tabs.weeklyReview, path: '/review', active: isReview },
      ],
    },
    {
      id: 'docs_spaces',
      label: ct.desk.pillarDocsSpaces,
      defaultPath: '/workspaces',
      active: isWorkspaces || isDocuments || isFlows,
      subTabs: [
        { id: 'workspaces', label: dict.modes.workspace, path: '/workspaces', active: isWorkspaces },
        { id: 'documents', label: dict.organize.documents, path: '/documents', active: isDocuments },
        { id: 'flows', label: dict.hub.methodsTab, path: '/flows', active: isFlows },
      ],
    },
  ];

  const activePillar = pillars.find((p) => p.active) ?? pillars[0];

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-[calc(100vh-3.5rem)] bg-[#F7F9FC] dark:bg-[#0D1117]">

      {/* Right Borderless Execution Surface */}
      <div className="flex-1 min-w-0 flex flex-col" id="desk-content" tabIndex={-1}>
        {/* Clean 4-Pillar Hairline Instrument Strip */}
        <div className="lg:sticky top-14 z-20 bg-[#F7F9FC]/95 dark:bg-[#0D1117]/95 backdrop-blur-sm border-b border-[#E2E6ED] dark:border-[#262F3D]">
          <div className="px-4 sm:px-6 flex flex-wrap items-center justify-between gap-1">
            <div
              role="tablist"
              aria-label={dict.hub.workbenchInstrumentsLabel}
              onKeyDown={handleTabListKeyDown}
              className="desk-tabs flex flex-wrap items-center gap-1 sm:gap-2"
            >
              {pillars.map((pillar) => (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  aria-selected={pillar.active}
                  onClick={() => navigate(pillar.defaultPath)}
                  className={`relative px-2 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    pillar.active
                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <Cue name={pillar.id} /><span>{pillar.label}</span>
                  {pillar.badgeCount ? (
                    <span className="ml-1.5 font-mono text-[11px] tabular-nums opacity-75">
                      ({pillar.badgeCount})
                    </span>
                  ) : null}
                  {pillar.active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2px] bg-[#2563EB] dark:bg-[#3B82F6]"
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="lg:hidden flex flex-wrap gap-2 my-1.5 text-xs font-medium">
              <a href="/account/" className="rounded-lg bg-[var(--hub-surface-subtle)] px-3 py-2.5">
                <Cue name="account" />{dict.system.account}
              </a>
              <button type="button" aria-controls="desk-tools" className="rounded-lg bg-[var(--hub-surface-subtle)] py-2.5 px-3"
                onClick={() => {
                  const rail = document.getElementById('desk-tools');
                  rail?.focus({preventScroll:true});
                  rail?.scrollIntoView({block:'start'});
                }}>
                <Cue name="utilities" />{PORTAL_TRANSLATIONS[locale].ultimate.quickToolsLabel}
                <ArrowDown className="inline ml-1" size={14} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#2563EB]/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.nav.gateway}</span>
            </button>
          </div>

          {/* Inline Sub-View Switcher (only shown for multi-tool pillars) */}
          {activePillar.subTabs.length > 0 && (
            <div className="px-4 sm:px-6 py-2 border-t border-[#E2E6ED]/80 dark:border-[#262F3D]/80 bg-white/70 dark:bg-[#121620]/70 flex flex-wrap items-center gap-1.5">
              {activePillar.subTabs.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  aria-current={sub.active ? 'page' : undefined}
                  onClick={() => navigate(sub.path)}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    sub.active
                      ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <Cue name={sub.id} />{sub.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Instrument Content */}
        <div className="flex-1">
          {route.section === 'workspace' && <WorkspaceHubView embedded />}
          {route.section === 'organize' && <OrganizeView embedded />}
        </div>
      </div>
      <WorkbenchRail />
    </div>
  );
}
