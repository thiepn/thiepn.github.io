import { CURATED_FEEDS } from './approvedFeeds.ts';
import { readResponseTextWithLimit } from './rssProxyGuard.ts';
const useProxy = import.meta.env?.DEV || import.meta.env?.VITE_RSS_PROXY === 'true';
import type { Locale, PortalWeatherLocation } from '../types/hub';

import { LIVE_CACHE_KEY } from './browserStorage';

export interface LiveWeatherData {
  locationName: string;
  country?: string;
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeedKmh: number;
  unit: 'c' | 'f';
  daily: Array<{
    date: string;
    weatherCode: number;
    tempMax: number;
    tempMin: number;
  }>;
  fetchedAt: string;
}

export interface LiveFeedArticle {
  id: string;
  title: string;
  url: string;
  source: string;
  summary?: string;
  imageUrl?: string;
  publishedAt?: string;
  meta?: string;
}

export interface ExchangeRatesData {
  base: string;
  date: string;
  rates: Record<string, number>;
  fetchedAt: string;
}

interface LiveCacheStore {
  weather?: Record<string, LiveWeatherData>;
  top?: Record<string, { items: LiveFeedArticle[]; fetchedAt: string }>;
  tech?: Record<string, { items: LiveFeedArticle[]; fetchedAt: string }>;
  science?: Record<string, { items: LiveFeedArticle[]; fetchedAt: string }>;
  wikipedia?: Record<string, { items: LiveFeedArticle[]; fetchedAt: string }>;
  rss?: Record<string, { items: LiveFeedArticle[]; fetchedAt: string }>;
  rates?: Record<string, ExchangeRatesData>;
}

function readCache(): LiveCacheStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LIVE_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LiveCacheStore;
  } catch {
    return {};
  }
}

function writeCache(updater: (prev: LiveCacheStore) => LiveCacheStore): void {
  if (typeof window === 'undefined') return;
  try {
    const next = updater(readCache());
    const value = JSON.stringify(next);
    // Keep disposable responses from crowding out documents and preferences.
    if (value.length <= 128 * 1024) window.localStorage.setItem(LIVE_CACHE_KEY, value);
  } catch {
    // Cache is strictly non-essential; ignore quota errors
  }
}

export function getCachedWeather(loc: PortalWeatherLocation, unit: 'c' | 'f'): LiveWeatherData | null {
  const key = `${loc.latitude.toFixed(2)},${loc.longitude.toFixed(2)}:${unit}`;
  return readCache().weather?.[key] ?? null;
}

export function getCachedFeed(
  tab: 'top' | 'tech' | 'science' | 'wikipedia',
  locale: Locale
): { items: LiveFeedArticle[]; fetchedAt: string } | null {
  const cache = readCache();
  if (tab === 'top') return cache.top?.[locale] ?? null;
  if (tab === 'tech') return cache.tech?.[locale] ?? null;
  if (tab === 'science') return cache.science?.[locale] ?? null;
  return cache.wikipedia?.[locale] ?? null;
}

export function getCachedCustomRss(feedUrl: string): { items: LiveFeedArticle[]; fetchedAt: string } | null {
  return readCache().rss?.[feedUrl] ?? null;
}

export function getCachedRates(base: string): ExchangeRatesData | null {
  return readCache().rates?.[base] ?? null;
}

/**
 * Localized human descriptions for Open-Meteo WMO weather codes.
 */
export function describeWmoCode(code: number, locale: Locale): string {
  const table: Record<string, { en: string; de: string; ko: string }> = {
    clear: { en: 'Clear sky', de: 'Klarer Himmel', ko: '맑음' },
    partly: { en: 'Partly cloudy', de: 'Teilweise bewölkt', ko: '구름 조금' },
    overcast: { en: 'Overcast', de: 'Bedeckt', ko: '흐림' },
    fog: { en: 'Foggy', de: 'Neblig', ko: '안개' },
    drizzle: { en: 'Light drizzle', de: 'Nieselregen', ko: '이슬비' },
    rain: { en: 'Rain', de: 'Regen', ko: '비' },
    snow: { en: 'Snow', de: 'Schnee', ko: '눈' },
    showers: { en: 'Showers', de: 'Schauer', ko: '소나기' },
    storm: { en: 'Thunderstorm', de: 'Gewitter', ko: '뇌우' },
  };
  let key = 'partly';
  if (code === 0) key = 'clear';
  else if (code === 1 || code === 2) key = 'partly';
  else if (code === 3) key = 'overcast';
  else if (code === 45 || code === 48) key = 'fog';
  else if (code >= 51 && code <= 57) key = 'drizzle';
  else if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) key = code >= 80 ? 'showers' : 'rain';
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86) key = 'snow';
  else if (code >= 95) key = 'storm';
  return table[key][locale];
}

