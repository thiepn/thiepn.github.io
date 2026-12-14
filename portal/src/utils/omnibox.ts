import type { ExternalSite, Locale } from '../types/hub';
import type { ExchangeRatesData } from './liveFeeds';
import {
  convertUnit,
  formatWorldClockTime,
  tryInlineCalculation,
  UNIT_GROUPS,
  type UnitGroup,
} from './utilities';

export interface SiteBangDefinition {
  bang: string; // normalized lowercase without @, e.g. "yt"
  label: string;
  templateUrl: string; // contains {query}
  homeUrl: string;
  custom?: boolean;
}

export const BUILT_IN_BANGS: readonly SiteBangDefinition[] = [
  { bang: 'g', label: 'Google', templateUrl: 'https://www.google.com/search?q={query}', homeUrl: 'https://www.google.com' },
  { bang: 'n', label: 'NAVER', templateUrl: 'https://search.naver.com/search.naver?query={query}', homeUrl: 'https://www.naver.com' },
  { bang: 'ddg', label: 'DuckDuckGo', templateUrl: 'https://duckduckgo.com/?q={query}', homeUrl: 'https://duckduckgo.com' },
  { bang: 'p', label: 'Perplexity', templateUrl: 'https://www.perplexity.ai/search?q={query}', homeUrl: 'https://www.perplexity.ai' },
  { bang: 'yt', label: 'YouTube', templateUrl: 'https://www.youtube.com/results?search_query={query}', homeUrl: 'https://www.youtube.com' },
  { bang: 'w', label: 'Wikipedia', templateUrl: 'https://en.wikipedia.org/wiki/Special:Search?search={query}', homeUrl: 'https://www.wikipedia.org' },
  { bang: 'gh', label: 'GitHub', templateUrl: 'https://github.com/search?q={query}', homeUrl: 'https://github.com' },
  { bang: 'mdn', label: 'MDN Web Docs', templateUrl: 'https://developer.mozilla.org/en-US/search?q={query}', homeUrl: 'https://developer.mozilla.org' },
  { bang: 'npm', label: 'npm', templateUrl: 'https://www.npmjs.com/search?q={query}', homeUrl: 'https://www.npmjs.com' },
  { bang: 'gs', label: 'Google Scholar', templateUrl: 'https://scholar.google.com/scholar?q={query}', homeUrl: 'https://scholar.google.com' },
  { bang: 'ax', label: 'arXiv', templateUrl: 'https://arxiv.org/search/?query={query}&searchtype=all', homeUrl: 'https://arxiv.org' },
  { bang: 'maps', label: 'Google Maps', templateUrl: 'https://www.google.com/maps/search/{query}', homeUrl: 'https://maps.google.com' },
  { bang: 'dict', label: 'Dictionary', templateUrl: 'https://en.wiktionary.org/wiki/Special:Search?search={query}', homeUrl: 'https://en.wiktionary.org' },
  { bang: 'tr', label: 'Translate', templateUrl: 'https://www.deepl.com/translator#auto/en/{query}', homeUrl: 'https://www.deepl.com/translator' },
];

export type InlineUtilityResult =
  | {
      kind: 'calc';
      label: string;
      primary: string;
      secondary: string;
      copyValue: string;
    }
  | {
      kind: 'unit';
      label: string;
      primary: string;
      secondary: string;
      copyValue: string;
    }
  | {
      kind: 'currency';
      label: string;
      primary: string;
      secondary: string;
      copyValue: string;
      source: 'live' | 'approx';
    }
  | {
      kind: 'time';
      label: string;
      primary: string;
      secondary: string;
      copyValue: string;
    }
  | {
      kind: 'translate';
      label: string;
      primary: string;
      secondary: string;
      url: string;
    };

export interface ParsedSiteBang {
  bang: SiteBangDefinition;
  query: string;
  url: string;
}

