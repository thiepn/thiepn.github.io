import { Library, PenTool, Image, Wrench, Gamepad2, Play, Grid2x2, WifiOff, UserRoundMinus, ArrowUpRight, Check, Info, Pin, Search, Share2, Star, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useHub } from '../context/HubContext';
import { getPublicApps } from '../data/registry';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { CATEGORY_LABELS, pickText } from '../i18n/translations';
import type { AppCategory } from '../types/hub';
import { scoreFuzzyMatch } from '../utils/search';
import { AppIcon } from './AppIcon';

type SortMode = 'canonical' | 'alpha' | 'recent';

export function DirectoryView() {
  const {
    state,
    locale,
    dict,
    launchApp,
    setInspectedAppId,
    toggleFavorite,
    togglePinned,
    showToast,
  } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<AppCategory | 'all'>('all');
  const [noAccountOnly, setNoAccountOnly] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('canonical');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allApps = useMemo(() => getPublicApps(), []);
  const categories: Array<AppCategory | 'all'> = [
    'all',
    'writing',
    'visual',
    'utilities',
    'study',
    'media',
    'games',
  ];

  const lastLaunchMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const evt of state.activityHistory) {
      if (evt.appId && !map[evt.appId]) {
        map[evt.appId] = new Date(evt.timestamp).getTime();
      }
    }
    return map;
  }, [state.activityHistory]);

  const filteredApps = useMemo(() => {
    const q = query.trim();
    const list = allApps.filter((app) => {
      if (category !== 'all' && app.category !== category) return false;
      if (noAccountOnly && app.accountRequirement !== 'none') return false;
      if (offlineOnly && !app.offlineCapable) return false;
      if (favoritesOnly && !state.favoriteAppIds.includes(app.id)) return false;
      if (!q) return true;
      const haystacks = [
        app.name,
        app.id,
        app.subdomain,
        pickText(app.shortDescription, locale),
        pickText(app.extendedDescription, locale),
        pickText(CATEGORY_LABELS[app.category], locale),
        ...app.tags,
        ...app.supportedLanguages,
      ];
      return haystacks.some((h) => scoreFuzzyMatch(q, h) > 0);
    });

    if (sortMode === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === 'recent') {
      return [...list].sort((a, b) => (lastLaunchMap[b.id] ?? 0) - (lastLaunchMap[a.id] ?? 0) || a.order - b.order);
    }
    return [...list].sort((a, b) => a.order - b.order);
  }, [allApps, category, noAccountOnly, offlineOnly, favoritesOnly, query, locale, sortMode, lastLaunchMap, state.favoriteAppIds]);

  const hasActiveFilters = Boolean(query.trim() || category !== 'all' || noAccountOnly || offlineOnly || favoritesOnly);

  const resetAll = () => {
    setQuery('');
    setCategory('all');
    setNoAccountOnly(false);
    setOfflineOnly(false);
    setFavoritesOnly(false);
    setSortMode('canonical');
  };

  const handleShare = async (appId: string, name: string, url: string) => {
    const hubShare = `${window.location.origin}/apps/${appId}`;
    try {
      await navigator.clipboard.writeText(`${name} — ${url} (${hubShare})`);
    } catch {
      // Ignore clipboard unavailability
    }
    setCopiedId(appId);
    showToast(`${dict.directory.copied}: ${url}`);
    window.setTimeout(() => setCopiedId((curr) => (curr === appId ? null : curr)), 2000);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E2E6ED] dark:border-[#262F3D]">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {pt.ultimate.suiteTitle}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            {pt.ultimate.suiteSubtitle}
          </p>
        </div>
        <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          {filteredApps.length} / {allApps.length} {dict.directory.resultsCount}
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="directory-search" className="sr-only">
              {dict.directory.searchPlaceholder}
            </label>
            <Search
              className="w-4 h-4 text-[#526071] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="directory-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.directory.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2.5 min-h-[44px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-sm text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#526071] dark:placeholder:text-[#94A3B8]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={dict.common.clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNoAccountOnly((v) => !v)}
              aria-pressed={noAccountOnly}
              className={`px-3.5 py-2.5 min-h-[44px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                noAccountOnly
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#60A5FA] dark:text-[#60A5FA]'
                  : 'border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <UserRoundMinus size={15} className="inline mr-1.5" aria-hidden="true" />{dict.directory.filterNoAccount}
            </button>
            <button
              type="button"
              onClick={() => setOfflineOnly((v) => !v)}
              aria-pressed={offlineOnly}
              className={`px-3.5 py-2.5 min-h-[44px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                offlineOnly
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#60A5FA] dark:text-[#60A5FA]'
                  : 'border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <WifiOff size={15} className="inline mr-1.5" aria-hidden="true" />{dict.directory.filterOfflineOnly}
            </button>
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              aria-pressed={favoritesOnly}
              className={`px-3.5 py-2.5 min-h-[44px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                favoritesOnly
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#60A5FA] dark:text-[#60A5FA]'
                  : 'border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Star size={15} className="inline mr-1.5" aria-hidden="true" />{dict.directory.filterFavorites}
            </button>

            <label htmlFor="directory-sort" className="sr-only">
              Sort applications
            </label>
            <select
              id="directory-sort"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="px-3 py-2.5 min-h-[44px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
            >
              <option value="canonical">{dict.directory.sortCanonical}</option>
              <option value="alpha">{dict.directory.sortAlpha}</option>
              <option value="recent">{dict.directory.sortRecent}</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap pb-1" role="group" aria-label="Filter by category">
          {categories.map((cat) => {
            const active = category === cat;
            const Icon = {all:Grid2x2, writing:PenTool, visual:Image, utilities:Wrench, study:Library, media:Play, games:Gamepad2}[cat];
            const label =
              cat === 'all' ? dict.directory.allCategories : pickText(CATEGORY_LABELS[cat], locale);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={active}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-white dark:bg-[#F1F5F9] dark:text-[#0B0E14]'
                    : 'bg-[#F1F3F6] dark:bg-[#181E2B] text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Icon className="inline mr-1.5" size={15} aria-hidden="true" />{label}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto px-3 py-2 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {dict.directory.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Results Grid or Empty State */}
      {filteredApps.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
            {dict.directory.emptyTitle}
          </h2>
          <p className="text-sm text-[#526071] dark:text-[#94A3B8] max-w-md mx-auto">
            {dict.directory.emptyBody}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center px-4 py-2.5 min-h-[40px] rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] cursor-pointer"
          >
            {dict.directory.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredApps.map((app) => {
            const isFav = state.favoriteAppIds.includes(app.id);
            const isPinned = state.pinnedAppIds.includes(app.id);
            const accountLabel =
              app.accountRequirement === 'none'
                ? dict.directory.noAccountNeeded
                : app.accountRequirement === 'optional'
                  ? dict.directory.optionalAccount
                  : dict.directory.accountRequired;

            return (
              <article
                key={app.id}
                className="flex flex-col justify-between p-5 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] hover:border-[#1D4ED8]/45 dark:hover:border-[#3B82F6]/50 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div data-category={app.category} className="app-mark w-10 h-10 rounded-lg bg-[#F8F9FB] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] flex items-center justify-center text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                        <AppIcon name={app.iconName} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                          {app.name}
                        </h2>
                        <div className="font-mono text-[11px] text-[#526071] dark:text-[#94A3B8] truncate">
                          {app.subdomain}.thiepn.dev
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#526071] dark:text-[#94A3B8] tabular-nums shrink-0">
                      {String(app.order).padStart(2, '0')}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#526071] dark:text-[#94A3B8]">
                    {pickText(app.shortDescription, locale)}
                  </p>

                  {/* Unboxed zero-pill metadata */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#526071] dark:text-[#94A3B8]">
                    <span>{pickText(CATEGORY_LABELS[app.category], locale)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{accountLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{app.offlineCapable ? dict.directory.offlineReady : dict.directory.onlineOnly}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                  <div className="flex items-center gap-2">
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => launchApp(app)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <span>{dict.directory.launch}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setInspectedAppId(app.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{dict.directory.details}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePinned(app.id)}
                      aria-label={`${isPinned ? dict.directory.unpin : dict.directory.pin} ${app.name}`}
                      aria-pressed={isPinned}
                      className={`w-9 h-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                        isPinned
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA] bg-[#1D4ED8]/10'
                          : 'text-[#526071] dark:text-[#94A3B8] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(app.id)}
                      aria-label={`${isFav ? dict.directory.unfavorite : dict.directory.favorite} ${app.name}`}
                      aria-pressed={isFav}
                      className={`w-9 h-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                        isFav
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA] bg-[#1D4ED8]/10'
                          : 'text-[#526071] dark:text-[#94A3B8] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(app.id, app.name, app.url)}
                      aria-label={`${dict.directory.share} ${app.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#526071] dark:text-[#94A3B8] hover:bg-[#F1F3F6] dark:hover:bg-[#181E2B] transition-colors cursor-pointer"
                    >
                      {copiedId === app.id ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
