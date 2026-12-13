import type { ExternalSite, Locale, PortalStarterPresetId } from '../types/hub';

export interface StarterSiteBlueprint {
  id: string;
  name: string;
  url: string;
  icon: string;
  category: NonNullable<ExternalSite['category']>;
  kind: ExternalSite['kind'];
  boardId: string;
  description: Record<Locale, string>;
  searchBang?: string;
  searchTemplateUrl?: string;
  pinned: boolean;
}

export interface StarterPresetDefinition {
  id: PortalStarterPresetId;
  label: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  pinnedAppIds: string[];
  sites: StarterSiteBlueprint[];
}

export const STARTER_PRESETS: Record<PortalStarterPresetId, StarterPresetDefinition> = {
  general: {
    id: 'general',
    label: { en: 'General', de: 'Alltag', ko: '기본 포털' },
    subtitle: {
      en: 'Balanced everyday web destinations and core THIEPN tools',
      de: 'Ausgewogene Alltags-Websites und THIEPN-Kernwerkzeuge',
      ko: '매일 자주 쓰는 웹사이트와 핵심 THIEPN 앱 구성',
    },
    pinnedAppIds: ['notes', 'tiny-tools', 'library', 'pdf-studio'],
    sites: [
      {
        id: 'starter_yt',
        name: 'YouTube',
        url: 'https://www.youtube.com',
        icon: 'YT',
        category: 'entertainment',
        kind: 'portal',
        boardId: 'daily',
        description: {
          en: 'Videos, lectures, and music',
          de: 'Videos, Vorträge und Musik',
          ko: '동영상, 강의 및 음악',
        },
        searchBang: '@yt',
        searchTemplateUrl: 'https://www.youtube.com/results?search_query={query}',
        pinned: true,
      },
      {
        id: 'starter_wiki',
        name: 'Wikipedia',
        url: 'https://www.wikipedia.org',
        icon: 'W',
        category: 'research',
        kind: 'reference',
        boardId: 'daily',
        description: {
          en: 'Multilingual free encyclopedia',
          de: 'Mehrsprachige freie Enzyklopädie',
          ko: '다국어 무료 백과사전',
        },
        searchBang: '@w',
        searchTemplateUrl: 'https://en.wikipedia.org/wiki/Special:Search?search={query}',
        pinned: true,
      },
      {
        id: 'starter_deepl',
        name: 'DeepL',
        url: 'https://www.deepl.com/translator',
        icon: 'DL',
        category: 'language',
        kind: 'tool',
        boardId: 'daily',
        description: {
          en: 'Fast EN / DE / KO translation',
          de: 'Präzise EN / DE / KO Übersetzung',
          ko: '정확한 다국어 번역',
        },
        searchBang: '@tr',
        searchTemplateUrl: 'https://www.deepl.com/translator#auto/en/{query}',
        pinned: true,
      },
      {
        id: 'starter_maps',
        name: 'Google Maps',
        url: 'https://maps.google.com',
        icon: 'MP',
        category: 'personal',
        kind: 'portal',
        boardId: 'daily',
        description: {
          en: 'Places, routes, and transit',
          de: 'Orte, Routen und Nahverkehr',
          ko: '장소, 길찾기 및 대중교통',
        },
        searchBang: '@maps',
        searchTemplateUrl: 'https://www.google.com/maps/search/{query}',
        pinned: true,
      },
      {
        id: 'starter_naver',
        name: 'NAVER',
        url: 'https://www.naver.com',
        icon: 'N',
        category: 'news',
        kind: 'portal',
        boardId: 'daily',
        description: {
          en: 'Korean portal, dictionary, and search',
          de: 'Koreanisches Portal, Wörterbuch & Suche',
          ko: '네이버 검색, 사전, 뉴스 포털',
        },
        searchBang: '@n',
        searchTemplateUrl: 'https://search.naver.com/search.naver?query={query}',
        pinned: true,
      },
      {
        id: 'starter_github',
        name: 'GitHub',
        url: 'https://github.com',
        icon: 'GH',
        category: 'programming',
        kind: 'tool',
        boardId: 'build',
        description: {
          en: 'Open-source repositories and issues',
          de: 'Open-Source-Repositories & Projekte',
          ko: '오픈소스 저장소 및 프로젝트',
        },
        searchBang: '@gh',
        searchTemplateUrl: 'https://github.com/search?q={query}',
        pinned: true,
      },
    ],
  },
  student: {
    id: 'student',
    label: { en: 'Student', de: 'Studium', ko: '학생 · 학습' },
    subtitle: {
      en: 'Academic research, language drills, writing, and study references',
      de: 'Forschung, Sprachtraining, Schreiben und Studium',
      ko: '학술 검색, 외국어 학습, 글쓰기 및 과제 중심 구성',
    },
    pinnedAppIds: ['notes', 'manuscript', 'wordstrike', 'artikelwerk', 'pdf-studio'],
    sites: [
      {
        id: 'starter_scholar',
        name: 'Google Scholar',
        url: 'https://scholar.google.com',
        icon: 'GS',
        category: 'university',
        kind: 'reference',
        boardId: 'study',
        description: {
          en: 'Peer-reviewed papers and citations',
          de: 'Wissenschaftliche Artikel & Zitate',
          ko: '학술 논문 및 인용 검색',
        },
        searchBang: '@gs',
        searchTemplateUrl: 'https://scholar.google.com/scholar?q={query}',
        pinned: true,
      },
      {
        id: 'starter_arxiv',
        name: 'arXiv',
        url: 'https://arxiv.org',
        icon: 'AX',
        category: 'research',
        kind: 'reference',
        boardId: 'study',
        description: {
          en: 'Open science and CS preprints',
          de: 'Offene Wissenschafts-Preprints',
          ko: '과학·컴퓨터공학 논문 아카이브',
        },
        searchBang: '@ax',
        searchTemplateUrl: 'https://arxiv.org/search/?query={query}&searchtype=all',
        pinned: true,
      },
      {
        id: 'starter_deepl_st',
        name: 'DeepL',
        url: 'https://www.deepl.com/translator',
        icon: 'DL',
        category: 'language',
        kind: 'tool',
        boardId: 'study',
        description: {
          en: 'Academic translation & phrasing',
          de: 'Akademische Übersetzung',
          ko: '학술 번역 및 표현 다듬기',
        },
        searchBang: '@tr',
        searchTemplateUrl: 'https://www.deepl.com/translator#auto/en/{query}',
        pinned: true,
      },
      {
        id: 'starter_papago',
        name: 'Papago',
        url: 'https://papago.naver.com',
        icon: 'PP',
        category: 'language',
        kind: 'tool',
        boardId: 'study',
        description: {
          en: 'Korean-focused neural translation',
          de: 'Koreanisch-Übersetzer von NAVER',
          ko: '네이버 파파고 번역기',
        },
        pinned: true,
      },
      {
        id: 'starter_wiki_st',
        name: 'Wikipedia',
        url: 'https://www.wikipedia.org',
        icon: 'W',
        category: 'education',
        kind: 'reference',
        boardId: 'study',
        description: {
          en: 'Quick concept overview and references',
          de: 'Schnelle Begriffsübersicht',
          ko: '빠른 개념 정리와 참고 자료',
        },
        searchBang: '@w',
        searchTemplateUrl: 'https://en.wikipedia.org/wiki/Special:Search?search={query}',
        pinned: true,
      },
    ],
  },
  developer: {
    id: 'developer',
    label: { en: 'Developer', de: 'Entwicklung', ko: '개발자' },
    subtitle: {
      en: 'Documentation, code search, repositories, and utility tools',
      de: 'Dokumentation, Code-Suche, Repositories und Werkzeuge',
      ko: '개발 문서, 코드 검색, 저장소 및 유틸리티 중심 구성',
    },
    pinnedAppIds: ['notes', 'tiny-tools', 'canvas', 'voidcut'],
    sites: [
      {
        id: 'starter_gh_dev',
        name: 'GitHub',
        url: 'https://github.com',
        icon: 'GH',
        category: 'programming',
        kind: 'tool',
        boardId: 'build',
        description: {
          en: 'Repositories, pull requests, and gists',
          de: 'Repositories, Pull Requests & Gists',
          ko: '코드 저장소 및 풀 리퀘스트',
        },
        searchBang: '@gh',
        searchTemplateUrl: 'https://github.com/search?q={query}',
        pinned: true,
      },
      {
        id: 'starter_mdn',
        name: 'MDN Web Docs',
        url: 'https://developer.mozilla.org',
        icon: 'MDN',
        category: 'programming',
        kind: 'docs',
        boardId: 'build',
        description: {
          en: 'HTML, CSS, JS, and Web API reference',
          de: 'Web-Standards & API-Referenz',
          ko: '웹 표준 및 API 공식 문서',
        },
        searchBang: '@mdn',
        searchTemplateUrl: 'https://developer.mozilla.org/en-US/search?q={query}',
        pinned: true,
      },
      {
        id: 'starter_npm',
        name: 'npm',
        url: 'https://www.npmjs.com',
        icon: 'NPM',
        category: 'programming',
        kind: 'docs',
        boardId: 'build',
        description: {
          en: 'JavaScript & TypeScript package registry',
          de: 'JavaScript- & TypeScript-Pakete',
          ko: '자바스크립트 패키지 레지스트리',
        },
        searchBang: '@npm',
        searchTemplateUrl: 'https://www.npmjs.com/search?q={query}',
        pinned: true,
      },
      {
        id: 'starter_hn',
        name: 'Hacker News',
        url: 'https://news.ycombinator.com',
        icon: 'HN',
        category: 'news',
        kind: 'community',
        boardId: 'build',
        description: {
          en: 'Engineering and startup discussions',
          de: 'Tech- und Engineering-Diskussionen',
          ko: '개발·기술 커뮤니티 소식',
        },
        pinned: true,
      },
      {
        id: 'starter_caniuse',
        name: 'Can I Use',
        url: 'https://caniuse.com',
        icon: 'CIU',
        category: 'programming',
        kind: 'reference',
        boardId: 'build',
        description: {
          en: 'Browser feature compatibility tables',
          de: 'Browser-Kompatibilitätstabellen',
          ko: '브라우저 호환성 확인',
        },
        pinned: true,
      },
    ],
  },
};

export function getStarterSitesForPreset(
  presetId: PortalStarterPresetId,
  locale: Locale
): ExternalSite[] {
  const preset = STARTER_PRESETS[presetId] ?? STARTER_PRESETS.general;
  return preset.sites.map((s) => ({
    id: s.id,
    name: s.name,
    url: s.url,
    icon: s.icon,
    category: s.category,
    kind: s.kind,
    boardId: s.boardId,
    description: s.description[locale],
    tags: [s.boardId],
    pinned: s.pinned,
    favorite: false,
    searchBang: s.searchBang,
    searchTemplateUrl: s.searchTemplateUrl,
    openInNewTab: true,
    visitCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
  }));
}

export function getFaviconUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`;
  } catch {
    return null;
  }
}
