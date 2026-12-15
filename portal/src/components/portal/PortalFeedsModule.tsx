import { Cue } from '../Cue';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Plus,
  RefreshCw,
  Rss,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHub } from '../../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../../i18n/portalTranslations';
import type { PortalBriefTopic, PortalNewsTab } from '../../types/hub';
import {
  fetchCustomRssFeed,
  fetchRegionalNews,
  fetchWikipediaToday,
  getCachedCustomRss,
  getCachedFeed,
  type LiveFeedArticle,
} from '../../utils/liveFeeds';
import { getFaviconUrl } from '../../utils/presets';
import { buildMyBriefArticles } from '../../utils/brief';

interface FeedState {
  items: LiveFeedArticle[];
  fetchedAt: string | null;
  status: 'idle' | 'loading' | 'live' | 'cached' | 'unavailable';
  isFallback?: boolean;
}

const INITIAL_FEED: FeedState = { items: [], fetchedAt: null, status: 'idle', isFallback: false };

function formatShortTime(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatSavedDate(iso: string, localeTag: string): string {
  try {
    return new Intl.DateTimeFormat(localeTag, {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function formatRelativeAge(iso: string | undefined, localeTag: string): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 60) return '';
  const diffMin = Math.round(diffSec / 60);
  try {
    const rtf = new Intl.RelativeTimeFormat(localeTag, { style: 'narrow' });
    if (diffMin < 60) return rtf.format(-diffMin, 'minute');
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return rtf.format(-diffHr, 'hour');
    const diffDay = Math.round(diffHr / 24);
    if (diffDay <= 30) return rtf.format(-diffDay, 'day');
    return formatSavedDate(iso, localeTag);
  } catch {
    if (diffMin < 60) return `${diffMin}m`;
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h`;
    const diffDay = Math.round(diffHr / 24);
    return diffDay <= 30 ? `${diffDay}d` : '';
  }
}

function PublisherFavicon({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  const faviconUrl = getFaviconUrl(url);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!faviconUrl || failed) return null;
  return (
    <img
      key={faviconUrl}
      src={faviconUrl}
      alt=""
      width={14}
      height={14}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-3.5 h-3.5 rounded-[3px] object-contain shrink-0"
      aria-hidden="true"
    />
  );
}

function ArticleThumbnail({
  src,
  className,
}: {
  src?: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) return null;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[var(--hub-border)] bg-[var(--hub-surface-subtle)] ${className}`}
    >
      <img
        key={src}
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function PortalFeedsModule() {
  const {
    locale,
    isOnline,
    portalPrefs,
    updatePortalPrefs,
    togglePortalModule,
    addCustomFeed,
    removeCustomFeed,
    toggleReadLater,
    removeReadLater,
    clearReadLater,
    toggleBriefTopic,
    addMutedKeyword,
    removeMutedKeyword,
    launchExternalUrl,
    showToast,
  } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const localeTag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';

  const activeTab: PortalNewsTab = portalPrefs.activeNewsTab ?? 'brief';
  const isCompact = portalPrefs.newsCompact !== false;
  const briefTopics = useMemo<PortalBriefTopic[]>(
    () => (portalPrefs.briefTopics && portalPrefs.briefTopics.length > 0 ? portalPrefs.briefTopics : ['top', 'tech']),
    [portalPrefs.briefTopics]
  );
  const briefIncludeCustomRss = portalPrefs.briefIncludeCustomRss !== false;
  const mutedKeywords = useMemo(
    () => portalPrefs.mutedNewsKeywords ?? [],
    [portalPrefs.mutedNewsKeywords]
  );
  const [feedState, setFeedState] = useState<FeedState>(INITIAL_FEED);
  const [rssName, setRssName] = useState('');
  const [rssUrl, setRssUrl] = useState('');
  const [rssError, setRssError] = useState(false);
  const [tuneBriefOpen, setTuneBriefOpen] = useState(false);
  const [muteInput, setMuteInput] = useState('');
  const requestIdRef = useRef(0);

  const readLaterItems = portalPrefs.readLater ?? [];
  const savedUrlSet = useMemo(
    () => new Set(readLaterItems.map((item) => item.url)),
    [readLaterItems]
  );

  const loadTab = useCallback(
    async (tab: PortalNewsTab, forceRefresh = false) => {
      const reqId = ++requestIdRef.current;

      if (tab === 'saved') {
        return;
      }

      if (tab === 'brief') {
        const enabledFeeds = briefIncludeCustomRss
          ? (portalPrefs.customFeeds ?? []).filter((f) => f.enabled).slice(0, 4)
          : [];
        const cachedSources: LiveFeedArticle[][] = [];
        let latestCachedAt: string | null = null;
        for (const topic of briefTopics) {
          const c = getCachedFeed(topic, locale);
          if (c && c.items.length > 0) {
            cachedSources.push(c.items);
            latestCachedAt = c.fetchedAt;
          }
        }
        for (const f of enabledFeeds) {
          const c = getCachedCustomRss(f.url);
          if (c && c.items.length > 0) {
            cachedSources.push(c.items.slice(0, 4));
            latestCachedAt = latestCachedAt ?? c.fetchedAt;
          }
        }
        const cachedBlended = buildMyBriefArticles(cachedSources, [], 18).articles;
        if (cachedBlended.length > 0 && !forceRefresh) {
          setFeedState({
            items: cachedBlended,
            fetchedAt: latestCachedAt,
            status: 'cached',
            isFallback: false,
          });
        } else {
          setFeedState({
            items: cachedBlended,
            fetchedAt: latestCachedAt,
            status: 'loading',
            isFallback: false,
          });
        }

        if (!isOnline) {
          if (cachedBlended.length === 0) {
            setFeedState({ items: [], fetchedAt: null, status: 'unavailable', isFallback: false });
          }
          return;
        }

        const liveSources: LiveFeedArticle[][] = [];
        let latestAt: string | null = null;
        let anyLive = false;
        let anyFallback = false;

        await Promise.all([
          ...briefTopics.map(async (topic) => {
            try {
              const fresh = await fetchRegionalNews(topic, locale);
              if (fresh.items.length > 0) {
                liveSources.push(fresh.items);
                latestAt = fresh.fetchedAt;
                anyLive = true;
                if (fresh.isFallback) anyFallback = true;
              }
            } catch {
              const fallbackCache = getCachedFeed(topic, locale);
              if (fallbackCache && fallbackCache.items.length > 0) {
                liveSources.push(fallbackCache.items);
              }
            }
          }),
          ...enabledFeeds.map(async (f) => {
            try {
              const fresh = await fetchCustomRssFeed(f.url, f.name);
              if (fresh.items.length > 0) {
                liveSources.push(fresh.items.slice(0, 4));
                latestAt = latestAt ?? fresh.fetchedAt;
                anyLive = true;
              }
            } catch {
              const fallbackCache = getCachedCustomRss(f.url);
              if (fallbackCache && fallbackCache.items.length > 0) {
                liveSources.push(fallbackCache.items.slice(0, 4));
              }
            }
          }),
        ]);

        if (reqId !== requestIdRef.current) return;
        const blended = buildMyBriefArticles(liveSources, [], 18).articles;
        if (blended.length > 0) {
          setFeedState({
            items: blended,
            fetchedAt: latestAt ?? latestCachedAt,
            status: anyLive ? 'live' : 'cached',
            isFallback: anyFallback,
          });
        } else {
          setFeedState({ items: [], fetchedAt: null, status: 'unavailable', isFallback: false });
        }
        return;
      }

      if (tab === 'rss') {
        const feeds = (portalPrefs.customFeeds ?? []).filter((f) => f.enabled);
        if (feeds.length === 0) {
          setFeedState({ items: [], fetchedAt: null, status: 'idle', isFallback: false });
          return;
        }
        const cachedItems: LiveFeedArticle[] = [];
        let cachedAt: string | null = null;
        for (const f of feeds.slice(0, 6)) {
          const c = getCachedCustomRss(f.url);
          if (c) {
            cachedItems.push(...c.items.slice(0, 4));
            cachedAt = c.fetchedAt;
          }
        }
        if (cachedItems.length > 0 && !forceRefresh) {
          setFeedState({
            items: cachedItems.slice(0, 12),
            fetchedAt: cachedAt,
            status: 'cached',
            isFallback: false,
          });
        } else {
          setFeedState((prev) => ({ ...prev, status: 'loading', isFallback: false }));
        }

        if (!isOnline) {
          if (cachedItems.length === 0) {
            setFeedState({ items: [], fetchedAt: null, status: 'unavailable', isFallback: false });
          }
          return;
        }

        const collected: LiveFeedArticle[] = [];
        let latestAt: string | null = null;
        let anySuccess = false;
        await Promise.all(
          feeds.slice(0, 6).map(async (f) => {
            try {
              const res = await fetchCustomRssFeed(f.url, f.name);
              collected.push(...res.items.slice(0, 4));
              latestAt = res.fetchedAt;
              anySuccess = true;
            } catch {
              const fallbackCache = getCachedCustomRss(f.url);
              if (fallbackCache) {
                collected.push(...fallbackCache.items.slice(0, 3));
              }
            }
          })
        );
        if (reqId !== requestIdRef.current) return;
        if (anySuccess || collected.length > 0) {
          setFeedState({
            items: collected.slice(0, 12),
            fetchedAt: latestAt ?? cachedAt,
            status: anySuccess ? 'live' : 'cached',
            isFallback: false,
          });
        } else {
          setFeedState({ items: [], fetchedAt: null, status: 'unavailable', isFallback: false });
        }
        return;
      }

      const cached = getCachedFeed(tab, locale);
      if (cached && !forceRefresh) {
        setFeedState({
          items: cached.items,
          fetchedAt: cached.fetchedAt,
          status: 'cached',
          isFallback: false,
        });
      } else {
        setFeedState({
          items: cached?.items ?? [],
          fetchedAt: cached?.fetchedAt ?? null,
          status: 'loading',
          isFallback: false,
        });
      }

      if (!isOnline) {
        if (!cached) {
          setFeedState({ items: [], fetchedAt: null, status: 'unavailable', isFallback: false });
        }
        return;
      }

      try {
        if (tab === 'wikipedia') {
          const fresh = await fetchWikipediaToday(locale);
          if (reqId !== requestIdRef.current) return;
          setFeedState({
            items: fresh.items,
            fetchedAt: fresh.fetchedAt,
            status: 'live',
            isFallback: false,
          });
        } else {
          const fresh = await fetchRegionalNews(tab, locale);
          if (reqId !== requestIdRef.current) return;
          setFeedState({
            items: fresh.items,
            fetchedAt: fresh.fetchedAt,
            status: 'live',
            isFallback: fresh.isFallback,
          });
        }
      } catch {
        if (reqId !== requestIdRef.current) return;
        if (cached) {
          setFeedState({
            items: cached.items,
            fetchedAt: cached.fetchedAt,
            status: 'cached',
            isFallback: false,
          });
        } else {
          setFeedState({ items: [], fetchedAt: null, status: 'unavailable', isFallback: false });
        }
      }
    },
    [isOnline, locale, portalPrefs.customFeeds, briefTopics, briefIncludeCustomRss]
  );

  useEffect(() => {
    void loadTab(activeTab, false);
  }, [activeTab, loadTab]);

  const handleAddRss = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = addCustomFeed(rssName, rssUrl);
    if (!ok) {
      setRssError(true);
      return;
    }
    setRssName('');
    setRssUrl('');
    setRssError(false);
  };

  const handleBookmarkClick = (article: LiveFeedArticle) => {
    const added = toggleReadLater({
      title: article.title,
      url: article.url,
      source: article.source,
      summary: article.summary,
      imageUrl: article.imageUrl,
    });
    showToast(added ? pt.ultimate.savedForLater : pt.ultimate.savedRemove);
  };

  const handleAddMuteKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = muteInput.trim();
    if (!trimmed) return;
    addMutedKeyword(trimmed);
    setMuteInput('');
  };

  const tabs: Array<{ id: PortalNewsTab; label: string }> = [
    { id: 'brief', label: ct.news.briefTab },
    { id: 'top', label: pt.ultimate.topNewsTab },
    { id: 'tech', label: pt.feeds.tabTech },
    { id: 'science', label: pt.feeds.tabScience },
    { id: 'wikipedia', label: pt.feeds.tabWikipedia },
    { id: 'rss', label: pt.feeds.tabRss },
    { id: 'saved', label: pt.ultimate.savedTab },
  ];

  const briefTopicOptions: Array<{ id: PortalBriefTopic; label: string }> = [
    { id: 'top', label: pt.ultimate.topNewsTab },
    { id: 'tech', label: pt.feeds.tabTech },
    { id: 'science', label: pt.feeds.tabScience },
  ];

  const visibleBriefResult = useMemo(() => {
    if (activeTab !== 'brief' || mutedKeywords.length === 0) {
      return { items: feedState.items, filteredCount: 0 };
    }
    const res = buildMyBriefArticles([feedState.items], mutedKeywords, 16);
    return { items: res.articles, filteredCount: res.filteredCount };
  }, [activeTab, feedState.items, mutedKeywords]);

  const displayedItems = visibleBriefResult.items;
  const mutedFilteredCount = visibleBriefResult.filteredCount;

  const openTarget = portalPrefs.openLinksInNewTab ? '_blank' : '_self';
  const leadStory = displayedItems[0];
  const secondaryStories = isCompact ? [] : displayedItems.slice(1, 3);
  const streamStories = isCompact
    ? displayedItems.slice(1, 4)
    : displayedItems.slice(3, 10);
  const hasMoreStories = displayedItems.length > 4;

  return (
    <section
      aria-labelledby="portal-feeds-heading"
      className="rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] p-5 sm:p-6 space-y-4"
    >
      {/* Editorial Header + Tabs */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h2
              id="portal-feeds-heading"
              className="font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <Cue name="feeds" tile />{pt.feeds.title}
            </h2>
            {activeTab !== 'saved' && feedState.fetchedAt && (
              <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {feedState.status === 'live' ? pt.feeds.liveLabel : pt.feeds.cachedLabel} ·{' '}
                {formatShortTime(feedState.fetchedAt)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 max-w-full">
            {activeTab === 'saved' ? (
              readLaterItems.length > 0 && (
                <button
                  type="button"
                  onClick={clearReadLater}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[var(--hub-bg)] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pt.ultimate.savedClearAll}</span>
                </button>
              )
            ) : (
              <>
                {activeTab === 'brief' && (
                  <button
                    type="button"
                    onClick={() => setTuneBriefOpen((p) => !p)}
                    aria-expanded={tuneBriefOpen}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      tuneBriefOpen
                        ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[var(--hub-bg)]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{ct.news.briefTune}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadTab(activeTab, true)}
                  aria-label={pt.feeds.refresh}
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[var(--hub-bg)] transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${feedState.status === 'loading' ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{pt.feeds.refresh}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => updatePortalPrefs({ newsCompact: !isCompact })}
              aria-pressed={!isCompact}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[var(--hub-bg)] transition-colors cursor-pointer"
            >
              {isCompact ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{ct.news.expandDigest}</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{ct.news.collapseDigest}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => togglePortalModule('feeds')}
              title={ct.news.hideNews}
              aria-label={ct.news.hideNews}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[var(--hub-bg)] transition-colors cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={pt.feeds.title}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--hub-border)] overflow-x-auto no-scrollbar pr-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const count =
              tab.id === 'rss'
                ? portalPrefs.customFeeds?.length ?? 0
                : tab.id === 'saved'
                ? readLaterItems.length
                : 0;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updatePortalPrefs({ activeNewsTab: tab.id })}
                className={`pb-2.5 pt-0.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'border-[#2563EB] dark:border-[#3B82F6] text-[#2563EB] dark:text-[#60A5FA]'
                    : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Cue name={tab.id} />{tab.label}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved / Read Later Queue Tab */}
      {activeTab === 'saved' ? (
        readLaterItems.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Bookmark className="w-5 h-5 mx-auto text-[#94A3B8]" aria-hidden="true" />
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-sm mx-auto">
              {pt.ultimate.savedEmpty}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--hub-border)]">
            {readLaterItems.map((item) => (
              <li
                key={item.id}
                className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <a
                  href={item.url}
                  target={openTarget}
                  rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                  onClick={() => launchExternalUrl(item.title, item.url, 'resource_open')}
                  className="group flex items-start gap-3 flex-1 min-w-0"
                >
                  {item.imageUrl && (
                    <ArticleThumbnail
                      src={item.imageUrl}
                      className="w-20 h-14 shrink-0 hidden sm:block"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      <PublisherFavicon url={item.url} />
                      <span className="truncate">{item.source}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatSavedDate(item.savedAt, localeTag)}</span>
                    </div>
                    <h3 className="font-display text-sm font-semibold leading-snug text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] line-clamp-2">
                      {item.title}
                    </h3>
                    {item.summary && (
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-1">
                        {item.summary}
                      </p>
                    )}
                  </div>
                </a>

                <div className="flex flex-wrap items-center gap-1 max-w-full">
                  <a
                    href={item.url}
                    target={openTarget}
                    rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                    onClick={() => launchExternalUrl(item.title, item.url, 'resource_open')}
                    aria-label={item.title}
                    className="p-1.5 rounded-lg text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA]"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => removeReadLater(item.id)}
                    aria-label={`${pt.ultimate.savedRemove}: ${item.title}`}
                    title={pt.ultimate.savedRemove}
                    className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          {/* Tune My Brief Inline Controls */}
          {activeTab === 'brief' && tuneBriefOpen && (
            <div className="space-y-3 rounded-xl bg-[var(--hub-bg)] border border-[var(--hub-border)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  {ct.news.briefTopicsLabel}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {briefTopicOptions.map((topic) => {
                    const selected = briefTopics.includes(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleBriefTopic(topic.id)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                            : 'border-[var(--hub-border)] bg-[var(--hub-surface)] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]'
                        }`}
                      >
                        {topic.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
                <span>{ct.news.briefIncludeRss}</span>
                <input
                  type="checkbox"
                  checked={briefIncludeCustomRss}
                  onChange={(e) => updatePortalPrefs({ briefIncludeCustomRss: e.target.checked })}
                  className="w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
                />
              </label>

              <div className="space-y-2 pt-1 border-t border-[var(--hub-border)]">
                <form onSubmit={handleAddMuteKeyword} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={muteInput}
                    onChange={(e) => setMuteInput(e.target.value)}
                    placeholder={ct.news.mutePlaceholder}
                    aria-label={ct.news.muteKeywordsLabel}
                    className="flex-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 min-h-[34px] rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)] hover:border-[#2563EB] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                  >
                    {ct.news.muteAddBtn}
                  </button>
                </form>

                {mutedKeywords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {mutedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--hub-border)] bg-[var(--hub-surface)] text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]"
                      >
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => removeMutedKeyword(kw)}
                          aria-label={`${ct.news.removeMutedKeyword}: ${kw}`}
                          className="text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'brief' && mutedFilteredCount > 0 && (
            <p className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {mutedFilteredCount} {ct.news.filteredHiddenSuffix}
            </p>
          )}

          {/* Custom RSS Management Bar */}
          {activeTab === 'rss' && (
            <div className="space-y-3 rounded-xl bg-[var(--hub-bg)] border border-[var(--hub-border)] p-3.5">
              <form onSubmit={handleAddRss} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={rssName}
                  onChange={(e) => setRssName(e.target.value)}
                  placeholder={pt.feeds.rssAddNamePlaceholder}
                  className="sm:w-40 px-3 py-2 min-h-[38px] rounded-lg border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <input
                  type="text"
                  value={rssUrl}
                  onChange={(e) => {
                    setRssUrl(e.target.value);
                    if (rssError) setRssError(false);
                  }}
                  placeholder={pt.feeds.rssAddUrlPlaceholder}
                  className={`flex-1 px-3 py-2 min-h-[38px] rounded-lg border bg-[var(--hub-surface)] text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9] ${
                    rssError
                      ? 'border-[#DC2626]'
                      : 'border-[var(--hub-border)]'
                  }`}
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pt.feeds.rssAddBtn}</span>
                </button>
              </form>

              {(portalPrefs.customFeeds?.length ?? 0) > 0 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {portalPrefs.customFeeds.map((f) => (
                    <div
                      key={f.id}
                      className="inline-flex items-center gap-1.5 text-xs"
                    >
                      <Rss className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                      <a
                        href={f.url}
                        target={openTarget}
                        rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                        className="text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#2563EB] dark:hover:text-[#60A5FA] font-medium"
                      >
                        {f.name}
                      </a>
                      <button
                        type="button"
                        onClick={() => removeCustomFeed(f.id)}
                        aria-label={`${pt.feeds.rssRemove}: ${f.name}`}
                        className="text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {pt.ultimate.rssProxyHint}
              </p>
            </div>
          )}

          {!isOnline && (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{pt.feeds.offlineNotice}</p>
          )}
          {isOnline && feedState.isFallback && activeTab !== 'rss' && activeTab !== 'wikipedia' && (
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] px-2.5 py-1.5 rounded-lg bg-[var(--hub-bg)] border border-[var(--hub-border)]">
              {ct.news.fallbackNotice}
            </p>
          )}

          {/* 3-Tier Editorial Feed Content */}
          {feedState.status === 'loading' && displayedItems.length === 0 ? (
            <div className="space-y-4 py-2" aria-busy="true" aria-label={pt.feeds.loading}>
              <span className="sr-only">{pt.feeds.loading}</span>
              <div className="space-y-2.5 animate-pulse">
                <div className="h-3 w-28 rounded bg-[var(--hub-surface-subtle)]" />
                <div className="h-5 w-11/12 rounded bg-[var(--hub-surface-subtle)]" />
                <div className="h-3.5 w-4/5 rounded bg-[var(--hub-surface-subtle)]" />
              </div>
              <div className="pt-3 border-t border-[var(--hub-border)] space-y-3 animate-pulse">
                <div className="h-4 w-full rounded bg-[var(--hub-surface-subtle)]" />
                <div className="h-4 w-5/6 rounded bg-[var(--hub-surface-subtle)]" />
                <div className="h-4 w-11/12 rounded bg-[var(--hub-surface-subtle)]" />
              </div>
            </div>
          ) : displayedItems.length === 0 ? (
            activeTab === 'brief' && mutedFilteredCount > 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-sm mx-auto">
                  {ct.news.allMutedNotice}
                </p>
                <button
                  type="button"
                  onClick={() => updatePortalPrefs({ mutedNewsKeywords: [] })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] hover:border-[#2563EB] text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
                >
                  {ct.news.resetMutedBtn}
                </button>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                {activeTab === 'rss' && (portalPrefs.customFeeds?.length ?? 0) === 0
                  ? pt.feeds.rssEmpty
                  : pt.feeds.unavailableNotice}
              </div>
            )
          ) : (
            <div className="space-y-5">
              {/* Tier 1: Lead Story with optional editorial lead image & 1-click Save */}
              {leadStory && (() => {
                const leadMeta = leadStory.meta || formatRelativeAge(leadStory.publishedAt, localeTag);
                return (
                <article className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA] tabular-nums min-w-0">
                      <PublisherFavicon url={leadStory.url} />
                      <span className="truncate">{leadStory.source}</span>
                      {leadMeta && <span className="shrink-0">· {leadMeta}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBookmarkClick(leadStory)}
                      aria-pressed={savedUrlSet.has(leadStory.url)}
                      aria-label={
                        savedUrlSet.has(leadStory.url)
                          ? pt.ultimate.savedForLater
                          : pt.ultimate.saveForLater
                      }
                      title={
                        savedUrlSet.has(leadStory.url)
                          ? pt.ultimate.savedForLater
                          : pt.ultimate.saveForLater
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                        savedUrlSet.has(leadStory.url)
                          ? 'text-[#2563EB] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B]'
                          : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {savedUrlSet.has(leadStory.url) ? (
                        <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">
                        {savedUrlSet.has(leadStory.url)
                          ? pt.ultimate.savedForLater
                          : pt.ultimate.saveForLater}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <a
                      href={leadStory.url}
                      target={openTarget}
                      rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                      onClick={() => launchExternalUrl(leadStory.title, leadStory.url, 'resource_open')}
                      className="group flex-1 min-w-0 space-y-2"
                    >
                      <h3 className="font-display text-lg sm:text-xl font-bold leading-snug text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors text-balance">
                        {leadStory.title}
                      </h3>
                      {leadStory.summary && (
                        <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed line-clamp-3 max-w-[66ch]">
                          {leadStory.summary}
                        </p>
                      )}
                    </a>

                    {leadStory.imageUrl && (
                      <a
                        href={leadStory.url}
                        target={openTarget}
                        rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                        onClick={() => launchExternalUrl(leadStory.title, leadStory.url, 'resource_open')}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="shrink-0 w-full sm:w-[216px]"
                      >
                        <ArticleThumbnail
                          src={leadStory.imageUrl}
                          className="aspect-[16/10] w-full"
                        />
                      </a>
                    )}
                  </div>
                </article>
                );
              })()}

              {/* Tier 2: Secondary 2-Column Editorial Stories */}
              {secondaryStories.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[var(--hub-border)]">
                  {secondaryStories.map((item) => {
                    const isSaved = savedUrlSet.has(item.url);
                    const itemMeta = item.meta || formatRelativeAge(item.publishedAt, localeTag);
                    return (
                      <article key={item.id} className="space-y-2">
                        {item.imageUrl && (
                          <a
                            href={item.url}
                            target={openTarget}
                            rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                            onClick={() => launchExternalUrl(item.title, item.url, 'resource_open')}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="block"
                          >
                            <ArticleThumbnail
                              src={item.imageUrl}
                              className="aspect-[16/9] w-full"
                            />
                          </a>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums min-w-0">
                            <PublisherFavicon url={item.url} />
                            <span className="truncate">{item.source}</span>
                            {itemMeta && <span className="shrink-0">· {itemMeta}</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleBookmarkClick(item)}
                            aria-pressed={isSaved}
                            aria-label={isSaved ? pt.ultimate.savedForLater : pt.ultimate.saveForLater}
                            title={isSaved ? pt.ultimate.savedForLater : pt.ultimate.saveForLater}
                            className={`p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                              isSaved
                                ? 'text-[#2563EB] dark:text-[#60A5FA]'
                                : 'text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        <a
                          href={item.url}
                          target={openTarget}
                          rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                          onClick={() => launchExternalUrl(item.title, item.url, 'resource_open')}
                          className="group block space-y-1"
                        >
                          <h4 className="font-display text-[15px] font-semibold leading-snug text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] line-clamp-2 transition-colors">
                            {item.title}
                          </h4>
                          {item.summary && (
                            <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                              {item.summary}
                            </p>
                          )}
                        </a>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Tier 3: Compact Editorial Headline Stream */}
              {streamStories.length > 0 && (
                <ul className="pt-2 border-t border-[var(--hub-border)] divide-y divide-[var(--hub-border)]">
                  {streamStories.map((item) => {
                    const isSaved = savedUrlSet.has(item.url);
                    const itemMeta = item.meta || formatRelativeAge(item.publishedAt, localeTag);
                    return (
                      <li
                        key={item.id}
                        className="py-2.5 first:pt-2 last:pb-0 flex items-center justify-between gap-2"
                      >
                        <a
                          href={item.url}
                          target={openTarget}
                          rel={openTarget === '_blank' ? 'noopener noreferrer' : undefined}
                          onClick={() => launchExternalUrl(item.title, item.url, 'resource_open')}
                          className="group flex items-baseline justify-between gap-3 flex-1 min-w-0"
                        >
                          <span className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] line-clamp-1 transition-colors">
                            {item.title}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] shrink-0 tabular-nums">
                            <PublisherFavicon url={item.url} />
                            <span className="hidden sm:inline">{item.source}</span>
                            {itemMeta && (
                              <>
                                <span className="hidden sm:inline" aria-hidden="true">·</span>
                                <span>{itemMeta}</span>
                              </>
                            )}
                            <ArrowUpRight
                              className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:text-[#2563EB]"
                              aria-hidden="true"
                            />
                          </span>
                        </a>

                        <button
                          type="button"
                          onClick={() => handleBookmarkClick(item)}
                          aria-pressed={isSaved}
                          aria-label={isSaved ? pt.ultimate.savedForLater : pt.ultimate.saveForLater}
                          title={isSaved ? pt.ultimate.savedForLater : pt.ultimate.saveForLater}
                          className={`p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                            isSaved
                              ? 'text-[#2563EB] dark:text-[#60A5FA]'
                              : 'text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {hasMoreStories && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => updatePortalPrefs({ newsCompact: !isCompact })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    <span>{isCompact ? ct.news.expandDigest : ct.news.collapseDigest}</span>
                    {isCompact ? (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
