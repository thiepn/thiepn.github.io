import {approvedFeed, CURATED_FEEDS} from './src/utils/approvedFeeds.ts';
import dns from 'node:dns/promises';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRssOrAtomXml } from './src/utils/liveFeeds.ts';
import type { LiveFeedArticle } from './src/utils/liveFeeds.ts';
import {
  BoundedLruCache,
  FixedWindowRateLimiter,
  isPrivateOrReservedIp,
  readResponseTextWithLimit,
  validateOutboundRssUrl,
} from './src/utils/rssProxyGuard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const CACHE_TTL_MS = 5 * 60 * 1000;
const FX_CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_FEED_BYTES = 1_500_000;

interface CacheEntry {
  items: LiveFeedArticle[];
  fetchedAt: string;
}

interface FxCacheEntry {
  base: string;
  date: string;
  rates: Record<string, number>;
  fetchedAt: string;
}

const feedCache = new BoundedLruCache<CacheEntry>(120);
const fxCache = new BoundedLruCache<FxCacheEntry>(40);
const customRssLimiter = new FixedWindowRateLimiter(30, 60_000);
const fxLimiter = new FixedWindowRateLimiter(60, 60_000);

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function assertPublicDns(hostname: string): Promise<void> {
  const cleanHost = hostname.replace(/^\[|\]$/g, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(cleanHost) || cleanHost.includes(':')) {
    if (isPrivateOrReservedIp(cleanHost)) {
      throw new Error('Blocked private IP');
    }
    return;
  }
  const records = await dns.lookup(cleanHost, { all: true });
  if (!records.length) {
    throw new Error('DNS resolution failed');
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('DNS resolved to restricted IP');
    }
  }
}

async function fetchSafeXml(rawUrl: string, hops = 0): Promise<string> {
  if (hops > 2) throw new Error('Too many redirects');
  const validated = validateOutboundRssUrl(rawUrl);
  if (!validated.ok) throw new Error(validated.error);

  if (!approvedFeed(validated.url)) throw Error('Feed not approved');
  await assertPublicDns(validated.url.hostname);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(validated.url.toString(), {
      signal: controller.signal,
      redirect: 'manual',
      headers: {
        'User-Agent': 'THIEPN-Portal-RSS/1.0 (+https://thiepn.dev)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.1',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error('Redirect without location');
      const nextUrl = new URL(location, validated.url).toString();
      return fetchSafeXml(nextUrl, hops + 1);
    }

    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }

    return await readResponseTextWithLimit(res, MAX_FEED_BYTES);
  } finally {
    clearTimeout(timeout);
  }
}