export const PRESET_CITIES: readonly PortalWeatherLocation[] = [
  { name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405 },
  { name: 'Seoul', country: 'South Korea', latitude: 37.5665, longitude: 126.978 },
  { name: 'Munich', country: 'Germany', latitude: 48.1351, longitude: 11.582 },
  { name: 'London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 },
  { name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006 },
  { name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 },
];

async function fetchWithTimeout(url: string, timeoutMs = 6500): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function fetchLiveWeather(
  loc: PortalWeatherLocation,
  unit: 'c' | 'f'
): Promise<LiveWeatherData> {
  const tempUnit = unit === 'f' ? 'fahrenheit' : 'celsius';
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    String(loc.latitude)
  )}&longitude=${encodeURIComponent(
    String(loc.longitude)
  )}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=4&temperature_unit=${tempUnit}&timezone=auto`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Weather HTTP ${res.status}`);
  const data = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      apparent_temperature?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
    };
  };

  if (!data.current || typeof data.current.temperature_2m !== 'number') {
    throw new Error('Malformed weather response');
  }

  const dailyTimes = data.daily?.time ?? [];
  const daily = dailyTimes.slice(0, 4).map((date, idx) => ({
    date,
    weatherCode: data.daily?.weather_code?.[idx] ?? 0,
    tempMax: Math.round(data.daily?.temperature_2m_max?.[idx] ?? data.current!.temperature_2m!),
    tempMin: Math.round(data.daily?.temperature_2m_min?.[idx] ?? data.current!.temperature_2m!),
  }));

  const payload: LiveWeatherData = {
    locationName: loc.name,
    country: loc.country,
    temperature: Math.round(data.current.temperature_2m),
    apparentTemperature: Math.round(data.current.apparent_temperature ?? data.current.temperature_2m),
    weatherCode: data.current.weather_code ?? 0,
    windSpeedKmh: Math.round(data.current.wind_speed_10m ?? 0),
    unit,
    daily,
    fetchedAt: new Date().toISOString(),
  };

  const key = `${loc.latitude.toFixed(2)},${loc.longitude.toFixed(2)}:${unit}`;
  writeCache((prev) => ({
    ...prev,
    weather: { ...(prev.weather ?? {}), [key]: payload },
  }));
  return payload;
}

export async function searchWeatherCities(query: string): Promise<PortalWeatherLocation[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    q
  )}&count=5&language=en&format=json`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
  };
  return (data.results ?? []).map((r) => ({
    name: r.name,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

export async function fetchTechHeadlines(): Promise<{ items: LiveFeedArticle[]; fetchedAt: string }> {
  const res = await fetchWithTimeout(
    'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8'
  );
  if (!res.ok) throw new Error(`HN HTTP ${res.status}`);
  const data = (await res.json()) as {
    hits?: Array<{
      objectID: string;
      title?: string;
      url?: string;
      points?: number;
      num_comments?: number;
      created_at?: string;
    }>;
  };
  const items: LiveFeedArticle[] = (data.hits ?? [])
    .filter((h) => Boolean(h.title))
    .map((h) => {
      const targetUrl = h.url && /^https?:\/\//i.test(h.url)
        ? h.url
        : `https://news.ycombinator.com/item?id=${h.objectID}`;
      let host = 'news.ycombinator.com';
      try {
        host = new URL(targetUrl).hostname.replace(/^www\./, '');
      } catch {
        // fallback
      }
      return {
        id: `hn_${h.objectID}`,
        title: h.title!,
        url: targetUrl,
        source: host,
        publishedAt: h.created_at,
        meta: typeof h.points === 'number' ? `${h.points} pts` : undefined,
      };
    });
  const result = { items, fetchedAt: new Date().toISOString() };
  writeCache((prev) => ({
    ...prev,
    tech: { ...(prev.tech ?? {}), en: result },
  }));
  return result;
}

