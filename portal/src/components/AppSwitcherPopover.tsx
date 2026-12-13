import { ArrowRight, ArrowUpRight, LayoutGrid, Pin, PinOff, Search, X, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHub } from '../context/HubContext';
import { getPublicApps } from '../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { pickText } from '../i18n/translations';
import { AppIcon } from './AppIcon';

interface AppSwitcherPopoverProps {
  compact?: boolean;
}

export function AppSwitcherPopover({ compact = false }: AppSwitcherPopoverProps) {
  const {
    state,
    locale,
    portalPrefs,
    launchApp,
    togglePinned,
    navigate,
  } = useHub();

  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const allApps = useMemo(() => getPublicApps(), []);
  const openTarget = portalPrefs.openLinksInNewTab ? '_blank' : '_self';

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allApps;
    return allApps.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        pickText(a.shortDescription, locale).toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.deepLinks ?? []).some(
          (dl) =>
            pickText(dl.label, locale).toLowerCase().includes(q) ||
            dl.label.en.toLowerCase().includes(q)
        )
    );
  }, [allApps, query, locale]);

  const quickDeepLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const entries: Array<{
      id: string;
      app: (typeof allApps)[number];
      label: string;
      path: string;
      url: string;
    }> = [];
    for (const app of allApps) {
      for (const dl of app.deepLinks ?? []) {
        const localizedLabel = pickText(dl.label, locale);
        if (
          !q ||
          app.name.toLowerCase().includes(q) ||
          localizedLabel.toLowerCase().includes(q) ||
          dl.label.en.toLowerCase().includes(q)
        ) {
          entries.push({
            id: `${app.id}-${dl.id}`,
            app,
            label: `${app.name} · ${localizedLabel}`,
            path: dl.path,
            url: `${app.url}${dl.path}`,
          });
        }
      }
    }
    if (!q) {
      // Prioritize primary creation actions from pinned/popular apps when no filter is typed
      const preferredIds = new Set(['notes-notes-new', 'canvas-canvas-new', 'pdf-studio-pdf-merge', 'tiny-tools-tiny-convert']);
      const preferred = entries.filter((e) => preferredIds.has(e.id));
      if (preferred.length >= 4) return preferred.slice(0, 4);
      const rest = entries.filter((e) => !preferredIds.has(e.id));
      return [...preferred, ...rest].slice(0, 4);
    }
    return entries.slice(0, 5);
  }, [allApps, locale, query]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ct.appSwitcher.triggerLabel}
        title={ct.appSwitcher.triggerLabel}
        className={`inline-flex items-center justify-center rounded-xl md:rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB]/60 transition-colors cursor-pointer ${
          compact ? 'w-10 h-10' : 'w-9 h-9'
        }`}
      >
        <LayoutGrid className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={ct.appSwitcher.title}
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(92vw,372px)] rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] shadow-xl overflow-hidden"
        >
          <div className="p-3 border-b border-[#E2E6ED] dark:border-[#262F3D] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {ct.appSwitcher.title}
                <span className="ml-1.5 font-mono text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                  ({allApps.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={ct.appSwitcher.searchPlaceholder}
                aria-label={ct.appSwitcher.searchPlaceholder}
                className="w-full pl-8 pr-3 h-8 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>
          </div>

          <div className="max-h-[360px] overflow-y-auto p-2.5 space-y-3">
            {filteredApps.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                {ct.appSwitcher.noMatches}
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {filteredApps.map((app) => {
                  const pinned = state.pinnedAppIds.includes(app.id);
                  return (
                    <div
                      key={app.id}
                      className="group relative rounded-lg border border-transparent hover:border-[#DCE6F7] dark:hover:border-[#24324A] hover:bg-[#F8FAFF] dark:hover:bg-[#141B29] transition-colors"
                    >
                      <a
                        href={app.url}
                        target={openTarget}
                        rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                        onClick={() => {
                          launchApp(app);
                          setOpen(false);
                        }}
                        className="flex flex-col items-center justify-center gap-1.5 px-1.5 py-2.5 text-center"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#DBEAFE] dark:border-[#262F3D] flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA]">
                          <AppIcon name={app.iconName} className="w-4 h-4" />
                        </span>
                        <span className="text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate w-full">
                          {app.name}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          togglePinned(app.id);
                        }}
                        title={pinned ? ct.launchpad.unpinApp : ct.launchpad.pinApp}
                        aria-label={`${pinned ? ct.launchpad.unpinApp : ct.launchpad.pinApp}: ${app.name}`}
                        className={`absolute top-1 right-1 p-1 rounded-md transition-opacity cursor-pointer ${
                          pinned
                            ? 'text-[#2563EB] dark:text-[#60A5FA] opacity-100'
                            : 'text-[#94A3B8] hover:text-[#2563EB] opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                      >
                        {pinned ? (
                          <PinOff className="w-2.5 h-2.5" aria-hidden="true" />
                        ) : (
                          <Pin className="w-2.5 h-2.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Direct THIEPN App Deep-Links */}
            {quickDeepLinks.length > 0 && (
              <div className="pt-2 border-t border-[#E2E6ED] dark:border-[#262F3D] space-y-1">
                <div className="px-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  <Zap className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>{ct.appSwitcher.deepLinksLabel}</span>
                </div>
                <div className="grid grid-cols-1 gap-0.5">
                  {quickDeepLinks.map((entry) => (
                    <a
                      key={entry.id}
                      href={entry.url}
                      target={openTarget}
                      rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                      onClick={() => {
                        launchApp(entry.app, entry.path);
                        setOpen(false);
                      }}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFF] dark:hover:bg-[#141B29] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors"
                    >
                      <span className="truncate font-medium">{entry.label}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#64748B] shrink-0">
                        <span>{entry.path}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="px-3 py-2.5 border-t border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] flex items-center justify-between">
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {ct.appSwitcher.allAppsSection}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/apps');
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>{ct.appSwitcher.allSuiteLink}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