const UNIT_ALIASES: Record<string, { id: string; group: UnitGroup; label: string }> = {
  m: { id: 'm', group: 'length', label: 'm' },
  meter: { id: 'm', group: 'length', label: 'm' },
  meters: { id: 'm', group: 'length', label: 'm' },
  km: { id: 'km', group: 'length', label: 'km' },
  cm: { id: 'cm', group: 'length', label: 'cm' },
  mm: { id: 'mm', group: 'length', label: 'mm' },
  mi: { id: 'mi', group: 'length', label: 'mi' },
  mile: { id: 'mi', group: 'length', label: 'mi' },
  miles: { id: 'mi', group: 'length', label: 'mi' },
  ft: { id: 'ft', group: 'length', label: 'ft' },
  feet: { id: 'ft', group: 'length', label: 'ft' },
  in: { id: 'in', group: 'length', label: 'in' },
  inch: { id: 'in', group: 'length', label: 'in' },
  inches: { id: 'in', group: 'length', label: 'in' },
  kg: { id: 'kg', group: 'weight', label: 'kg' },
  g: { id: 'g', group: 'weight', label: 'g' },
  lb: { id: 'lb', group: 'weight', label: 'lb' },
  lbs: { id: 'lb', group: 'weight', label: 'lb' },
  oz: { id: 'oz', group: 'weight', label: 'oz' },
  c: { id: 'c', group: 'temperature', label: '°C' },
  celsius: { id: 'c', group: 'temperature', label: '°C' },
  f: { id: 'f', group: 'temperature', label: '°F' },
  fahrenheit: { id: 'f', group: 'temperature', label: '°F' },
  k: { id: 'k', group: 'temperature', label: 'K' },
  kelvin: { id: 'k', group: 'temperature', label: 'K' },
  b: { id: 'b', group: 'data', label: 'B' },
  kb: { id: 'kb', group: 'data', label: 'KB' },
  mb: { id: 'mb', group: 'data', label: 'MB' },
  gb: { id: 'gb', group: 'data', label: 'GB' },
  tb: { id: 'tb', group: 'data', label: 'TB' },
  kmh: { id: 'kmh', group: 'speed', label: 'km/h' },
  'km/h': { id: 'kmh', group: 'speed', label: 'km/h' },
  mph: { id: 'mph', group: 'speed', label: 'mph' },
  ms: { id: 'ms', group: 'speed', label: 'm/s' },
  'm/s': { id: 'ms', group: 'speed', label: 'm/s' },
};

// Offline reference fallback rates vs EUR (used ONLY when live ECB cache is unavailable, labeled clearly)
const FALLBACK_EUR_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.08,
  KRW: 1495,
  GBP: 0.85,
  JPY: 164,
  CHF: 0.94,
  CAD: 1.49,
  AUD: 1.65,
};

const CITY_TIMEZONES: Record<string, { label: string; timeZone: string }> = {
  berlin: { label: 'Berlin', timeZone: 'Europe/Berlin' },
  munich: { label: 'Munich', timeZone: 'Europe/Berlin' },
  cologne: { label: 'Cologne', timeZone: 'Europe/Berlin' },
  frankfurt: { label: 'Frankfurt', timeZone: 'Europe/Berlin' },
  seoul: { label: 'Seoul', timeZone: 'Asia/Seoul' },
  busan: { label: 'Busan', timeZone: 'Asia/Seoul' },
  tokyo: { label: 'Tokyo', timeZone: 'Asia/Tokyo' },
  london: { label: 'London', timeZone: 'Europe/London' },
  paris: { label: 'Paris', timeZone: 'Europe/Paris' },
  'new york': { label: 'New York', timeZone: 'America/New_York' },
  nyc: { label: 'New York', timeZone: 'America/New_York' },
  sf: { label: 'San Francisco', timeZone: 'America/Los_Angeles' },
  'san francisco': { label: 'San Francisco', timeZone: 'America/Los_Angeles' },
  la: { label: 'Los Angeles', timeZone: 'America/Los_Angeles' },
  singapore: { label: 'Singapore', timeZone: 'Asia/Singapore' },
  sydney: { label: 'Sydney', timeZone: 'Australia/Sydney' },
  utc: { label: 'UTC', timeZone: 'UTC' },
};