export async function fetchScienceHeadlines(): Promise<{ items: LiveFeedArticle[]; fetchedAt: string }> {
  const res = await fetchWithTimeout(
    'https://api.spaceflightnewsapi.net/v4/articles/?limit=8'
  );
  if (!res.ok) throw new Error(`Science API HTTP ${res.status}`);
  const data = (await res.json()) as {
    results?: Array<{
      id: number;
      title: string;
      url: string;
      news_site: string;
      image_url?: string;
      summary?: string;
      published_at?: string;
    }>;
  };
  const items: LiveFeedArticle[] = (data.results ?? [])
    .filter((a) => Boolean(a.title && a.url && /^https?:\/\//i.test(a.url)))
    .map((a) => ({
      id: `sci_${a.id}`,
      title: a.title,
      url: a.url,
      source: a.news_site || 'Science',
      summary: a.summary?.slice(0, 140),
      imageUrl: a.image_url && /^https:\/\//i.test(a.image_url) ? a.image_url : undefined,
      publishedAt: a.published_at,
    }));
  const result = { items, fetchedAt: new Date().toISOString() };
  writeCache((prev) => ({
    ...prev,
    science: { ...(prev.science ?? {}), en: result },
  }));
  return result;
}

/**
 * Fetches localized EN / DE / KO news via the portable /api/rss proxy,
 * automatically falling back to direct CORS-open APIs when statically hosted or proxy-less.
 */
export async function fetchRegionalNews(
  category: 'top' | 'tech' | 'science',
  locale: Locale
): Promise<{ items: LiveFeedArticle[]; fetchedAt: string; viaProxy: boolean; isFallback: boolean }> {
  if (useProxy) try {
    const res = await fetchWithTimeout(
      `/api/rss?locale=${encodeURIComponent(locale)}&category=${encodeURIComponent(category)}`,
      5500
    );
    if (res.ok) {
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as { items?: LiveFeedArticle[]; fetchedAt?: string };
        if (Array.isArray(data.items) && data.items.length > 0) {
          const result = {
            items: data.items,
            fetchedAt: data.fetchedAt || new Date().toISOString(),
          };
          writeCache((prev) => ({
            ...prev,
            [category]: { ...(prev[category] ?? {}), [locale]: result },
          }));
          return { ...result, viaProxy: true, isFallback: false };
        }
      }
    }
  } catch {
    // Graceful static/offline fallback below
  }

  if (!useProxy) {
    const feeds = await Promise.allSettled(CURATED_FEEDS[locale][category].map(async feed =>
      readBrowserFeed(feed.url,feed.name)));
    const items = feeds.flatMap(result=>result.status==='fulfilled' ? result.value : []);
    if (items.length) {
      const result = {items,fetchedAt:new Date().toISOString()};
      writeCache(prev=>({...prev,[category]:{...prev[category],[locale]:result}}));
      return {...result,viaProxy:false,isFallback:false};
    }
  }
  // Fallback to direct CORS-open public APIs (do not overwrite regional 'top' cache with fallback items)
  if (category === 'tech') {
    const res = await fetchTechHeadlines();
    return { ...res, viaProxy: false, isFallback: true };
  }
  if (category === 'science') {
    const res = await fetchScienceHeadlines();
    return { ...res, viaProxy: false, isFallback: true };
  }
  try {
    const wiki = await fetchWikipediaToday(locale);
    if (wiki.items.length > 0) {
      return { ...wiki, viaProxy: false, isFallback: true };
    }
  } catch {
    // Continue to tech fallback
  }
  const tech = await fetchTechHeadlines();
  return { ...tech, viaProxy: false, isFallback: true };
}

export async function fetchWikipediaToday(locale: Locale): Promise<{ items: LiveFeedArticle[]; fetchedAt: string }> {
  const lang = locale === 'de' ? 'de' : locale === 'ko' ? 'ko' : 'en';
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const url = `https://${lang}.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status}`);
  const data = (await res.json()) as {
    tfa?: {
      titles?: { normalized?: string };
      extract?: string;
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };
    mostread?: {
      articles?: Array<{
        pageid?: number;
        titles?: { normalized?: string };
        description?: string;
        views?: number;
        thumbnail?: { source?: string };
        content_urls?: { desktop?: { page?: string } };
      }>;
    };
  };

  const items: LiveFeedArticle[] = [];
  if (data.tfa?.titles?.normalized && data.tfa.content_urls?.desktop?.page) {
    const tfaImg = data.tfa.thumbnail?.source || data.tfa.originalimage?.source;
    items.push({
      id: `wiki_tfa_${lang}`,
      title: data.tfa.titles.normalized,
      url: data.tfa.content_urls.desktop.page,
      source: `${lang}.wikipedia.org`,
      summary: data.tfa.extract?.slice(0, 150),
      imageUrl: tfaImg && /^https:\/\//i.test(tfaImg) ? tfaImg : undefined,
      meta: 'Featured',
    });
  }
  for (const art of (data.mostread?.articles ?? []).slice(0, 7)) {
    const title = art.titles?.normalized;
    const pageUrl = art.content_urls?.desktop?.page;
    if (!title || !pageUrl || title.startsWith('Main Page') || title.startsWith('Hauptseite') || title.startsWith('위키백과')) {
      continue;
    }
    const thumb = art.thumbnail?.source;
    items.push({
      id: `wiki_${art.pageid ?? title}`,
      title,
      url: pageUrl,
      source: `${lang}.wikipedia.org`,
      summary: art.description,
      imageUrl: thumb && /^https:\/\//i.test(thumb) ? thumb : undefined,
      meta: typeof art.views === 'number' ? `${Math.round(art.views / 1000)}k` : undefined,
    });
  }

  const result = { items, fetchedAt: new Date().toISOString() };
  writeCache((prev) => ({
    ...prev,
    wikipedia: { ...(prev.wikipedia ?? {}), [locale]: result },
  }));
  return result;
}

