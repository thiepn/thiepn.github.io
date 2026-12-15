import { Cue } from './Cue';
import {
  ArrowUpRight,
  Bookmark,
  Download,
  Edit3,
  FolderPlus,
  Pin,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useHub } from '../context/HubContext';
import { getAppById, getPublicApps } from '../data/registry';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { pickText } from '../i18n/translations';
import type { PortalStarterPresetId } from '../types/hub';
import { getStarterSitesForPreset } from '../utils/presets';
import { exportBookmarksHtml, extractDomainLabel, normalizeExternalUrl } from '../utils/sites';
import { AppIcon } from './AppIcon';
import { SiteFavicon } from './SiteFavicon';

type BuiltInBoardFilter = 'all' | 'pinned' | 'read_later';

export function BoardsView() {
  const {
    state,
    locale,
    dict,
    portalPrefs,
    openSiteModal,
    toggleSitePinned,
    toggleSiteFavorite,
    removeExternalSite,
    recordSiteVisit,
    importBookmarks,
    adoptStarterSites,
    setStarterPreset,
    addCustomBoard,
    removeCustomBoard,
    toggleAppInBoard,
    toggleReadLater,
    removeReadLater,
    clearReadLater,
    launchExternalUrl,
    launchApp,
    showToast,
  } = useHub();

  const pt = PORTAL_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const openTarget = portalPrefs.openLinksInNewTab ? '_blank' : '_self';

  const [selectedBoard, setSelectedBoard] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [linkingAppsOpen, setLinkingAppsOpen] = useState(false);
  const [readLaterUrl, setReadLaterUrl] = useState('');
  const [readLaterTitle, setReadLaterTitle] = useState('');
  const [readLaterError, setReadLaterError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sites = state.externalSites ?? [];
  const customBoards = portalPrefs.customBoards ?? [];
  const allApps = useMemo(() => getPublicApps(), []);
  const selectedCustomBoard = useMemo(
    () => customBoards.find((b) => b.id === selectedBoard) ?? null,
    [customBoards, selectedBoard]
  );
  const linkedBoardApps = useMemo(() => {
    if (!selectedCustomBoard) return [];
    const q = searchQuery.trim().toLowerCase();
    return (selectedCustomBoard.appIds ?? [])
      .map((id) => getAppById(id))
      .filter((a): a is NonNullable<typeof a> => {
        if (!a) return false;
        return (
          !q ||
          a.name.toLowerCase().includes(q) ||
          pickText(a.shortDescription, locale).toLowerCase().includes(q)
        );
      });
  }, [selectedCustomBoard, searchQuery, locale]);
  const activePreset: PortalStarterPresetId = portalPrefs.starterPreset ?? 'general';
  const starterPreviewSites = useMemo(
    () => getStarterSitesForPreset(activePreset, locale),
    [activePreset, locale]
  );

  const readLaterItems = useMemo(() => portalPrefs.readLater ?? [], [portalPrefs.readLater]);

  const builtInBoards: Array<{ id: BuiltInBoardFilter; label: string; count: number }> = useMemo(() => {
    return [
      { id: 'all', label: pt.ultimate.boardAll, count: sites.length },
      { id: 'pinned', label: pt.ultimate.boardPinned, count: sites.filter((s) => s.pinned).length },
      { id: 'read_later', label: ct.launchpad.readLaterBoard, count: readLaterItems.length },
    ];
  }, [sites, readLaterItems.length, pt.ultimate, ct.launchpad.readLaterBoard]);

  const filteredReadLater = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return readLaterItems;
    return readLaterItems.filter((item) =>
      `${item.title} ${item.source} ${item.summary ?? ''} ${item.url}`.toLowerCase().includes(q)
    );
  }, [readLaterItems, searchQuery]);

  const filteredSites = useMemo(() => {
    if (selectedBoard === 'read_later') return [];
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((site) => {
      if (selectedBoard === 'pinned' && !site.pinned) return false;
      if (selectedBoard !== 'all' && selectedBoard !== 'pinned') {
        if (site.boardId !== selectedBoard) return false;
      }

      if (!q) return true;
      const hay = [
        site.name,
        site.url,
        site.description ?? '',
        site.category ?? '',
        site.searchBang ? `@${site.searchBang.replace(/^@+/, '')}` : '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sites, selectedBoard, searchQuery]);

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    const id = addCustomBoard(newBoardName);
    if (id) {
      setNewBoardName('');
      setNewBoardOpen(false);
      setSelectedBoard(id);
    }
  };

  const handleQuickAddReadLater = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeExternalUrl(readLaterUrl);
    if (!normalized) {
      setReadLaterError(true);
      return;
    }
    const source = extractDomainLabel(normalized.url);
    const title = readLaterTitle.trim() || source;
    const alreadySaved = readLaterItems.some((item) => item.url === normalized.url);
    if (!alreadySaved) {
      toggleReadLater({
        title,
        url: normalized.url,
        source,
      });
    }
    setReadLaterUrl('');
    setReadLaterTitle('');
    setReadLaterError(false);
    showToast(pt.ultimate.savedForLater);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importBookmarks(text);
      if (res.added === 0 && res.skipped === 0) {
        showToast(dict.hub.siteSaveFailedError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportHtml = () => {
    const html = exportBookmarksHtml(sites);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thiepn-bookmarks-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E2E6ED] dark:border-[#262F3D]">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {pt.ultimate.boardsTitle}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-2xl">
            {pt.ultimate.boardsSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{pt.websites.importBookmarks}</span>
          </button>
          {sites.length > 0 && (
            <button
              type="button"
              onClick={handleExportHtml}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pt.websites.exportBookmarks}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              openSiteModal({
                defaultBoardId:
                  selectedBoard !== 'all' &&
                  selectedBoard !== 'pinned' &&
                  selectedBoard !== 'read_later'
                    ? selectedBoard
                    : undefined,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{pt.websites.addSite}</span>
          </button>
        </div>
      </div>

      {/* Main 2-column Layout: Boards Rail + Collection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Rail: Built-in + Custom Boards */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-3 space-y-1">
            {builtInBoards.map((board) => {
              const active = selectedBoard === board.id;
              return (
                <button
                  key={board.id}
                  type="button"
                  aria-pressed={active} onClick={() => setSelectedBoard(board.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <span className="truncate"><Cue name={board.id} />{board.label}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    {board.count}
                  </span>
                </button>
              );
            })}

            {customBoards.length > 0 && (
              <div className="pt-2 mt-2 border-t border-[#E2E6ED] dark:border-[#262F3D] space-y-1">
                {customBoards.map((board) => {
                  const active = selectedBoard === board.id;
                  const count =
                    sites.filter((s) => s.boardId === board.id).length +
                    (board.appIds?.length ?? 0);
                  return (
                    <div
                      key={board.id}
                      className={`group flex items-center justify-between gap-1 px-3 py-2 rounded-lg text-xs font-medium ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                          : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedBoard(board.id)}
                        className="flex-1 text-left truncate cursor-pointer"
                      >
                        {board.name}
                      </button>
                      <span className="font-mono text-[11px] tabular-nums opacity-75 mr-1">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          removeCustomBoard(board.id);
                          if (selectedBoard === board.id) setSelectedBoard('all');
                        }}
                        aria-label={`${pt.ultimate.boardDeleteBtn}: ${board.name}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 mt-2 border-t border-[#E2E6ED] dark:border-[#262F3D]">
              {newBoardOpen ? (
                <form onSubmit={handleCreateBoard} className="space-y-2 p-1">
                  <input
                    type="text"
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    placeholder={pt.ultimate.boardNewPlaceholder}
                    autoFocus
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      className="flex-1 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-medium cursor-pointer"
                    >
                      {pt.ultimate.boardCreateBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewBoardOpen(false);
                        setNewBoardName('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] text-xs text-[#475569] dark:text-[#94A3B8] cursor-pointer"
                    >
                      {dict.common.cancel}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setNewBoardOpen(true)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pt.ultimate.boardNewBtn}</span>
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Right Main: Filter Bar + Cards */}
        <div className="lg:col-span-9 space-y-4">
          {/* Search filter */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pt.ultimate.boardSearchPlaceholder}
              aria-label={pt.ultimate.boardSearchPlaceholder}
              className="w-full pl-10 pr-9 h-11 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={dict.common.clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mixed Collection THIEPN Apps Panel for Custom Boards */}
          {selectedCustomBoard && (
            <div className="rounded-2xl border border-[#DCE6F7] dark:border-[#24324A] bg-[#F8FAFF] dark:bg-[#141B29] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {ct.launchpad.mixedAppsLabel} · {selectedCustomBoard.name}
                </div>
                <button
                  type="button"
                  onClick={() => setLinkingAppsOpen((p) => !p)}
                  className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {ct.launchpad.toggleAppInBoard}
                </button>
              </div>

              {linkingAppsOpen && (
                <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22]">
                  {allApps.map((app) => {
                    const linked = (selectedCustomBoard.appIds ?? []).includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        aria-pressed={linked}
                        onClick={() => toggleAppInBoard(selectedCustomBoard.id, app.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          linked
                            ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                            : 'border-[#E2E6ED] dark:border-[#262F3D] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]'
                        }`}
                      >
                        <AppIcon name={app.iconName} className="w-3.5 h-3.5" />
                        <span>{app.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {linkedBoardApps.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {linkedBoardApps.map((app) => (
                    <a
                      key={app.id}
                      href={app.url}
                      target={openTarget}
                      rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                      onClick={() => launchApp(app)}
                      className="group flex items-center gap-2.5 p-2.5 rounded-xl border border-[#DCE6F7] dark:border-[#24324A] bg-white dark:bg-[#161B22] hover:border-[#2563EB] transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA] shrink-0">
                        <AppIcon name={app.iconName} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] truncate">
                          {app.name}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                          {pickText(app.shortDescription, locale)}
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Decoupled Read Later Queue View inside Boards */}
          {selectedBoard === 'read_later' ? (
            <div className="rounded-2xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6ED] dark:border-[#262F3D]">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {ct.launchpad.readLaterBoard}
                  </h2>
                </div>
                {readLaterItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearReadLater}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{pt.ultimate.savedClearAll}</span>
                  </button>
                )}
              </div>

              <form
                onSubmit={handleQuickAddReadLater}
                className="flex flex-col sm:flex-row gap-2 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] p-3"
              >
                <input
                  type="text"
                  value={readLaterUrl}
                  onChange={(e) => {
                    setReadLaterUrl(e.target.value);
                    if (readLaterError) setReadLaterError(false);
                  }}
                  placeholder={ct.boards.readLaterQuickAddPlaceholder}
                  aria-label={ct.boards.readLaterQuickAddPlaceholder}
                  className={`w-full sm:flex-1 min-w-0 shrink-0 sm:shrink px-3 h-9 rounded-lg border bg-white dark:bg-[#161B22] text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9] ${
                    readLaterError
                      ? 'border-[#DC2626]'
                      : 'border-[#E2E6ED] dark:border-[#262F3D]'
                  }`}
                />
                <input
                  type="text"
                  value={readLaterTitle}
                  onChange={(e) => setReadLaterTitle(e.target.value)}
                  placeholder={ct.boards.readLaterTitlePlaceholder}
                  aria-label={ct.boards.readLaterTitlePlaceholder}
                  className="sm:w-44 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-3.5 h-9 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{ct.boards.readLaterAddBtn}</span>
                </button>
              </form>
              {readLaterError && (
                <p className="text-xs text-[#DC2626] dark:text-[#F87171]">
                  {ct.boards.readLaterInvalidUrl}
                </p>
              )}

              {filteredReadLater.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Bookmark className="w-5 h-5 mx-auto text-[#94A3B8]" aria-hidden="true" />
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-sm mx-auto">
                    {pt.ultimate.savedEmpty}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6ED] dark:divide-[#262F3D]">
                  {filteredReadLater.map((item) => (
                    <li
                      key={item.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <a
                        href={item.url}
                        target={openTarget}
                        rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                        onClick={() => launchExternalUrl(item.title, item.url, 'resource_open')}
                        className="group flex-1 min-w-0 space-y-1"
                      >
                        <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                          {item.source}
                        </div>
                        <div className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] line-clamp-2">
                          {item.title}
                        </div>
                        {item.summary && (
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-1">
                            {item.summary}
                          </p>
                        )}
                      </a>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openSiteModal({
                              prefill: {
                                name: item.title.slice(0, 60),
                                url: item.url,
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                          <span>{pt.websites.addSite}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeReadLater(item.id)}
                          aria-label={`${pt.ultimate.savedRemove}: ${item.title}`}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : sites.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  <span>{pt.ultimate.dockStarterLabel}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {pt.websites.emptyTitle}
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-xl">
                  {pt.websites.emptyBody}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['general', pt.ultimate.presetGeneral],
                    ['student', pt.ultimate.presetStudent],
                    ['developer', pt.ultimate.presetDeveloper],
                  ] as Array<[PortalStarterPresetId, string]>
                ).map(([pid, label]) => (
                  <button
                    key={pid} aria-pressed={activePreset === pid}
                    type="button"
                    onClick={() => setStarterPreset(pid)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      activePreset === pid
                        ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                        : 'border-[#E2E6ED] dark:border-[#262F3D] text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Cue name={pid} />{label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => adoptStarterSites(activePreset)}
                  className="px-4 py-1.5 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  {pt.ultimate.dockAdoptPreset} ({starterPreviewSites.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
                {starterPreviewSites.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117]"
                  >
                    <SiteFavicon url={s.url} name={s.name} badge={s.icon} size="md" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {s.name}
                        {s.searchBang && (
                          <span className="ml-1.5 font-mono text-[11px] font-normal text-[#2563EB] dark:text-[#60A5FA]">
                            @{s.searchBang.replace(/^@+/, '')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {s.description}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : filteredSites.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] p-10 text-center space-y-2">
              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                {dict.directory.emptyTitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedBoard('all');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                {dict.directory.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredSites.map((site) => {
                const hostname = site.url.replace(/^https?:\/\//, '').split('/')[0];
                return (
                  <article
                    key={site.id}
                    className="flex flex-col justify-between p-4 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] hover:border-[#2563EB]/50 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={site.url}
                          target={site.openInNewTab === false ? '_self' : openTarget}
                          rel={site.openInNewTab === false || openTarget === '_self' ? undefined : 'noopener noreferrer'}
                          onClick={() => recordSiteVisit(site)}
                          className="group flex items-center gap-3 min-w-0 flex-1"
                        >
                          <SiteFavicon url={site.url} name={site.name} color={site.iconColor} badge={site.icon} size="md" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate flex items-center gap-1">
                              <span className="truncate">{site.name}</span>
                              <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" aria-hidden="true" />
                            </div>
                            <div className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                              {hostname}
                            </div>
                          </div>
                        </a>

                        {site.searchBang && (
                          <span className="font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA] shrink-0">
                            @{site.searchBang.replace(/^@+/, '')}
                          </span>
                        )}
                      </div>

                      {site.description && (
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                          {site.description}
                        </p>
                      )}

                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {site.category ? pt.websites.categories[site.category] : pt.websites.categories.personal}
                        {(site.visitCount ?? 0) > 0 && (
                          <>
                            {' · '}
                            <span className="font-mono tabular-nums">{site.visitCount}×</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-[#E2E6ED] dark:border-[#262F3D] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSitePinned(site.id)}
                        className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                          site.pinned
                            ? 'text-[#2563EB] dark:text-[#60A5FA]'
                            : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {site.pinned ? pt.ultimate.pinnedToPortal : pt.ultimate.pinToPortal}
                        </span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleSiteFavorite(site.id)}
                          aria-label={pt.websites.favAction}
                          aria-pressed={Boolean(site.favorite)}
                          className={`p-1.5 rounded-md cursor-pointer ${
                            site.favorite
                              ? 'text-[#2563EB] dark:text-[#60A5FA]'
                              : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${site.favorite ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => openSiteModal({ editingSite: site })}
                          aria-label={pt.websites.editSite}
                          className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExternalSite(site.id)}
                          aria-label={dict.common.delete}
                          className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
