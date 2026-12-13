/**
 * Pure URL, IP address, streaming size, cache, rate-limit, and start-page query safety helpers.
 * Used by the Express 5 API server and verified by automated unit tests.
 */

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (!clean) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (clean.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(clean.slice(7));
  }

  // IPv6 loopback / unspecified / unique local / link-local / multicast
  if (clean.includes(':')) {
    if (clean === '::1' || clean === '::' || clean === '0:0:0:0:0:0:0:1') return true;
    const firstSegment = clean.split(':')[0] ?? '';
    if (/^f[cd][0-9a-f]{2}$/.test(firstSegment)) return true; // fc00::/7 ULA
    if (/^fe[89ab][0-9a-f]$/.test(firstSegment)) return true; // fe80::/10 link-local
    if (/^ff[0-9a-f]{2}$/.test(firstSegment)) return true; // ff00::/8 multicast
    return false;
  }

  // IPv4 dotted quad validation
  const parts = clean.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function validateOutboundRssUrl(
  rawUrl: string
): { ok: true; url: URL } | { ok: false; error: string } {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Missing RSS URL.' };
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length > 1024 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return { ok: false, error: 'Invalid RSS URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Malformed RSS URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http and https URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Credentials in URLs are not allowed.' };
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { ok: false, error: 'Only standard HTTP/HTTPS ports are allowed.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || !hostname.includes('.') || BLOCKED_HOSTNAMES.has(hostname)) {
    return { ok: false, error: 'Restricted or invalid host.' };
  }
  if (
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    return { ok: false, error: 'Private domain hosts are not allowed.' };
  }

  // Direct IP literal check
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(':')) {
    if (isPrivateOrReservedIp(hostname)) {
      return { ok: false, error: 'Private or loopback IP addresses are not allowed.' };
    }
  }

  return { ok: true, url: parsed };
}

/**
 * Bounded in-memory LRU cache with TTL expiration to prevent unbounded server memory growth.
 */
export class BoundedLruCache<T> {
  private readonly maxEntries: number;
  private readonly store = new Map<string, { value: T; expiresAt: number }>();

  constructor(maxEntries: number) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  get(key: string, nowMs = Date.now()): { value: T; fresh: boolean } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    return { value: entry.value, fresh: entry.expiresAt > nowMs };
  }

  set(key: string, value: T, ttlMs: number, nowMs = Date.now()): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: nowMs + ttlMs });
  }

  get size(): number {
    return this.store.size;
  }
}

/**
 * Lightweight fixed-window per-client rate limiter with bounded bucket map.
 */
export class FixedWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxClients: number;
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(maxRequests: number, windowMs: number, maxClients = 500) {
    this.maxRequests = Math.max(1, maxRequests);
    this.windowMs = Math.max(1000, windowMs);
    this.maxClients = Math.max(10, maxClients);
  }

  consume(clientKey: string, nowMs = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const existing = this.buckets.get(clientKey);
    if (!existing || existing.resetAt <= nowMs) {
      if (this.buckets.size >= this.maxClients) {
        for (const [key, b] of this.buckets) {
          if (b.resetAt <= nowMs || this.buckets.size >= this.maxClients) {
            this.buckets.delete(key);
          }
          if (this.buckets.size < this.maxClients) break;
        }
      }
      this.buckets.set(clientKey, { count: 1, resetAt: nowMs + this.windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
      };
    }

    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  }
}

/**
 * Incrementally reads a fetch Response body up to maxBytes, aborting immediately if exceeded.
 */
export async function readResponseTextWithLimit(
  res: Response,
  maxBytes: number
): Promise<string> {
  const contentLength = Number(res.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error('Feed payload too large');
  }

  if (!res.body) {
    const fallback = await res.text();
    if (fallback.length > maxBytes) {
      throw new Error('Feed payload too large');
    }
    return fallback;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let totalBytes = 0;
  let result = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new Error('Feed payload too large');
      }
      result += decoder.decode(value, { stream: true });
    }
    result += decoder.decode();
    return result;
  } finally {
    reader.releaseLock();
  }
}

/**
 * Parses and validates safe start-page query & bookmarklet web-clip parameters from window.location.search.
 */
export function parseStartPageParams(search: string): {
  query: string | null;
  clip: { url: string; title: string } | null;
} {
  const params = new URLSearchParams(search);
  const rawQ = params.get('q')?.trim() ?? '';
  const query = rawQ.length > 0 ? rawQ.slice(0, 300) : null;

  const rawClipUrl = params.get('clip_url')?.trim() ?? '';
  const rawClipTitle = params.get('clip_title')?.trim() ?? '';
  let clip: { url: string; title: string } | null = null;
  if (rawClipUrl) {
    try {
      const parsed = new URL(rawClipUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const cleanTitle = (rawClipTitle || parsed.hostname.replace(/^www\./, '')).slice(0, 140);
        clip = { url: parsed.toString(), title: cleanTitle };
      }
    } catch {
      // Ignore invalid clip_url
    }
  }

  return { query, clip };
}