/**
 * Pure XML parser for RSS 2.0 and Atom 1.0 feeds (safe, deterministic, works in browser & Node tests).
 */
export function parseRssOrAtomXml(xml: string, fallbackSource: string): LiveFeedArticle[] {
  const stripCdata = (s: string) =>
    s
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();

  const extractTag = (block: string, tag: string): string => {
    const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return m ? stripCdata(m[1]) : '';
  };

  const extractImageUrl = (block: string): string | undefined => {
    const patterns = [
      /<media:content[^>]+url=["'](https:\/\/[^"']+)["']/i,
      /<media:thumbnail[^>]+url=["'](https:\/\/[^"']+)["']/i,
      /<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["'](https:\/\/[^"']+)["']/i,
      /<enclosure[^>]+url=["'](https:\/\/[^"']+)["'][^>]+type=["']image\/[^"']+["']/i,
      /<img[^>]+src=["'](https:\/\/[^"']+)["']/i,
    ];
    for (const pattern of patterns) {
      const m = block.match(pattern);
      if (m && m[1]) {
        const clean = m[1].replace(/&amp;/g, '&').trim();
        if (/^https:\/\/[^\s"'<>]+$/i.test(clean) && !/1x1|pixel|spacer|tracker/i.test(clean)) {
          return clean;
        }
      }
    }
    return undefined;
  };

  const cleanSummary = (raw: string): string | undefined => {
    const trimmed = raw.trim();
    if (trimmed.length < 12 || /^[(\[\s\-–—·•.,:;]+$/.test(trimmed)) return undefined;
    return trimmed.slice(0, 140);
  };

  const items: LiveFeedArticle[] = [];
  const rssBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  if (rssBlocks.length > 0) {
    rssBlocks.slice(0, 10).forEach((block, idx) => {
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const pubDate = extractTag(block, 'pubDate');
      const desc = extractTag(block, 'description');
      const imageUrl = extractImageUrl(block);
      if (title && /^https?:\/\//i.test(link)) {
        items.push({
          id: `rss_${idx}_${title.slice(0, 16)}`,
          title,
          url: link,
          source: fallbackSource,
          summary: cleanSummary(desc),
          imageUrl,
          publishedAt: pubDate || undefined,
        });
      }
    });
    return items;
  }

  const atomBlocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  atomBlocks.slice(0, 10).forEach((block, idx) => {
    const title = extractTag(block, 'title');
    const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
    const link = hrefMatch ? hrefMatch[1].trim() : '';
    const updated = extractTag(block, 'updated') || extractTag(block, 'published');
    const summary = extractTag(block, 'summary');
    const imageUrl = extractImageUrl(block);
    if (title && /^https?:\/\//i.test(link)) {
      items.push({
        id: `atom_${idx}_${title.slice(0, 16)}`,
        title,
        url: link,
        source: fallbackSource,
        summary: cleanSummary(summary),
        imageUrl,
        publishedAt: updated || undefined,
      });
    }
  });
  return items;
}

export async function fetchCustomRssFeed(
  feedUrl: string,
  feedName: string
): Promise<{ items: LiveFeedArticle[]; fetchedAt: string }> {
  // 1. Try portable /api/rss/custom proxy first (bypasses browser CORS safely)
  if (useProxy) try {
    const proxyRes = await fetchWithTimeout(
      `/api/rss/custom?url=${encodeURIComponent(feedUrl)}&name=${encodeURIComponent(feedName)}`,
      5500
    );
    if (proxyRes.ok && (proxyRes.headers.get('content-type') ?? '').includes('application/json')) {
      const data = (await proxyRes.json()) as { items?: LiveFeedArticle[]; fetchedAt?: string };
      if (Array.isArray(data.items) && data.items.length > 0) {
        const result = { items: data.items, fetchedAt: data.fetchedAt || new Date().toISOString() };
        writeCache((prev) => ({
          ...prev,
          rss: { ...(prev.rss ?? {}), [feedUrl]: result },
        }));
        return result;
      }
    }
  } catch {
    // Fall through to direct CORS fetch
  }

  // 2. Fallback to direct browser fetch for CORS-enabled feeds on static hosting
  const items = await readBrowserFeed(feedUrl, feedName);
  const result = { items, fetchedAt: new Date().toISOString() };
  writeCache((prev) => ({
    ...prev,
    rss: { ...(prev.rss ?? {}), [feedUrl]: result },
  }));
  return result;
}

export async function fetchExchangeRates(base = 'EUR'): Promise<ExchangeRatesData> {
  const cleanBase = base.toUpperCase();

  // 1. Prefer same-origin /api/fx proxy (avoids browser CORS issues)
  if (useProxy) try {
    const proxyRes = await fetchWithTimeout(
      `/api/fx?base=${encodeURIComponent(cleanBase)}`,
      5000
    );
    if (
      proxyRes.ok &&
      (proxyRes.headers.get('content-type') ?? '').includes('application/json')
    ) {
      const data = (await proxyRes.json()) as {
        base?: string;
        date?: string;
        rates?: Record<string, number>;
        fetchedAt?: string;
      };
      if (data.rates) {
        const payload: ExchangeRatesData = {
          base: data.base || cleanBase,
          date: data.date || new Date().toISOString().slice(0, 10),
          rates: { [cleanBase]: 1, ...data.rates },
          fetchedAt: data.fetchedAt || new Date().toISOString(),
        };
        writeCache((prev) => ({
          ...prev,
          rates: { ...(prev.rates ?? {}), [cleanBase]: payload },
        }));
        return payload;
      }
    }
  } catch {
    // Fall through to direct CORS-enabled endpoint when statically hosted
  }

  const res = await fetchWithTimeout(
    `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(cleanBase)}`
  );
  if (!res.ok) throw new Error(`FX HTTP ${res.status}`);
  const data = (await res.json()) as { base?: string; date?: string; rates?: Record<string, number> };
  if (!data.rates) throw new Error('Malformed FX response');
  const payload: ExchangeRatesData = {
    base: data.base || cleanBase,
    date: data.date || new Date().toISOString().slice(0, 10),
    rates: { [cleanBase]: 1, ...data.rates },
    fetchedAt: new Date().toISOString(),
  };
  writeCache((prev) => ({
    ...prev,
    rates: { ...(prev.rates ?? {}), [cleanBase]: payload },
  }));
  return payload;
}

async function readBrowserFeed(raw:string,name:string) {
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('HTTPS required');
  const response = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(5500)});
  if (!response.ok) throw Error('Feed unavailable');
  return parseRssOrAtomXml(await readResponseTextWithLimit(response,1_500_000),name);
}
