import type { LiveFeedArticle } from './liveFeeds';
/**
 * Pure composer for the customizable "My Brief" digest:
 * - Interleaves articles across selected topic feeds & custom RSS so no single source dominates
 * - Deduplicates by normalized URL
 * - Filters out any story matching muted keywords (case-insensitive across title, summary, source)
 */
export function buildMyBriefArticles(
  sources: Array<LiveFeedArticle[] | { items: LiveFeedArticle[]; topicLabel?: string }>,
  mutedKeywords: string[],
  limit = 12
): { articles: LiveFeedArticle[]; filteredCount: number } {
  const normalizedMute = mutedKeywords
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  const normalizedSources = sources.map((s) =>
    Array.isArray(s) ? { items: s, topicLabel: undefined } : s
  );

  const interleaved: LiveFeedArticle[] = [];
  const maxLen = normalizedSources.reduce((acc, s) => Math.max(acc, s.items.length), 0);
  for (let idx = 0; idx < maxLen; idx++) {
    for (const src of normalizedSources) {
      const item = src.items[idx];
      if (item) {
        interleaved.push(
          src.topicLabel && !item.meta
            ? { ...item, meta: src.topicLabel }
            : item
        );
      }
    }
  }

  const seenUrls = new Set<string>();
  const articles: LiveFeedArticle[] = [];
  let filteredCount = 0;

  for (const item of interleaved) {
    const urlKey = new URL(item.url).href;
    if (!urlKey || seenUrls.has(urlKey)) continue;
    seenUrls.add(urlKey);

    if (normalizedMute.length > 0) {
      const haystack = `${item.title} ${item.summary ?? ''} ${item.source}`.toLowerCase();
      if (normalizedMute.some((kw) => haystack.includes(kw))) {
        filteredCount++;
        continue;
      }
    }

    articles.push(item);
    if (articles.length >= limit) break;
  }

  return { articles, filteredCount };
}
