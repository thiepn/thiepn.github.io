import { BUILT_IN_FLOWS } from '../data/registry';
import type {
  ExternalSite,
  ExternalSiteCategory,
  ExternalSiteKind,
  FlowDefinition,
  HubState,
  Workspace,
} from '../types/hub';

export function normalizeExternalUrl(raw: string): { url: string; hostname: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return {
      url: parsed.toString(),
      hostname: parsed.hostname.replace(/^www\./, ''),
    };
  } catch {
    return null;
  }
}

export function extractDomainLabel(url?: string): string {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0] ?? url;
  }
}

export function inferSiteCategory(kind: ExternalSiteKind): ExternalSiteCategory {
  switch (kind) {
    case 'docs':
      return 'programming';
    case 'tool':
      return 'productivity';
    case 'portal':
      return 'university';
    case 'community':
      return 'communication';
    case 'reference':
    default:
      return 'research';
  }
}

export function createExternalSiteRecord(params: {
  name: string;
  url: string;
  kind?: ExternalSiteKind;
  category?: ExternalSiteCategory;
  boardId?: string;
  description?: string;
  workspaceId?: string;
  tags?: string[];
  pinned?: boolean;
  favorite?: boolean;
  icon?: string;
  iconColor?: string;
  searchBang?: string;
  searchTemplateUrl?: string;
  openInNewTab?: boolean;
}): ExternalSite | null {
  const normalized = normalizeExternalUrl(params.url);
  if (!normalized) return null;
  const cleanName = params.name.trim() || normalized.hostname;
  const kind = params.kind ?? 'reference';
  const cleanBang = params.searchBang
    ? `@${params.searchBang.trim().toLowerCase().replace(/^[@!]+/, '').replace(/[^a-z0-9_-]/g, '').slice(0, 16)}`
    : undefined;
  const validBang = cleanBang && cleanBang.length > 1 ? cleanBang : undefined;
  const normalizedTemplate = params.searchTemplateUrl?.trim()
    ? /^https?:\/\//i.test(params.searchTemplateUrl.trim())
      ? params.searchTemplateUrl.trim()
      : undefined
    : undefined;
  return {
    id: `site_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    url: normalized.url,
    kind,
    category: params.category ?? inferSiteCategory(kind),
    boardId: params.boardId?.trim() || undefined,
    description: params.description?.trim() || undefined,
    workspaceId: params.workspaceId || undefined,
    tags: params.tags ?? [],
    pinned: Boolean(params.pinned),
    favorite: Boolean(params.favorite),
    iconColor: params.iconColor,
    icon: params.icon?.trim().slice(0, 3) || undefined,
    searchBang: validBang,
    searchTemplateUrl: validBang ? normalizedTemplate : undefined,
    openInNewTab: params.openInNewTab,
    visitCount: 0,
    createdAt: new Date().toISOString(),
  };
}

export const EXTERNAL_SITE_KIND_LABELS: Record<ExternalSiteKind, string> = {
  reference: 'Reference',
  tool: 'Web Tool',
  portal: 'Portal',
  docs: 'Docs',
  community: 'Community',
};

export const EXTERNAL_SITE_CATEGORIES: readonly ExternalSiteCategory[] = [
  'productivity',
  'education',
  'university',
  'research',
  'ai',
  'programming',
  'language',
  'communication',
  'entertainment',
  'shopping',
  'news',
  'personal',
];

/**
 * Optional, opt-in curated starter bookmarks that users can import with 1 click
 * if they want immediate everyday web shortcuts (never inserted automatically).
 */
export const CURATED_WEB_STARTER_PACK: ReadonlyArray<{
  name: string;
  url: string;
  kind: ExternalSiteKind;
  category: ExternalSiteCategory;
  description: string;
  icon: string;
}> = [
  {
    name: 'Wikipedia',
    url: 'https://www.wikipedia.org',
    kind: 'reference',
    category: 'research',
    description: 'Free multilingual encyclopedia',
    icon: 'W',
  },
  {
    name: 'GitHub',
    url: 'https://github.com',
    kind: 'tool',
    category: 'programming',
    description: 'Code repositories & collaboration',
    icon: 'GH',
  },
  {
    name: 'MDN Web Docs',
    url: 'https://developer.mozilla.org',
    kind: 'docs',
    category: 'programming',
    description: 'Web standards & API documentation',
    icon: 'MDN',
  },
  {
    name: 'DeepL',
    url: 'https://www.deepl.com/translator',
    kind: 'tool',
    category: 'language',
    description: 'High-accuracy multilingual translation',
    icon: 'DL',
  },
  {
    name: 'arXiv',
    url: 'https://arxiv.org',
    kind: 'reference',
    category: 'research',
    description: 'Open-access scientific preprints',
    icon: 'AX',
  },
  {
    name: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org',
    kind: 'portal',
    category: 'personal',
    description: 'Community-driven open world map',
    icon: 'OSM',
  },
  {
    name: 'Google Scholar',
    url: 'https://scholar.google.com',
    kind: 'reference',
    category: 'university',
    description: 'Academic literature & citations',
    icon: 'GS',
  },
  {
    name: 'YouTube',
    url: 'https://www.youtube.com',
    kind: 'portal',
    category: 'entertainment',
    description: 'Lectures, tutorials, and video',
    icon: 'YT',
  },
];

/**
 * Parses standard browser bookmarks HTML (NETSCAPE-Bookmark-file-1) or JSON array of sites.
 * Strictly filters unsafe protocols (only http: and https: allowed).
 */
export function parseBookmarksImport(raw: string): Array<{
  name: string;
  url: string;
  category?: ExternalSiteCategory;
  description?: string;
}> {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // Try JSON first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { sites?: unknown[] }).sites)
          ? (parsed as { sites: unknown[] }).sites
          : [];
      const out: Array<{ name: string; url: string; category?: ExternalSiteCategory; description?: string }> = [];
      const seen = new Set<string>();
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        if (typeof rec.url !== 'string') continue;
        const norm = normalizeExternalUrl(rec.url);
        if (!norm) continue;
        const key = norm.url.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const cat =
          typeof rec.category === 'string' &&
          (EXTERNAL_SITE_CATEGORIES as readonly string[]).includes(rec.category)
            ? (rec.category as ExternalSiteCategory)
            : undefined;
        out.push({
          name: typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : norm.hostname,
          url: norm.url,
          category: cat,
          description: typeof rec.description === 'string' ? rec.description.trim() : undefined,
        });
      }
      return out;
    } catch {
      return [];
    }
  }

  // Parse Netscape Bookmarks HTML (<A HREF="...">Label</A>)
  const out: Array<{ name: string; url: string; category?: ExternalSiteCategory }> = [];
  const seen = new Set<string>();
  const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(trimmed)) !== null) {
    const norm = normalizeExternalUrl(match[1]);
    if (!norm) continue;
    const key = norm.url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const label = match[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    out.push({
      name: label || norm.hostname,
      url: norm.url,
    });
  }
  return out;
}

export function exportBookmarksHtml(sites: ExternalSite[]): string {
  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const lines = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>THIEPN Portal Bookmarks</TITLE>',
    '<H1>THIEPN Portal Bookmarks</H1>',
    '<DL><p>',
    ...sites.map(
      (s) => `    <DT><A HREF="${escapeHtml(s.url)}">${escapeHtml(s.name)}</A>`
    ),
    '</DL><p>',
  ];
  return lines.join('\n');
}

/**
 * Unifies explicit external sites with legacy custom shortcuts and workspace links
 * (deduplicated by normalized URL) so nothing users saved ever goes missing.
 */
export function getUnifiedExternalSites(state: HubState): ExternalSite[] {
  const result: ExternalSite[] = [];
  const seenUrls = new Set<string>();

  for (const site of state.externalSites ?? []) {
    const key = site.url.trim().toLowerCase().replace(/\/+$/, '');
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    result.push(site);
  }

  for (const sc of state.customShortcuts) {
    if (sc.url.includes('.thiepn.dev')) continue;
    const norm = normalizeExternalUrl(sc.url);
    if (!norm) continue;
    const key = norm.url.toLowerCase().replace(/\/+$/, '');
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    result.push({
      id: `sc_${sc.id}`,
      name: sc.label,
      url: norm.url,
      kind: 'tool',
      category: 'productivity',
      workspaceId: sc.workspaceId,
      tags: ['shortcut'],
      createdAt: sc.createdAt,
    });
  }

  for (const ws of state.workspaces) {
    if (ws.archived) continue;
    for (const link of ws.links) {
      if (link.url.includes('.thiepn.dev')) continue;
      const norm = normalizeExternalUrl(link.url);
      if (!norm) continue;
      const key = norm.url.toLowerCase().replace(/\/+$/, '');
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);
      result.push({
        id: `wl_${link.id}`,
        name: link.label,
        url: norm.url,
        kind: 'reference',
        category: 'research',
        workspaceId: ws.id,
        tags: [ws.purpose],
        createdAt: ws.updatedAt,
      });
    }
  }

  return result;
}

/**
 * Returns external sites belonging to a specific Workspace Desk (combining explicit externalSites
 * and legacy workspace.links without duplicates).
 */
export function getDeskExternalSites(state: HubState, workspace: Workspace): ExternalSite[] {
  const result: ExternalSite[] = [];
  const seenUrls = new Set<string>();

  for (const site of state.externalSites ?? []) {
    if (site.workspaceId !== workspace.id) continue;
    const key = site.url.trim().toLowerCase().replace(/\/+$/, '');
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    result.push(site);
  }

  for (const link of workspace.links) {
    const norm = normalizeExternalUrl(link.url);
    if (!norm) continue;
    const key = norm.url.toLowerCase().replace(/\/+$/, '');
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    result.push({
      id: `wl_${link.id}`,
      name: link.label,
      url: norm.url,
      kind: 'reference',
      category: 'research',
      workspaceId: workspace.id,
      tags: [],
      createdAt: workspace.updatedAt,
    });
  }

  return result;
}

/**
 * Returns built-in and custom Method Checklists relevant to a Workspace Desk,
 * ranked by explicit Desk assignment first, then highest app overlap.
 */
export function getDeskMatchingFlows(state: HubState, workspace: Workspace): FlowDefinition[] {
  const allFlows = [...BUILT_IN_FLOWS, ...state.customFlows];
  const scored = allFlows
    .map((flow) => {
      const explicitMatch = flow.workspaceId === workspace.id ? 100 : 0;
      const stepAppIds = Array.from(
        new Set(flow.steps.map((s) => s.appId).filter((id): id is string => Boolean(id)))
      );
      const overlapCount = stepAppIds.filter((id) => workspace.appIds.includes(id)).length;
      const overlapRatio = stepAppIds.length > 0 ? overlapCount / stepAppIds.length : 0;
      const score = explicitMatch + overlapCount * 10 + overlapRatio * 5;
      return { flow, score, matched: explicitMatch > 0 || overlapCount > 0 };
    })
    .filter((entry) => entry.matched)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.flow);
}