export function collectSiteBangs(
  sites: ExternalSite[],
  locale: Locale = 'en'
): SiteBangDefinition[] {
  const wikiLang = locale === 'de' ? 'de' : locale === 'ko' ? 'ko' : 'en';
  const builtIn = BUILT_IN_BANGS.map((b) => {
    if (b.bang === 'w') {
      return {
        ...b,
        templateUrl: `https://${wikiLang}.wikipedia.org/wiki/Special:Search?search={query}`,
        homeUrl: `https://${wikiLang}.wikipedia.org`,
      };
    }
    if (b.bang === 'dict' && locale === 'ko') {
      return {
        ...b,
        templateUrl: 'https://dict.naver.com/search.dict?dicQuery={query}',
        homeUrl: 'https://dict.naver.com',
      };
    }
    if (b.bang === 'tr' && locale === 'ko') {
      return {
        ...b,
        templateUrl: 'https://papago.naver.com/?sk=auto&tk=en&st={query}',
        homeUrl: 'https://papago.naver.com',
      };
    }
    return b;
  });

  const map = new Map<string, SiteBangDefinition>();
  for (const b of builtIn) {
    map.set(b.bang, b);
  }

  for (const site of sites) {
    if (!site.searchBang || !site.searchTemplateUrl) continue;
    const cleanBang = site.searchBang.trim().toLowerCase().replace(/^[@!]+/, '');
    if (!cleanBang || !/^[a-z0-9_-]{1,16}$/.test(cleanBang)) continue;
    if (!/^https?:\/\//i.test(site.searchTemplateUrl)) continue;
    map.set(cleanBang, {
      bang: cleanBang,
      label: site.name,
      templateUrl: site.searchTemplateUrl,
      homeUrl: site.url,
      custom: true,
    });
  }

  return Array.from(map.values());
}

/**
 * Parses @bang or !bang queries such as "@yt lo-fi study" or "@gh react".
 */
export function parseSiteBangQuery(
  raw: string,
  sites: ExternalSite[],
  locale: Locale = 'en'
): ParsedSiteBang | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^[@!]([a-zA-Z0-9_-]{1,16})(?:\s+(.*))?$/);
  if (!match) return null;

  const token = match[1].toLowerCase();
  const rest = (match[2] ?? '').trim();
  const allBangs = collectSiteBangs(sites, locale);
  const found = allBangs.find((b) => b.bang === token) ?? allBangs.find((b) => b.label.toLowerCase() === token);
  if (!found) return null;

  const url = rest
    ? found.templateUrl.replace(/\{query\}|%s/g, encodeURIComponent(rest))
    : found.homeUrl;

  return {
    bang: found,
    query: rest,
    url,
  };
}

/**
 * Evaluates inline Omnibox utility queries:
 * - Math: "(48 * 1.19) + 12"
 * - Currency: "250 eur to krw" / "100 usd in eur"
 * - Units: "180 cm to ft" / "100 c to f"
 * - Time: "time seoul" / "time tokyo"
 * - Translate: "tr hello world to de"
 */
