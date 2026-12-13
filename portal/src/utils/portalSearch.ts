import type { Locale, SearchCategoryId, SearchProviderId } from '../types/hub';

export interface SearchProviderMeta {
  id: SearchProviderId;
  name: string;
  shortLabel: string;
  homeUrl: string;
}

export const SEARCH_PROVIDERS: readonly SearchProviderMeta[] = [
  { id: 'google', name: 'Google', shortLabel: 'G', homeUrl: 'https://www.google.com' },
  { id: 'naver', name: 'NAVER', shortLabel: 'N', homeUrl: 'https://www.naver.com' },
  { id: 'duckduckgo', name: 'DuckDuckGo', shortLabel: 'DDG', homeUrl: 'https://duckduckgo.com' },
  { id: 'perplexity', name: 'Perplexity', shortLabel: 'PX', homeUrl: 'https://www.perplexity.ai' },
  { id: 'brave', name: 'Brave', shortLabel: 'BR', homeUrl: 'https://search.brave.com' },
  { id: 'bing', name: 'Bing', shortLabel: 'B', homeUrl: 'https://www.bing.com' },
  { id: 'ecosia', name: 'Ecosia', shortLabel: 'EC', homeUrl: 'https://www.ecosia.org' },
  { id: 'wikipedia', name: 'Wikipedia', shortLabel: 'W', homeUrl: 'https://www.wikipedia.org' },
];

export const SEARCH_CATEGORY_ORDER: readonly SearchCategoryId[] = [
  'all',
  'web',
  'images',
  'videos',
  'news',
  'maps',
  'shopping',
  'scholar',
  'dictionary',
  'translate',
  'apps',
  'personal',
];

export function getSearchProviderMeta(id: SearchProviderId): SearchProviderMeta {
  return SEARCH_PROVIDERS.find((p) => p.id === id) ?? SEARCH_PROVIDERS[0];
}

/**
 * Detects whether a search query is a direct website URL or domain name
 * (e.g., "github.com", "https://en.wikipedia.org/wiki/Portal", "notes.thiepn.dev").
 */
export function detectDirectUrl(raw: string): { url: string; hostname: string } | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const hasExplicitScheme = /^https?:\/\//i.test(trimmed);
  if (!hasExplicitScheme && !/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/:?#].*)?$/.test(trimmed)) {
    return null;
  }
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    // Avoid mistaking decimal math like "3.14" for a domain
    if (/^\d+(\.\d+)+$/.test(parsed.hostname)) return null;
    const tld = parsed.hostname.split('.').pop() ?? '';
    if (tld.length < 2 || /^\d+$/.test(tld)) return null;
    return {
      url: parsed.toString(),
      hostname: parsed.hostname.replace(/^www\./, ''),
    };
  } catch {
    return null;
  }
}

/**
 * Builds legitimate external search URLs across providers and search intent categories.
 * Never requires paid search APIs or proprietary web crawling.
 */
export function buildExternalSearchUrl(
  query: string,
  provider: SearchProviderId,
  category: SearchCategoryId = 'web',
  locale: Locale = 'en'
): string {
  const q = encodeURIComponent(query.trim());
  const wikiLang = locale === 'de' ? 'de' : locale === 'ko' ? 'ko' : 'en';

  // Category-specialized destinations first where intent is unambiguous
  if (category === 'scholar') {
    return `https://scholar.google.com/scholar?q=${q}`;
  }
  if (category === 'dictionary') {
    if (provider === 'naver' || locale === 'ko') {
      return `https://dict.naver.com/search.dict?dicQuery=${q}`;
    }
    return `https://${wikiLang}.wiktionary.org/wiki/Special:Search?search=${q}`;
  }
  if (category === 'translate') {
    if (provider === 'naver' || locale === 'ko') {
      return `https://papago.naver.com/?sk=auto&tk=${locale === 'ko' ? 'en' : 'ko'}&st=${q}`;
    }
    const targetLang = locale === 'de' ? 'en' : 'de';
    return `https://www.deepl.com/translator#auto/${targetLang}/${q}`;
  }
  if (category === 'maps') {
    if (provider === 'naver') return `https://map.naver.com/p/search/${q}`;
    if (provider === 'bing') return `https://www.bing.com/maps?q=${q}`;
    if (provider === 'duckduckgo') return `https://duckduckgo.com/?q=${q}&ia=maps&iaxm=maps`;
    return `https://www.google.com/maps/search/${q}`;
  }
  if (category === 'videos') {
    if (provider === 'naver') return `https://search.naver.com/search.naver?where=video&query=${q}`;
    return `https://www.youtube.com/results?search_query=${q}`;
  }
  if (category === 'shopping') {
    if (provider === 'naver') return `https://search.shopping.naver.com/search/all?query=${q}`;
    if (provider === 'bing') return `https://www.bing.com/shop?q=${q}`;
    if (provider === 'duckduckgo') return `https://duckduckgo.com/?q=${q}&ia=shopping`;
    return `https://www.google.com/search?tbm=shop&q=${q}`;
  }

  // Provider-specific web / images / news URLs
  switch (provider) {
    case 'duckduckgo':
      if (category === 'images') return `https://duckduckgo.com/?q=${q}&iax=images&ia=images`;
      if (category === 'news') return `https://duckduckgo.com/?q=${q}&iar=news&ia=news`;
      return `https://duckduckgo.com/?q=${q}`;
    case 'naver':
      if (category === 'images') return `https://search.naver.com/search.naver?where=image&query=${q}`;
      if (category === 'news') return `https://search.naver.com/search.naver?where=news&query=${q}`;
      return `https://search.naver.com/search.naver?query=${q}`;
    case 'bing':
      if (category === 'images') return `https://www.bing.com/images/search?q=${q}`;
      if (category === 'news') return `https://www.bing.com/news/search?q=${q}`;
      return `https://www.bing.com/search?q=${q}`;
    case 'brave':
      if (category === 'images') return `https://search.brave.com/images?q=${q}`;
      if (category === 'news') return `https://search.brave.com/news?q=${q}`;
      return `https://search.brave.com/search?q=${q}`;
    case 'ecosia':
      if (category === 'images') return `https://www.ecosia.org/images?q=${q}`;
      if (category === 'news') return `https://www.ecosia.org/news?q=${q}`;
      return `https://www.ecosia.org/search?q=${q}`;
    case 'perplexity':
      return `https://www.perplexity.ai/search?q=${q}`;
    case 'wikipedia':
      return `https://${wikiLang}.wikipedia.org/wiki/Special:Search?search=${q}`;
    case 'google':
    default:
      if (category === 'images') return `https://www.google.com/search?tbm=isch&q=${q}`;
      if (category === 'news') return `https://www.google.com/search?tbm=nws&q=${q}`;
      return `https://www.google.com/search?q=${q}`;
  }
}