async function loadCachedFeed(
  cacheKey: string,
  sources: Array<{ name: string; url: string }>
): Promise<CacheEntry> {
  const hit = feedCache.get(cacheKey);
  if (hit && hit.fresh) {
    return hit.value;
  }

  const settled = await Promise.allSettled(
    sources.map(async (src) => {
      const xml = await fetchSafeXml(src.url);
      return parseRssOrAtomXml(xml, src.name);
    })
  );

  const merged: LiveFeedArticle[] = [];
  const seenUrls = new Set<string>();
  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      const key = item.url.trim().toLowerCase();
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);
      merged.push(item);
    }
  }

  if (merged.length === 0) {
    if (hit) return hit.value;
    throw new Error('No live items retrieved from upstream feeds');
  }

  const entry: CacheEntry = {
    items: merged.slice(0, 12),
    fetchedAt: new Date().toISOString(),
  };
  feedCache.set(cacheKey, entry, CACHE_TTL_MS);
  return entry;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', false);

  // Protective response headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Dynamic OpenSearch descriptor so browser address-bar search works on any origin
  app.get('/opensearch.xml', (req, res) => {
    const protocol = req.protocol === 'https' ? 'https' : 'http';
    const host = req.get('host') || `localhost:${PORT}`;
    const safeOrigin = escapeXml(`${protocol}://${host}`);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <ShortName>THIEPN</ShortName>
  <Description>Search the web, @bangs, instant tools, websites, and THIEPN apps</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <Image width="32" height="32" type="image/svg+xml">${safeOrigin}/icon.svg</Image>
  <Url type="text/html" method="get" template="${safeOrigin}/?q={searchTerms}" />
</OpenSearchDescription>`;
    res.setHeader('Content-Type', 'application/opensearchdescription+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  // 1. Curated localized EN / DE / KO news & topic RSS proxy
  app.get('/api/rss', async (req, res) => {
    const rawLocale = String(req.query.locale ?? 'en').toLowerCase();
    const rawCategory = String(req.query.category ?? 'top').toLowerCase();
    const locale = rawLocale === 'de' || rawLocale === 'ko' ? rawLocale : 'en';
    const category = rawCategory === 'tech' || rawCategory === 'science' ? rawCategory : 'top';

    try {
      const sources = CURATED_FEEDS[locale][category];
      const data = await loadCachedFeed(`curated:${locale}:${category}`, sources);
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json({ ...data, source: 'proxy' });
    } catch {
      res.status(502).json({ error: 'Upstream regional feeds unavailable', items: [] });
    }
  });

  // 2. Custom user RSS feed proxy (strict host checks, streaming byte limit, bounded cache, per-IP rate limit)
  app.get('/api/rss/custom', async (req, res) => {
    const limit = customRssLimiter.consume(getClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: 'Too many feed requests. Please retry shortly.', items: [] });
      return;
    }

    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const rawName = typeof req.query.name === 'string' ? req.query.name.slice(0, 80) : '';
    const validated = validateOutboundRssUrl(rawUrl);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error, items: [] });
      return;
    }

    if (!approvedFeed(validated.url)) {
      res.status(403).json({error:'Feed not approved',items:[]});
      return;
    }
    const fallbackName = rawName.trim() || validated.url.hostname.replace(/^www\./, '');
    try {
      const data = await loadCachedFeed(`custom:${validated.url.toString()}`, [
        { name: fallbackName, url: validated.url.toString() },
      ]);
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json({ ...data, source: 'proxy' });
    } catch {
      res.status(502).json({ error: 'Could not read custom RSS feed', items: [] });
    }
  });

  // 3. Cached live exchange rates proxy
  app.get('/api/fx', async (req, res) => {
    const limit = fxLimiter.consume(getClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: 'Too many currency requests. Please retry shortly.' });
      return;
    }

    const rawBase = typeof req.query.base === 'string' ? req.query.base.trim().toUpperCase() : 'EUR';
    const base = /^[A-Z]{3}$/.test(rawBase) ? rawBase : 'EUR';
    const hit = fxCache.get(base);
    if (hit && hit.fresh) {
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(hit.value);
      return;
    }

    const endpoints = [
      `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}`,
      `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`,
    ];

    for (const endpoint of endpoints) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const upstream = await fetch(endpoint, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!upstream.ok) continue;
        const data = (await upstream.json()) as {
          base?: string;
          base_code?: string;
          date?: string;
          time_last_update_utc?: string;
          rates?: Record<string, number>;
        };
        if (!data.rates || typeof data.rates !== 'object') continue;
        const entry: FxCacheEntry = {
          base: data.base || data.base_code || base,
          date:
            data.date ||
            (data.time_last_update_utc
              ? new Date(data.time_last_update_utc).toISOString().slice(0, 10)
              : new Date().toISOString().slice(0, 10)),
          rates: { [base]: 1, ...data.rates },
          fetchedAt: new Date().toISOString(),
        };
        fxCache.set(base, entry, FX_CACHE_TTL_MS);
        res.setHeader('Cache-Control', 'public, max-age=1800');
        res.json(entry);
        return;
      } catch {
        // try next provider
      } finally {
        clearTimeout(timeout);
      }
    }

    if (hit) {
      res.json(hit.value);
      return;
    }
    res.status(502).json({ error: 'Exchange rates temporarily unavailable' });
  });

  // Explicit JSON 404 for unknown API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    // Express 5 compatible wildcard SPA fallback
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THIEPN Ultimate server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start THIEPN server:', err);
  process.exit(1);
});