export function evaluateOmniboxInlineUtility(
  raw: string,
  options?: {
    locale?: Locale;
    eurRates?: ExchangeRatesData | null;
    now?: Date;
  }
): InlineUtilityResult | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const locale = options?.locale ?? 'en';

  // 1. Inline Currency Conversion ("250 eur to krw" or "100 usd in eur")
  const fxMatch = trimmed.match(
    /^(\d+(?:[.,]\d+)?)\s*([a-zA-Z]{3})\s+(?:to|in|->|=>)\s+([a-zA-Z]{3})$/i
  );
  if (fxMatch) {
    const amount = Number(fxMatch[1].replace(',', '.'));
    const from = fxMatch[2].toUpperCase();
    const to = fxMatch[3].toUpperCase();
    const rates = options?.eurRates?.rates ?? FALLBACK_EUR_RATES;
    const isLive = Boolean(options?.eurRates?.rates && options.eurRates.rates[from] && options.eurRates.rates[to]);
    const fromRate = from === 'EUR' ? 1 : rates[from];
    const toRate = to === 'EUR' ? 1 : rates[to];
    if (Number.isFinite(amount) && typeof fromRate === 'number' && typeof toRate === 'number') {
      const converted = (amount / fromRate) * toRate;
      const decimals = to === 'KRW' || to === 'JPY' ? 0 : 2;
      const formatted = converted.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      return {
        kind: 'currency',
        label: 'FX',
        primary: `${formatted} ${to}`,
        secondary: `${amount} ${from} = ${formatted} ${to} · ${isLive ? `ECB ${options!.eurRates!.date}` : 'Offline est.'}`,
        copyValue: String(Number(converted.toFixed(decimals))),
        source: isLive ? 'live' : 'approx',
      };
    }
  }

  // 2. Inline Unit Conversion ("180 cm to ft", "100 c in f", "2 gb to mb")
  const unitMatch = trimmed.match(
    /^(-?\d+(?:[.,]\d+)?)\s*([a-zA-Z/]+)\s+(?:to|in|->|=>)\s+([a-zA-Z/]+)$/i
  );
  if (unitMatch) {
    const num = Number(unitMatch[1].replace(',', '.'));
    const fromMeta = UNIT_ALIASES[unitMatch[2].toLowerCase()];
    const toMeta = UNIT_ALIASES[unitMatch[3].toLowerCase()];
    if (Number.isFinite(num) && fromMeta && toMeta && fromMeta.group === toMeta.group) {
      const out = convertUnit(num, fromMeta.id, toMeta.id, fromMeta.group);
      if (out !== null) {
        const groupDefs = UNIT_GROUPS[fromMeta.group];
        const toLabel = groupDefs.find((d) => d.id === toMeta.id)?.label ?? toMeta.label;
        const fromLabel = groupDefs.find((d) => d.id === fromMeta.id)?.label ?? fromMeta.label;
        return {
          kind: 'unit',
          label: 'Units',
          primary: `${out} ${toLabel}`,
          secondary: `${num} ${fromLabel} = ${out} ${toLabel}`,
          copyValue: String(out),
        };
      }
    }
  }

  // 3. Inline World Time ("time seoul", "time in tokyo", "zeit berlin")
  const timeMatch = trimmed.match(/^(?:time|zeit|시간)(?:\s+in)?\s+([a-zA-Z\s]{2,24})$/i);
  if (timeMatch) {
    const cityKey = timeMatch[1].trim().toLowerCase();
    const city = CITY_TIMEZONES[cityKey];
    if (city) {
      const formatted = formatWorldClockTime(city.timeZone, options?.now ?? new Date(), locale);
      return {
        kind: 'time',
        label: 'Clock',
        primary: `${formatted.time} · ${city.label}`,
        secondary: `${formatted.day} · ${city.timeZone}`,
        copyValue: `${city.label} ${formatted.time}`,
      };
    }
  }

  // 4. Quick Translate ("tr hello world to de" or "translate guten morgen to ko")
  const trMatch = trimmed.match(/^(?:tr|translate|übersetze|번역)\s+(.+?)(?:\s+(?:to|in|->)\s+(en|de|ko|ja|fr|es))?$/i);
  if (trMatch) {
    const phrase = trMatch[1].trim();
    const target = (trMatch[2]?.toLowerCase() ?? (locale === 'ko' ? 'en' : locale === 'de' ? 'en' : 'de')) as string;
    const url =
      target === 'ko' || locale === 'ko'
        ? `https://papago.naver.com/?sk=auto&tk=${encodeURIComponent(target)}&st=${encodeURIComponent(phrase)}`
        : `https://www.deepl.com/translator#auto/${encodeURIComponent(target)}/${encodeURIComponent(phrase)}`;
    return {
      kind: 'translate',
      label: 'Translate',
      primary: `"${phrase}" → ${target.toUpperCase()}`,
      secondary: url.includes('papago') ? 'Papago' : 'DeepL',
      url,
    };
  }

  // 5. Inline Math Calculation
  const calc = tryInlineCalculation(trimmed.replace(/^=\s*/, ''));
  if (calc) {
    return {
      kind: 'calc',
      label: 'Calc',
      primary: `= ${calc.formatted}`,
      secondary: calc.expression,
      copyValue: String(calc.value),
    };
  }

  return null;
}
