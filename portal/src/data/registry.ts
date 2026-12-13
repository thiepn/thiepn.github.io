import type {
  AppDefinition,
  FlowDefinition,
  LocalizedText,
  UseCaseCluster,
} from '../types/hub';

const runtimeEnv = (import.meta as { env?: Record<string, string | undefined> }).env;

export const HUB_DOMAIN = runtimeEnv?.VITE_HUB_DOMAIN?.trim() || 'thiepn.dev';
export const ACCOUNT_PORTAL_URL =
  runtimeEnv?.VITE_ACCOUNT_PORTAL_URL?.trim() || `https://account.${HUB_DOMAIN}`;
export const HERO_IMAGE_PATH = new URL('../assets/images/hero_thiepn_atelier_1796751738530.jpg', import.meta.url).href;
export const WRITING_CLUSTER_IMAGE = new URL('../assets/images/cluster_writing_studio_1796751739197.jpg', import.meta.url).href;
export const VISUAL_CLUSTER_IMAGE = new URL('../assets/images/cluster_visual_tools_1796751740379.jpg', import.meta.url).href;

import manifest from '../../../src/generated/launch-manifest.json';
import { HUB_VISIBLE_APP_IDS } from '../../../src/lib/workspace/visible-apps';

// Keep portable v1 identifiers stable while resolving production destinations.
export function canonicalId(id: string) {
  return id === 'library' ? 'thiepn-library' : id === 'tbc' ? 'the-bible-challenge' : id;
}
function buildSubdomainUrl(id: string, path = '') {
  const entry = manifest.entries.find(item => item.id === canonicalId(id));
  if (!entry || entry.visibility !== 'public' || entry.state !== 'active') throw Error('Unavailable app: ' + id);
  return path ? entry.url.replace(/\/$/, '') + path : entry.url;
}

/**
 * Canonical V3.1 Public Application Catalogue.
 * Order (1-14), canonical IDs, and visibility rules are strictly preserved.
 * Future or unapproved projects may only enter as `visibility: 'hidden'` until approved.
 */
export const APP_REGISTRY: readonly AppDefinition[] = [
  {
    id: 'notes',
    order: 1,
    name: 'Notes',
    subdomain: 'notes',
    url: buildSubdomainUrl('notes'),
    category: 'writing',
    shortDescription: {
      en: 'Fast structured note-taking and personal knowledge capture.',
      de: 'Schnelle, strukturierte Notizen und persönliche Wissenserfassung.',
      ko: '빠르고 구조화된 메모와 개인 지식 기록 도구.',
    },
    extendedDescription: {
      en: 'Notes is the everyday writing surface of the THIEPN ecosystem. Capture lecture notes, meeting outlines, and structured markdown pages with clean keyboard navigation and local-first speed.',
      de: 'Notes ist die tägliche Schreibfläche im THIEPN-Ökosystem. Erfasse Vorlesungsnotizen, Gesprächsprotokolle und strukturierte Markdown-Seiten mit klarer Tastaturbedienung.',
      ko: 'Notes는 THIEPN 생태계의 일상적인 필기 공간입니다. 강의 노트, 회의 개요, 구조화된 마크다운 문서를 빠른 키보드 탐색으로 정리할 수 있습니다.',
    },
    tags: ['notes', 'markdown', 'knowledge', 'study', 'writing'],
    platforms: ['web', 'mobile-web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: true,
    offlineNotes: {
      en: 'Works offline in browser storage once opened; optional sync via THIEPN Account.',
      de: 'Funktioniert nach dem Öffnen offline im Browser; optionale Synchronisierung über THIEPN Account.',
      ko: '한 번 열면 브라우저 저장소에서 오프라인으로 동작하며, THIEPN Account로 선택적 동기화를 지원합니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Structured folders & tags', de: 'Strukturierte Ordner & Tags', ko: '구조화된 폴더 및 태그' },
      { en: 'Fast keyboard outlines', de: 'Schnelle Gliederung per Tastatur', ko: '빠른 키보드 개요 작성' },
      { en: 'Markdown export', de: 'Markdown-Export', ko: '마크다운 내보내기' },
    ],
    documentationUrl: buildSubdomainUrl('notes', '/docs'),
    deepLinks: [
      {
        id: 'notes-new',
        label: { en: 'New Note', de: 'Neue Notiz', ko: '새 노트 작성' },
        path: '/new',
        description: { en: 'Start a fresh note immediately', de: 'Direkt eine neue Notiz beginnen', ko: '즉시 새 노트를 시작합니다' },
      },
      {
        id: 'notes-search',
        label: { en: 'Search Notes', de: 'Notizen durchsuchen', ko: '노트 검색' },
        path: '/search',
        description: { en: 'Jump straight to note search', de: 'Direkt zur Notizsuche springen', ko: '노트 검색 화면으로 바로 이동' },
      },
    ],
    integrationCapabilities: ['deep-links', 'quick-capture-target', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['manuscript', 'canvas', 'library'],
    iconName: 'FileText',
  },
  {
    id: 'canvas',
    order: 2,
    name: 'Canvas',
    subdomain: 'canvas',
    url: buildSubdomainUrl('canvas'),
    category: 'visual',
    shortDescription: {
      en: 'Infinite spatial board for diagrams, visual thinking, and sketches.',
      de: 'Unendliche Fläche für Diagramme, visuelles Denken und Skizzen.',
      ko: '다이어그램, 시각적 사고, 스케치를 위한 무한 캔버스.',
    },
    extendedDescription: {
      en: 'Canvas provides a calm spatial workspace for architecture sketches, mathematical graphs, mind maps, and study boards without heavy design-suite friction.',
      de: 'Canvas bietet eine ruhige räumliche Arbeitsfläche für Skizzen, mathematische Diagramme, Mindmaps und Lernboards ohne überladene Werkzeuge.',
      ko: 'Canvas는 복잡한 디자인 툴의 부담 없이 아키텍처 스케치, 수학 도표, 마인드맵, 학습 보드를 정리할 수 있는 공간형 작업 보드입니다.',
    },
    tags: ['whiteboard', 'diagrams', 'visual', 'sketch', 'spatial'],
    platforms: ['web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: true,
    offlineNotes: {
      en: 'Local board editing works offline in the browser after initial load.',
      de: 'Lokale Boards lassen sich nach dem Laden offline im Browser bearbeiten.',
      ko: '최초 로드 후 브라우저에서 오프라인으로 보드를 편집할 수 있습니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Infinite pan & zoom board', de: 'Unendliches Schwenken & Zoomen', ko: '무한 이동 및 확대/축소 보드' },
      { en: 'Geometric shapes & connectors', de: 'Geometrische Formen & Verbinder', ko: '도형 및 연결선 도구' },
      { en: 'SVG and PNG export', de: 'Export als SVG und PNG', ko: 'SVG 및 PNG 내보내기' },
    ],
    documentationUrl: buildSubdomainUrl('canvas', '/docs'),
    deepLinks: [
      {
        id: 'canvas-new',
        label: { en: 'New Board', de: 'Neues Board', ko: '새 보드 만들기' },
        path: '/new',
        description: { en: 'Open a blank spatial canvas', de: 'Eine leere Zeichenfläche öffnen', ko: '빈 캔버스를 바로 엽니다' },
      },
    ],
    integrationCapabilities: ['deep-links', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['notes', 'pdf-studio', 'tiny-tools'],
    iconName: 'PenTool',
  },
  {
    id: 'tiny-tools',
    order: 3,
    name: 'Tiny Tools',
    subdomain: 'tiny-tools',
    url: buildSubdomainUrl('tiny-tools'),
    category: 'utilities',
    shortDescription: {
      en: 'Focused single-purpose web utilities for everyday tasks.',
      de: 'Präzise Einzelwerkzeuge für wiederkehrende Alltagsaufgaben.',
      ko: '일상 작업을 빠르게 해결하는 단일 목적 웹 유틸리티 모음.',
    },
    extendedDescription: {
      en: 'Tiny Tools gathers lightweight, client-side utilities—formatters, converters, calculators, and text transformers—built for instant execution with zero tracking or sign-up walls.',
      de: 'Tiny Tools bündelt leichte, lokal laufende Werkzeuge wie Formatierer, Konverter, Rechner und Texthelfer—sofort nutzbar ohne Konto oder Tracking.',
      ko: 'Tiny Tools는 포매터, 변환기, 계산기, 텍스트 도구 등 로그인 없이 브라우저에서 즉시 실행되는 경량 유틸리티를 모아 제공합니다.',
    },
    tags: ['utilities', 'converters', 'formatters', 'tools', 'local'],
    platforms: ['web', 'mobile-web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'All core utilities execute locally in the browser.',
      de: 'Alle Kernwerkzeuge laufen vollständig lokal im Browser.',
      ko: '모든 핵심 유틸리티가 브라우저 로컬에서 실행됩니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Zero-account instant utilities', de: 'Sofort nutzbar ohne Konto', ko: '계정 없이 즉시 실행' },
      { en: 'Local-only processing', de: 'Rein lokale Verarbeitung', ko: '로컬 전용 처리' },
      { en: 'Keyboard-friendly inputs', de: 'Tastaturfreundliche Eingaben', ko: '키보드 친화적 입력' },
    ],
    documentationUrl: buildSubdomainUrl('tiny-tools', '/docs'),
    deepLinks: [
      {
        id: 'tiny-tools-text',
        label: { en: 'Text Utilities', de: 'Textwerkzeuge', ko: '텍스트 도구' },
        path: '/text',
        description: { en: 'Open text formatting & cleaning tools', de: 'Textformatierung & Bereinigung öffnen', ko: '텍스트 변환 및 정리 도구 열기' },
      },
      {
        id: 'tiny-tools-convert',
        label: { en: 'Converters', de: 'Konverter', ko: '단위/형식 변환기' },
        path: '/convert',
        description: { en: 'Open unit and data converters', de: 'Einheiten- und Datenkonverter öffnen', ko: '단위 및 데이터 변환기 열기' },
      },
    ],
    integrationCapabilities: ['deep-links'],
    version: '3.1',
    relatedAppIds: ['pdf-studio', 'voidcut', 'notes'],
    iconName: 'Wrench',
  },
  {
    id: 'library',
    order: 4,
    name: 'Library',
    subdomain: 'library',
    url: buildSubdomainUrl('library'),
    category: 'study',
    shortDescription: {
      en: 'Personal reading archive, curated references, and study collections.',
      de: 'Persönliches Lesearchiv, kuratierte Quellen und Studiensammlungen.',
      ko: '개인 독서 아카이브, 참고 문헌 및 학습 자료 컬렉션.',
    },
    extendedDescription: {
      en: 'Library organizes books, articles, citations, and long-term reference materials so your reading lists and study sources remain structured and searchable across projects.',
      de: 'Library ordnet Bücher, Artikel, Zitate und langfristige Referenzquellen, damit Leselisten und Literatur projektübergreifend auffindbar bleiben.',
      ko: 'Library는 도서, 아티클, 인용구, 장기 참고 자료를 체계적으로 보관하여 여러 프로젝트에서 쉽게 찾아볼 수 있도록 돕습니다.',
    },
    tags: ['reading', 'references', 'books', 'archive', 'research'],
    platforms: ['web', 'mobile-web'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: false,
    offlineNotes: {
      en: 'Requires connectivity for remote catalogue lookups; local shelf data caches in browser.',
      de: 'Erfordert Verbindung für externe Katalogabfragen; lokale Regale werden im Browser zwischengespeichert.',
      ko: '외부 도서 정보 조회에는 연결이 필요하며 로컬 서재는 브라우저에 캐시됩니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Structured reading shelves', de: 'Strukturierte Leseregale', ko: '체계적인 독서 서재' },
      { en: 'Reference & citation metadata', de: 'Quellen- und Zitationsmetadaten', ko: '참고 문헌 및 인용 메타데이터' },
      { en: 'Topic-based collections', de: 'Themenbezogene Sammlungen', ko: '주제별 컬렉션 관리' },
    ],
    documentationUrl: buildSubdomainUrl('library', '/docs'),
    deepLinks: [
      {
        id: 'library-reading',
        label: { en: 'Current Reading', de: 'Aktuelle Lektüre', ko: '읽고 있는 목록' },
        path: '/reading',
        description: { en: 'View items currently in progress', de: 'Laufende Bücher und Artikel anzeigen', ko: '현재 읽고 있는 항목 보기' },
      },
    ],
    integrationCapabilities: ['deep-links', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['notes', 'manuscript', 'tbc'],
    iconName: 'BookOpen',
  },
  {
    id: 'manuscript',
    order: 5,
    name: 'Manuscript',
    subdomain: 'manuscript',
    url: buildSubdomainUrl('manuscript'),
    category: 'writing',
    shortDescription: {
      en: 'Structured long-form drafting for essays, papers, and manuscripts.',
      de: 'Strukturiertes Langtext-Schreiben für Essays, Arbeiten und Manuskripte.',
      ko: '에세이, 논문, 원고를 위한 구조화된 장문 집필 환경.',
    },
    extendedDescription: {
      en: 'Manuscript pairs distraction-free long-form drafting with chapter outlines, typography previews, and clean export workflows designed for academic papers and serious writing.',
      de: 'Manuscript verbindet ablenkungsfreies Schreiben mit Kapitelgliederungen, Typografie-Vorschau und sauberem Export für wissenschaftliche Arbeiten und lange Texte.',
      ko: 'Manuscript는 방해 요소 없는 집필 화면과 챕터 개요, 깔끔한 내보내기 흐름을 결합한 학술·장문 저작 도구입니다.',
    },
    tags: ['writing', 'long-form', 'papers', 'chapters', 'publishing'],
    platforms: ['web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: true,
    offlineNotes: {
      en: 'Drafting and local snapshots remain available offline once cached.',
      de: 'Entwürfe und lokale Schnappschüsse bleiben offline verfügbar.',
      ko: '초안 작성 및 로컬 스냅샷은 오프라인에서도 사용할 수 있습니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Chapter & section outlining', de: 'Kapitel- und Abschnittsgliederung', ko: '챕터 및 섹션 개요 구성' },
      { en: 'Focused typography mode', de: 'Fokussierter Typografie-Modus', ko: '집중 타이포그래피 모드' },
      { en: 'Clean print & document export', de: 'Sauberer Druck- und Dokumentexport', ko: '깔끔한 인쇄 및 문서 내보내기' },
    ],
    documentationUrl: buildSubdomainUrl('manuscript', '/docs'),
    deepLinks: [
      {
        id: 'manuscript-new',
        label: { en: 'New Draft', de: 'Neuer Entwurf', ko: '새 원고 시작' },
        path: '/new',
        description: { en: 'Create a structured manuscript draft', de: 'Einen neuen Manuskript-Entwurf anlegen', ko: '새 구조화 원고를 생성합니다' },
      },
    ],
    integrationCapabilities: ['deep-links', 'office-boundary-compatible', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['notes', 'pdf-studio', 'library'],
    iconName: 'BookMarked',
  },
  {
    id: 'pdf-studio',
    order: 6,
    name: 'PDF Studio',
    subdomain: 'pdf-studio',
    url: buildSubdomainUrl('pdf-studio'),
    category: 'utilities',
    shortDescription: {
      en: 'Client-side PDF merging, splitting, reordering, and document assembly.',
      de: 'Lokales Zusammenführen, Teilen, Sortieren und Aufbereiten von PDFs.',
      ko: '브라우저에서 안전하게 PDF 병합, 분할, 페이지 재구성을 수행하는 도구.',
    },
    extendedDescription: {
      en: 'PDF Studio processes documents directly on your device—merge handouts, reorder pages, extract sections, and inspect document layouts without uploading sensitive files to external servers.',
      de: 'PDF Studio verarbeitet Dokumente direkt auf deinem Gerät—füge Skripte zusammen, sortiere Seiten neu und extrahiere Abschnitte, ohne sensible Dateien hochzuladen.',
      ko: 'PDF Studio는 민감한 파일을 외부 서버로 업로드하지 않고 기기 내에서 직접 병합, 분할, 페이지 정렬을 수행합니다.',
    },
    tags: ['pdf', 'documents', 'merge', 'split', 'privacy'],
    platforms: ['web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'PDF operations run locally in browser memory without server uploads.',
      de: 'PDF-Vorgänge laufen lokal im Browser ohne Server-Upload.',
      ko: 'PDF 작업은 서버 업로드 없이 브라우저 메모리에서 로컬로 실행됩니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Merge & split PDFs locally', de: 'PDFs lokal verbinden & teilen', ko: '로컬 PDF 병합 및 분할' },
      { en: 'Visual page reordering', de: 'Visuelle Seitensortierung', ko: '시각적 페이지 순서 변경' },
      { en: 'Zero server upload privacy', de: 'Kein Server-Upload für maximale Privatsphäre', ko: '서버 업로드 없는 프라이버시 보장' },
    ],
    documentationUrl: buildSubdomainUrl('pdf-studio', '/docs'),
    deepLinks: [
      {
        id: 'pdf-merge',
        label: { en: 'Merge PDFs', de: 'PDFs zusammenführen', ko: 'PDF 병합' },
        path: '/merge',
        description: { en: 'Combine multiple PDF documents', de: 'Mehrere PDF-Dateien kombinieren', ko: '여러 PDF 문서를 하나로 합치기' },
      },
      {
        id: 'pdf-split',
        label: { en: 'Split & Extract', de: 'Teilen & Extrahieren', ko: '분할 및 추출' },
        path: '/split',
        description: { en: 'Extract specific pages from a PDF', de: 'Einzelne Seiten aus einem PDF lösen', ko: 'PDF에서 원하는 페이지 추출' },
      },
    ],
    integrationCapabilities: ['deep-links', 'office-boundary-compatible'],
    version: '3.1',
    relatedAppIds: ['manuscript', 'tiny-tools', 'notes'],
    iconName: 'Files',
  },
  {
    id: 'wordstrike',
    order: 7,
    name: 'WordStrike',
    subdomain: 'wordstrike',
    url: buildSubdomainUrl('wordstrike'),
    category: 'games',
    shortDescription: {
      en: 'Fast-paced lexical challenge for vocabulary speed and accuracy.',
      de: 'Schnelle Wort-Herausforderung für Wortschatz, Tempo und Präzision.',
      ko: '어휘력과 반응 속도를 겨루는 빠른 템포의 단어 게임.',
    },
    extendedDescription: {
      en: 'WordStrike turns lexical recall into tight, focused rounds designed for short breaks and active vocabulary sharpening.',
      de: 'WordStrike macht Wortschatztraining zu kompakten, schnellen Runden für kurze Pausen und aktives Sprachgefühl.',
      ko: 'WordStrike는 짧은 휴식 시간에 집중해서 즐길 수 있는 빠르고 정교한 어휘 챌린지 게임입니다.',
    },
    tags: ['words', 'vocabulary', 'game', 'language', 'typing'],
    platforms: ['web', 'mobile-web'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'Single-player word rounds run locally once loaded.',
      de: 'Einzelspieler-Runden laufen nach dem Laden lokal.',
      ko: '로드 후 싱글 플레이어 라운드는 오프라인에서도 실행됩니다.',
    },
    supportedLanguages: ['en', 'de'],
    features: [
      { en: 'Rapid timed word rounds', de: 'Schnelle Runden auf Zeit', ko: '시간 제한 단어 라운드' },
      { en: 'Instant keyboard play', de: 'Direkt per Tastatur spielbar', ko: '즉시 키보드 플레이' },
      { en: 'Local personal bests', de: 'Lokale Bestleistungen', ko: '로컬 최고 기록 저장' },
    ],
    documentationUrl: buildSubdomainUrl('wordstrike', '/docs'),
    deepLinks: [
      {
        id: 'wordstrike-play',
        label: { en: 'Quick Round', de: 'Schnelle Runde', ko: '빠른 라운드 시작' },
        path: '/play',
        description: { en: 'Start a timed word session right away', de: 'Sofort eine Zeitrunde starten', ko: '바로 단어 라운드를 시작합니다' },
      },
    ],
    integrationCapabilities: ['deep-links'],
    version: '3.1',
    relatedAppIds: ['artikelwerk', 'duel', 'micro-arcade'],
    iconName: 'Type',
  },
  {
    id: 'tbc',
    order: 8,
    name: 'TBC',
    subdomain: 'tbc',
    url: buildSubdomainUrl('tbc'),
    category: 'study',
    shortDescription: {
      en: 'Structured reading, reflection, and topical companion in the THIEPN suite.',
      de: 'Strukturierter Lese-, Reflexions- und Themenbegleiter im THIEPN-Ökosystem.',
      ko: 'THIEPN 생태계의 구조화된 읽기·묵상·주제별 학습 동반 앱.',
    },
    extendedDescription: {
      en: 'TBC provides a quiet, structured environment for daily study plans, cross-referenced passages, and personal reflection notes.',
      de: 'TBC bietet eine ruhige, strukturierte Umgebung für tägliche Lesepläne, Querverweise und persönliche Reflexionsnotizen.',
      ko: 'TBC는 매일의 읽기 계획, 상호 참조, 개인 성찰 메모를 차분하게 정리할 수 있는 구조화된 학습 공간입니다.',
    },
    tags: ['study', 'reading', 'reflection', 'companion', 'structured'],
    platforms: ['web', 'mobile-web'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: true,
    offlineNotes: {
      en: 'Saved study tracks remain readable locally in the browser.',
      de: 'Gespeicherte Lesepläne bleiben lokal im Browser lesbar.',
      ko: '저장된 읽기 계획은 브라우저 로컬에서 오프라인으로 확인할 수 있습니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Daily structured study tracks', de: 'Tägliche strukturierte Lesepläne', ko: '일일 구조화 읽기 트랙' },
      { en: 'Calm distraction-free reader', de: 'Ruhige, ablenkungsfreie Leseansicht', ko: '차분한 집중 읽기 화면' },
      { en: 'Personal reflection bookmarks', de: 'Persönliche Lesezeichen & Reflexionen', ko: '개인 성찰 북마크' },
    ],
    documentationUrl: buildSubdomainUrl('tbc', '/docs'),
    deepLinks: [
      {
        id: 'tbc-today',
        label: { en: "Today's Reading", de: 'Heutiger Abschnitt', ko: '오늘의 읽기' },
        path: '/today',
        description: { en: 'Open the active daily reading section', de: 'Den heutigen Leseabschnitt direkt öffnen', ko: '오늘의 읽기 구간으로 바로 이동' },
      },
    ],
    integrationCapabilities: ['deep-links', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['library', 'notes', 'tms60'],
    iconName: 'Compass',
  },
  {
    id: 'duel',
    order: 9,
    name: 'Duel',
    subdomain: 'duel',
    url: buildSubdomainUrl('duel'),
    category: 'games',
    shortDescription: {
      en: 'Head-to-head logic, speed, and tactical browser matches.',
      de: 'Direkte Kopf-an-Kopf-Duelle für Logik, Tempo und Taktik im Browser.',
      ko: '논리력과 순발력을 겨루는 일대일 브라우저 대전 게임.',
    },
    extendedDescription: {
      en: 'Duel focuses on crisp two-player and solo challenge matches with clean rulesets, fast rematches, and zero visual clutter.',
      de: 'Duel setzt auf klare Zweispieler- und Solo-Matches mit präzisen Regeln, schnellen Revanchen und ruhiger Oberfläche.',
      ko: 'Duel은 군더더기 없는 규칙과 빠른 재대결을 지원하는 깔끔한 2인 및 솔로 전술 대전 게임입니다.',
    },
    tags: ['duel', 'tactical', 'match', 'two-player', 'game'],
    platforms: ['web', 'mobile-web'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'Local pass-and-play and solo challenge modes run offline; online rooms require connectivity.',
      de: 'Lokale Matches laufen offline; Online-Räume benötigen eine Internetverbindung.',
      ko: '로컬 대전 및 솔로 모드는 오프라인 실행이 가능하며 온라인 룸은 연결이 필요합니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Local & head-to-head play', de: 'Lokales Kopf-an-Kopf-Spiel', ko: '로컬 1대1 대전' },
      { en: 'Clean deterministic rules', de: 'Klare, nachvollziehbare Regeln', ko: '명확한 규칙과 공정한 판정' },
      { en: 'Instant rematch flow', de: 'Sofortige Revanche', ko: '즉시 재대결 지원' },
    ],
    documentationUrl: buildSubdomainUrl('duel', '/docs'),
    deepLinks: [
      {
        id: 'duel-match',
        label: { en: 'New Match', de: 'Neues Duell', ko: '새 대전 시작' },
        path: '/match',
        description: { en: 'Start a fresh head-to-head match', de: 'Direkt ein neues Duell starten', ko: '새 일대일 대전을 바로 시작합니다' },
      },
    ],
    integrationCapabilities: ['deep-links'],
    version: '3.1',
    relatedAppIds: ['gomoku', 'wordstrike', 'micro-arcade'],
    iconName: 'Swords',
  },
  {
    id: 'tms60',
    order: 10,
    name: 'TMS60',
    subdomain: 'tms60',
    url: buildSubdomainUrl('tms60'),
    category: 'study',
    shortDescription: {
      en: 'Structured 60-item mastery and timed recall trainer.',
      de: 'Strukturierter 60-Einheiten-Trainer für gezieltes Memorieren und Abruf.',
      ko: '체계적인 60개 핵심 항목 암기 및 시간 제한 회상 훈련 도구.',
    },
    extendedDescription: {
      en: 'TMS60 supports disciplined spaced recall and structured review across 60 organized cards and sections, with clear progress tracking and distraction-free drill sessions.',
      de: 'TMS60 unterstützt diszipliniertes Wiederholen und strukturierten Abruf über 60 geordnete Einheiten mit klarer Fortschrittsanzeige.',
      ko: 'TMS60은 60개의 구조화된 항목을 간격 반복과 집중 드릴 세션으로 체계적으로 암기·복습할 수 있게 돕습니다.',
    },
    tags: ['memory', 'spaced-repetition', 'drill', 'study', 'recall'],
    platforms: ['web', 'mobile-web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: true,
    offlineNotes: {
      en: 'Full drill deck and local review history work offline.',
      de: 'Gesamtes Übungsdeck und lokaler Verlauf funktionieren offline.',
      ko: '전체 학습 덱과 로컬 복습 기록이 오프라인에서 동작합니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: '60-unit structured curriculum', de: 'Strukturierter 60-Einheiten-Plan', ko: '60개 단위 체계적 커리큘럼' },
      { en: 'Active recall & review modes', de: 'Aktiver Abruf & Wiederholungsmodi', ko: '능동 회상 및 복습 모드' },
      { en: 'Session timing & mastery logs', de: 'Zeitmessung & Lernfortschritt', ko: '세션 타이머 및 숙달도 기록' },
    ],
    documentationUrl: buildSubdomainUrl('tms60', '/docs'),
    deepLinks: [
      {
        id: 'tms60-review',
        label: { en: 'Start Review', de: 'Wiederholung starten', ko: '복습 시작' },
        path: '/review',
        description: { en: 'Begin due recall items immediately', de: 'Fällige Einheiten direkt wiederholen', ko: '복습 예정 항목을 바로 시작합니다' },
      },
    ],
    integrationCapabilities: ['deep-links', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['tbc', 'artikelwerk', 'library'],
    iconName: 'Timer',
  },
  {
    id: 'gomoku',
    order: 11,
    name: 'Gomoku',
    subdomain: 'gomoku',
    url: buildSubdomainUrl('gomoku'),
    category: 'games',
    shortDescription: {
      en: 'Classic five-in-a-row abstract strategy board game.',
      de: 'Klassisches Fünf-in-eine-Reihe Strategiespiel auf klarem Brett.',
      ko: '깔끔한 바둑판 위에서 즐기는 클래식 오목 전략 게임.',
    },
    extendedDescription: {
      en: 'Gomoku delivers a tactile, unadorned five-in-a-row board with local two-player matches, clean move history, and focused positional play.',
      de: 'Gomoku bietet ein klares, reduziertes Fünf-in-eine-Reihe-Brett mit lokalem Zweispielermodus, Zugverlauf und ruhiger Ästhetik.',
      ko: 'Gomoku는 군더더기 없는 보드 디자인, 수순 기록, 로컬 2인 대국을 지원하는 클래식 오목 앱입니다.',
    },
    tags: ['board-game', 'strategy', 'gomoku', 'classic', 'abstract'],
    platforms: ['web', 'mobile-web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'Fully playable offline in the browser.',
      de: 'Vollständig offline im Browser spielbar.',
      ko: '브라우저에서 완전히 오프라인으로 플레이할 수 있습니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Crisp 15×15 classic board', de: 'Präzises 15×15-Spielbrett', ko: '정교한 15×15 오목판' },
      { en: 'Move history & undo', de: 'Zugverlauf & Rücknahme', ko: '수순 기록 및 무르기' },
      { en: 'Local solo & 2-player modes', de: 'Solo- und lokaler 2-Spieler-Modus', ko: '솔로 및 로컬 2인 대국' },
    ],
    documentationUrl: buildSubdomainUrl('gomoku', '/docs'),
    deepLinks: [
      {
        id: 'gomoku-new',
        label: { en: 'New Board', de: 'Neue Partie', ko: '새 대국 시작' },
        path: '/play',
        description: { en: 'Open a fresh 15×15 board', de: 'Ein neues 15×15-Brett öffnen', ko: '새 15×15 오목판을 엽니다' },
      },
    ],
    integrationCapabilities: ['deep-links'],
    version: '3.1',
    relatedAppIds: ['duel', 'micro-arcade', 'wordstrike'],
    iconName: 'Grid3x3',
  },
  {
    id: 'artikelwerk',
    order: 12,
    name: 'Artikelwerk',
    subdomain: 'artikelwerk',
    url: buildSubdomainUrl('artikelwerk'),
    category: 'study',
    shortDescription: {
      en: 'Precision trainer for German noun genders (der, die, das) and patterns.',
      de: 'Präzisionstrainer für deutsche Artikel (der, die, das) und Endungsmuster.',
      ko: '독일어 명사 성별(der, die, das)과 어미 패턴 정밀 훈련 도구.',
    },
    extendedDescription: {
      en: 'Artikelwerk helps learners internalize German grammatical gender through morphological rules, curated frequency decks, and rapid adaptive drills.',
      de: 'Artikelwerk unterstützt beim sicheren Beherrschen deutscher Artikel durch Wortbildungsmuster, Häufigkeitslisten und gezielte Kurzübungen.',
      ko: 'Artikelwerk는 형태론적 규칙과 빈도별 단어장, 빠른 반복 드릴을 통해 독일어 관사를 확실히 익히도록 돕습니다.',
    },
    tags: ['german', 'language', 'grammar', 'articles', 'learning'],
    platforms: ['web', 'mobile-web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'optional',
    offlineCapable: true,
    offlineNotes: {
      en: 'Core noun decks and rule references work offline in the browser.',
      de: 'Basis-Wortlisten und Regelübersichten funktionieren offline im Browser.',
      ko: '핵심 명사 덱과 규칙 참고서는 브라우저에서 오프라인으로 동작합니다.',
    },
    supportedLanguages: ['de', 'en', 'ko'],
    features: [
      { en: 'der / die / das pattern drills', de: 'der / die / das Muster-Training', ko: 'der / die / das 패턴 집중 훈련' },
      { en: 'Suffix & rule explanations', de: 'Endungsregeln & Erklärungen', ko: '어미 규칙 및 해설 제공' },
      { en: 'Mistake review queue', de: 'Gezielte Fehlerwiederholung', ko: '오답 집중 복습 큐' },
    ],
    documentationUrl: buildSubdomainUrl('artikelwerk', '/docs'),
    deepLinks: [
      {
        id: 'artikelwerk-drill',
        label: { en: 'Daily Drill', de: 'Tagesübung', ko: '일일 드릴' },
        path: '/drill',
        description: { en: 'Launch a focused German article session', de: 'Direkt eine Artikel-Übung starten', ko: '독일어 관사 연습 세션을 바로 시작' },
      },
    ],
    integrationCapabilities: ['deep-links', 'optional-account-sync'],
    version: '3.1',
    relatedAppIds: ['wordstrike', 'tms60', 'library'],
    iconName: 'Languages',
  },
  {
    id: 'micro-arcade',
    order: 13,
    name: 'Micro Arcade',
    subdomain: 'micro-arcade',
    url: buildSubdomainUrl('micro-arcade'),
    category: 'games',
    shortDescription: {
      en: 'Compact, instant-load arcade classics crafted for brief breaks.',
      de: 'Kompakte Arcade-Klassiker mit Sofortstart für kurze Pausen.',
      ko: '짧은 휴식에 즉시 실행해 즐길 수 있는 컴팩트 아케이드 컬렉션.',
    },
    extendedDescription: {
      en: 'Micro Arcade brings together tight, zero-bloat browser arcade games with responsive keyboard and touch controls and local high scores.',
      de: 'Micro Arcade vereint schlanke Browser-Arcadespiele mit direkter Tastatur- und Touch-Steuerung sowie lokalen Bestenlisten.',
      ko: 'Micro Arcade는 가볍고 즉각적인 키보드·터치 조작과 로컬 하이스코어를 지원하는 미니 아케이드 모음입니다.',
    },
    tags: ['arcade', 'games', 'retro', 'quick-play', 'touch'],
    platforms: ['web', 'mobile-web'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'Playable offline once cached in the browser.',
      de: 'Nach dem Laden im Browser offline spielbar.',
      ko: '브라우저 캐시 후 오프라인에서도 플레이할 수 있습니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Instant-start mini games', de: 'Minispiele ohne Ladezeiten', ko: '대기 없는 즉시 시작 미니게임' },
      { en: 'Keyboard & touch controls', de: 'Tastatur- & Touch-Steuerung', ko: '키보드 및 터치 조작 지원' },
      { en: 'Local score persistence', de: 'Lokale Highscores', ko: '로컬 최고 점수 저장' },
    ],
    documentationUrl: buildSubdomainUrl('micro-arcade', '/docs'),
    deepLinks: [
      {
        id: 'micro-arcade-lobby',
        label: { en: 'Game Shelf', de: 'Spielauswahl', ko: '게임 목록' },
        path: '/games',
        description: { en: 'Browse all playable arcade titles', de: 'Alle verfügbaren Arcade-Spiele ansehen', ko: '플레이 가능한 아케이드 타이틀 보기' },
      },
    ],
    integrationCapabilities: ['deep-links'],
    version: '3.1',
    relatedAppIds: ['gomoku', 'duel', 'wordstrike'],
    iconName: 'Gamepad2',
  },
  {
    id: 'voidcut',
    order: 14,
    name: 'VoidCut',
    subdomain: 'voidcut',
    url: buildSubdomainUrl('voidcut'),
    category: 'media',
    shortDescription: {
      en: 'Local browser-native timeline trimming and media cutting studio.',
      de: 'Lokales Browser-Studio zum Schneiden und Trimmen von Medien.',
      ko: '브라우저 로컬 환경에서 빠르게 영상을 자르고 편집하는 미디어 스튜디오.',
    },
    extendedDescription: {
      en: 'VoidCut delivers clean timeline slicing, clip trimming, and export directly in the browser so media stays on your machine without cloud upload queues.',
      de: 'VoidCut ermöglicht präzises Schneiden, Trimmen und Exportieren direkt im Browser—ganz ohne Cloud-Upload-Warteschlangen.',
      ko: 'VoidCut은 클라우드 업로드 대기 없이 기기 브라우저에서 직접 타임라인 컷 편집과 내보내기를 처리합니다.',
    },
    tags: ['video', 'media', 'editor', 'trim', 'local'],
    platforms: ['web', 'desktop-pwa'],
    availability: 'available',
    releaseStage: 'v3.1',
    visibility: 'public',
    accountRequirement: 'none',
    offlineCapable: true,
    offlineNotes: {
      en: 'Timeline editing runs locally on your machine after initial engine load.',
      de: 'Der Schnitt läuft nach dem initialen Laden lokal auf deinem Gerät.',
      ko: '엔진 로드 후 타임라인 편집과 내보내기가 기기에서 로컬로 수행됩니다.',
    },
    supportedLanguages: ['en', 'de', 'ko'],
    features: [
      { en: 'Precision timeline cuts', de: 'Präzise Zeitleisten-Schnitte', ko: '정밀 타임라인 컷 편집' },
      { en: 'Local browser processing', de: 'Lokale Browser-Verarbeitung', ko: '브라우저 로컬 처리' },
      { en: 'Zero cloud queue delays', de: 'Keine Cloud-Warteschlangen', ko: '업로드 대기 없는 빠른 작업' },
    ],
    documentationUrl: buildSubdomainUrl('voidcut', '/docs'),
    deepLinks: [
      {
        id: 'voidcut-studio',
        label: { en: 'Open Timeline', de: 'Zeitleiste öffnen', ko: '타임라인 열기' },
        path: '/studio',
        description: { en: 'Jump directly into a new timeline project', de: 'Direkt in ein neues Schnittprojekt starten', ko: '새 타임라인 편집 화면으로 바로 이동' },
      },
    ],
    integrationCapabilities: ['deep-links'],
    version: '3.1',
    relatedAppIds: ['tiny-tools', 'canvas', 'pdf-studio'],
    iconName: 'Scissors',
  },
];

export function getPublicApps(): AppDefinition[] {
  return APP_REGISTRY.filter((app) => app.visibility === 'public' && HUB_VISIBLE_APP_IDS.some(id => id === canonicalId(app.id))).sort(
    (a, b) => a.order - b.order
  );
}

export function getAppById(id: string): AppDefinition | undefined {
  return APP_REGISTRY.find((app) => app.id === id && app.visibility === 'public' && HUB_VISIBLE_APP_IDS.some(id => id === canonicalId(app.id)));
}

export const USE_CASE_CLUSTERS: readonly UseCaseCluster[] = [
  {
    id: 'write-and-publish',
    index: '01',
    title: {
      en: 'Write, Reference & Publish',
      de: 'Schreiben, Recherchieren & Veröffentlichen',
      ko: '집필, 참고 문헌 및 문서 완성',
    },
    subtitle: {
      en: 'Notes · Library · Manuscript · PDF Studio',
      de: 'Notes · Library · Manuscript · PDF Studio',
      ko: 'Notes · Library · Manuscript · PDF Studio',
    },
    description: {
      en: 'Move smoothly from rough lecture captures in Notes and sources in Library to structured long-form drafts in Manuscript and final local PDF assembly.',
      de: 'Vom ersten Gedanken in Notes über Quellen in Library bis zum strukturierten Entwurf in Manuscript und dem fertigen lokalen PDF.',
      ko: 'Notes의 빠른 필기와 Library의 참고 자료를 Manuscript의 장문 원고로 발전시키고 PDF Studio에서 로컬로 마무리합니다.',
    },
    appIds: ['notes', 'library', 'manuscript', 'pdf-studio'],
    image: WRITING_CLUSTER_IMAGE,
    defaultFlowId: 'flow-writing-desk',
  },
  {
    id: 'think-and-craft',
    index: '02',
    title: {
      en: 'Visual Thinking & Precision Utilities',
      de: 'Visuelles Denken & Präzisionswerkzeuge',
      ko: '시각적 사고 및 정밀 유틸리티',
    },
    subtitle: {
      en: 'Canvas · Tiny Tools · VoidCut',
      de: 'Canvas · Tiny Tools · VoidCut',
      ko: 'Canvas · Tiny Tools · VoidCut',
    },
    description: {
      en: 'Map systems spatially on Canvas, solve everyday formatting and conversion tasks in Tiny Tools, and trim media locally in VoidCut.',
      de: 'Skizziere Systeme räumlich in Canvas, löse Alltagsaufgaben mit Tiny Tools und schneide Medien lokal in VoidCut.',
      ko: 'Canvas에서 아이디어를 시각화하고, Tiny Tools로 일상 변환 작업을 처리하며, VoidCut으로 미디어를 로컬 편집합니다.',
    },
    appIds: ['canvas', 'tiny-tools', 'voidcut'],
    image: VISUAL_CLUSTER_IMAGE,
    defaultFlowId: 'flow-visual-build',
  },
  {
    id: 'study-and-language',
    index: '03',
    title: {
      en: 'Disciplined Study & Language Mastery',
      de: 'Strukturiertes Lernen & Sprachtraining',
      ko: '체계적인 학습 및 언어 훈련',
    },
    subtitle: {
      en: 'Artikelwerk · TMS60 · TBC · Library',
      de: 'Artikelwerk · TMS60 · TBC · Library',
      ko: 'Artikelwerk · TMS60 · TBC · Library',
    },
    description: {
      en: 'Combine daily German article drills in Artikelwerk, 60-item active recall in TMS60, and structured reading tracks in TBC and Library.',
      de: 'Verbinde tägliches Artikeltraining in Artikelwerk, aktiven Abruf in TMS60 sowie strukturierte Lesepläne in TBC und Library.',
      ko: 'Artikelwerk의 독일어 관사 드릴, TMS60의 60단위 회상 훈련, TBC와 Library의 읽기 트랙을 하나로 연결합니다.',
    },
    appIds: ['artikelwerk', 'tms60', 'tbc', 'library'],
    defaultFlowId: 'flow-study-session',
  },
  {
    id: 'strategy-and-breaks',
    index: '04',
    title: {
      en: 'Sharp Strategy & Focused Breaks',
      de: 'Strategie & bewusste Pausen',
      ko: '전략 게임과 짧은 리프레시',
    },
    subtitle: {
      en: 'WordStrike · Duel · Gomoku · Micro Arcade',
      de: 'WordStrike · Duel · Gomoku · Micro Arcade',
      ko: 'WordStrike · Duel · Gomoku · Micro Arcade',
    },
    description: {
      en: 'Zero-clutter browser games built for five-minute mental resets—from lexical speed rounds and five-in-a-row boards to quick arcade runs.',
      de: 'Klare Browserspiele ohne Ablenkung für kurze Denkpausen—von Wortrunden über Fünf-in-eine-Reihe bis zu schnellen Arcade-Runden.',
      ko: '단어 스피드 라운드, 오목, 1대1 전략 대전, 미니 아케이드까지 짧은 휴식을 위한 군더더기 없는 브라우저 게임입니다.',
    },
    appIds: ['wordstrike', 'duel', 'gomoku', 'micro-arcade'],
    defaultFlowId: 'flow-strategy-break',
  },
];

export const BUILT_IN_FLOWS: readonly FlowDefinition[] = [
  {
    id: 'flow-study-session',
    name: 'Study & Language Session',
    localizedName: {
      en: 'Study & Language Session',
      de: 'Lern- & Sprachblock',
      ko: '학습 및 언어 훈련 세션',
    },
    description: 'Opens Notes, Artikelwerk Daily Drill, and TMS60 Review in explicit sequence for a focused study block.',
    localizedDescription: {
      en: 'Opens Notes, Artikelwerk Daily Drill, and TMS60 Review in explicit sequence for a focused study block.',
      de: 'Öffnet Notes, die Artikelwerk-Tagesübung und die TMS60-Wiederholung in klarer Reihenfolge.',
      ko: '집중 학습을 위해 Notes, Artikelwerk 일일 드릴, TMS60 복습을 순서대로 준비합니다.',
    },
    builtIn: true,
    steps: [
      { id: 's1', kind: 'app', label: 'Notes', appId: 'notes', url: buildSubdomainUrl('notes') },
      {
        id: 's2',
        kind: 'deeplink',
        label: 'Artikelwerk · Daily Drill',
        localizedLabel: { en: 'Artikelwerk · Daily Drill', de: 'Artikelwerk · Tagesübung', ko: 'Artikelwerk · 일일 드릴' },
        appId: 'artikelwerk',
        url: buildSubdomainUrl('artikelwerk', '/drill'),
      },
      {
        id: 's3',
        kind: 'deeplink',
        label: 'TMS60 · Start Review',
        localizedLabel: { en: 'TMS60 · Start Review', de: 'TMS60 · Wiederholung', ko: 'TMS60 · 복습 시작' },
        appId: 'tms60',
        url: buildSubdomainUrl('tms60', '/review'),
      },
    ],
  },
  {
    id: 'flow-writing-desk',
    name: 'Writing & Publishing Desk',
    localizedName: {
      en: 'Writing & Publishing Desk',
      de: 'Schreib- & Publikationstisch',
      ko: '집필 및 출판 데스크',
    },
    description: 'Brings up Library references, Manuscript drafting, and PDF Studio for document assembly.',
    localizedDescription: {
      en: 'Brings up Library references, Manuscript drafting, and PDF Studio for document assembly.',
      de: 'Verbindet Library-Quellen, Manuscript-Entwürfe und PDF Studio für die finale Dokumentaufbereitung.',
      ko: 'Library 참고 자료, Manuscript 장문 집필, PDF Studio 문서 마무리를 한 흐름으로 연결합니다.',
    },
    builtIn: true,
    steps: [
      {
        id: 'w1',
        kind: 'deeplink',
        label: 'Library · Current Reading',
        localizedLabel: { en: 'Library · Current Reading', de: 'Library · Aktuelle Lektüre', ko: 'Library · 읽고 있는 목록' },
        appId: 'library',
        url: buildSubdomainUrl('library', '/reading'),
      },
      {
        id: 'w2',
        kind: 'deeplink',
        label: 'Manuscript · New Draft',
        localizedLabel: { en: 'Manuscript · New Draft', de: 'Manuscript · Neuer Entwurf', ko: 'Manuscript · 새 원고' },
        appId: 'manuscript',
        url: buildSubdomainUrl('manuscript', '/new'),
      },
      { id: 'w3', kind: 'app', label: 'PDF Studio', appId: 'pdf-studio', url: buildSubdomainUrl('pdf-studio') },
    ],
  },
  {
    id: 'flow-visual-build',
    name: 'Visual & Media Workshop',
    localizedName: {
      en: 'Visual & Media Workshop',
      de: 'Visuelle & Medien-Werkstatt',
      ko: '시각화 및 미디어 워크숍',
    },
    description: 'Opens a fresh Canvas board alongside Tiny Tools and VoidCut timeline studio.',
    localizedDescription: {
      en: 'Opens a fresh Canvas board alongside Tiny Tools and VoidCut timeline studio.',
      de: 'Öffnet ein neues Canvas-Board zusammen mit Tiny Tools und dem VoidCut-Schnittstudio.',
      ko: '새 Canvas 보드와 Tiny Tools, VoidCut 타임라인 스튜디오를 함께 준비합니다.',
    },
    builtIn: true,
    steps: [
      {
        id: 'v1',
        kind: 'deeplink',
        label: 'Canvas · New Board',
        localizedLabel: { en: 'Canvas · New Board', de: 'Canvas · Neues Board', ko: 'Canvas · 새 보드' },
        appId: 'canvas',
        url: buildSubdomainUrl('canvas', '/new'),
      },
      { id: 'v2', kind: 'app', label: 'Tiny Tools', appId: 'tiny-tools', url: buildSubdomainUrl('tiny-tools') },
      {
        id: 'v3',
        kind: 'deeplink',
        label: 'VoidCut · Open Timeline',
        localizedLabel: { en: 'VoidCut · Open Timeline', de: 'VoidCut · Zeitleiste', ko: 'VoidCut · 타임라인 열기' },
        appId: 'voidcut',
        url: buildSubdomainUrl('voidcut', '/studio'),
      },
    ],
  },
  {
    id: 'flow-daily-routine',
    name: 'Morning Reading & Planning',
    localizedName: {
      en: 'Morning Reading & Planning',
      de: 'Morgenlektüre & Tagesplanung',
      ko: '아침 읽기 및 하루 계획',
    },
    description: 'Pairs TBC daily reading with your Hub Planner and Inbox triage.',
    localizedDescription: {
      en: 'Pairs TBC daily reading with your Hub Planner and Inbox triage.',
      de: 'Kombiniert die tägliche TBC-Lektüre mit dem Hub-Planner und der Inbox-Sichtung.',
      ko: 'TBC 오늘의 읽기와 Hub 플래너, 인박스 정리를 순서대로 진행합니다.',
    },
    builtIn: true,
    steps: [
      {
        id: 'd1',
        kind: 'deeplink',
        label: 'TBC · Today’s Reading',
        localizedLabel: { en: 'TBC · Today’s Reading', de: 'TBC · Heutiger Abschnitt', ko: 'TBC · 오늘의 읽기' },
        appId: 'tbc',
        url: buildSubdomainUrl('tbc', '/today'),
      },
      {
        id: 'd2',
        kind: 'route',
        label: 'Hub · Planner',
        localizedLabel: { en: 'Hub · Planner', de: 'Hub · Planner', ko: 'Hub · 플래너' },
        route: '/planner',
      },
      {
        id: 'd3',
        kind: 'route',
        label: 'Hub · Inbox',
        localizedLabel: { en: 'Hub · Inbox', de: 'Hub · Inbox', ko: 'Hub · 인박스' },
        route: '/inbox',
      },
    ],
  },
  {
    id: 'flow-strategy-break',
    name: 'Focused 5-Minute Mental Reset',
    localizedName: {
      en: 'Focused 5-Minute Mental Reset',
      de: '5-Minuten-Denkpause',
      ko: '5분 집중 리프레시',
    },
    description: 'Quick zero-account break options across WordStrike, Gomoku, and Micro Arcade.',
    localizedDescription: {
      en: 'Quick zero-account break options across WordStrike, Gomoku, and Micro Arcade.',
      de: 'Schnelle Pausen ohne Konto mit WordStrike, Gomoku und Micro Arcade.',
      ko: '계정 없이 즉시 즐길 수 있는 WordStrike, Gomoku, Micro Arcade 휴식 루틴입니다.',
    },
    builtIn: true,
    steps: [
      {
        id: 'b1',
        kind: 'deeplink',
        label: 'WordStrike · Quick Round',
        localizedLabel: { en: 'WordStrike · Quick Round', de: 'WordStrike · Schnelle Runde', ko: 'WordStrike · 빠른 라운드' },
        appId: 'wordstrike',
        url: buildSubdomainUrl('wordstrike', '/play'),
      },
      {
        id: 'b2',
        kind: 'deeplink',
        label: 'Gomoku · New Board',
        localizedLabel: { en: 'Gomoku · New Board', de: 'Gomoku · Neue Partie', ko: 'Gomoku · 새 대국' },
        appId: 'gomoku',
        url: buildSubdomainUrl('gomoku', '/play'),
      },
      {
        id: 'b3',
        kind: 'deeplink',
        label: 'Micro Arcade · Game Shelf',
        localizedLabel: { en: 'Micro Arcade · Game Shelf', de: 'Micro Arcade · Spielauswahl', ko: 'Micro Arcade · 게임 목록' },
        appId: 'micro-arcade',
        url: buildSubdomainUrl('micro-arcade', '/games'),
      },
    ],
  },
];

export const WORKSPACE_TEMPLATES: readonly import('../types/hub').WorkspaceTemplate[] = [
  {
    id: 'tpl-university',
    purpose: 'university',
    name: {
      en: 'University Studies',
      de: 'Studium & Vorlesungen',
      ko: '대학 학습 및 강의',
    },
    description: {
      en: 'Lecture capture, course handouts, exam recall drills, and structured paper outlines.',
      de: 'Vorlesungsnotizen, PDF-Skripte, Prüfungswiederholung und strukturierte Hausarbeiten.',
      ko: '강의 노트, PDF 유인물 정리, 시험 회상 드릴, 과제 집필을 한 곳에 모읍니다.',
    },
    appIds: ['notes', 'pdf-studio', 'library', 'tms60'],
    starterTasks: [
      { en: 'Review this week’s lecture notes', de: 'Vorlesungsnotizen dieser Woche durchgehen', ko: '이번 주 강의 노트 복습하기' },
      { en: 'Assemble course PDF readings', de: 'Kurs-PDFs zusammenstellen', ko: '수업 PDF 자료 정리하기' },
    ],
    recommendedFlowId: 'flow-study-session',
  },
  {
    id: 'tpl-language',
    purpose: 'language',
    name: {
      en: 'Multilingual Practice',
      de: 'Sprachpraxis (DE / EN / KO)',
      ko: '다국어 언어 훈련',
    },
    description: {
      en: 'Daily German noun gender drills, lexical speed practice, spaced recall, and vocabulary notes.',
      de: 'Tägliches Artikeltraining, Wortschatz-Runden, aktiver Abruf und Vokabelnotizen.',
      ko: '독일어 관사 훈련, 어휘 스피드 라운드, 60단위 회상, 표현 노트를 함께 관리합니다.',
    },
    appIds: ['artikelwerk', 'wordstrike', 'tms60', 'notes'],
    starterTasks: [
      { en: 'Complete daily Artikelwerk drill', de: 'Tägliche Artikelwerk-Übung abschließen', ko: '오늘의 Artikelwerk 드릴 완료하기' },
    ],
    recommendedFlowId: 'flow-study-session',
  },
  {
    id: 'tpl-research',
    purpose: 'research',
    name: {
      en: 'Research & Writing',
      de: 'Forschung & Schreiben',
      ko: '연구 및 논문 집필',
    },
    description: {
      en: 'Curate citations in Library, map concepts on Canvas, draft in Manuscript, and compile PDFs.',
      de: 'Quellen in Library ordnen, Konzepte in Canvas skizzieren, in Manuscript schreiben und PDFs bauen.',
      ko: 'Library 참고 문헌, Canvas 개념도, Manuscript 원고 집필, PDF Studio 마무리를 연결합니다.',
    },
    appIds: ['library', 'notes', 'canvas', 'manuscript', 'pdf-studio'],
    starterTasks: [
      { en: 'Organize reading references in Library', de: 'Literaturquellen in Library ordnen', ko: 'Library 참고 문헌 목록 정리하기' },
    ],
    recommendedFlowId: 'flow-writing-desk',
  },
  {
    id: 'tpl-faith',
    purpose: 'faith',
    name: {
      en: 'Daily Reading & Reflection',
      de: 'Tägliche Lektüre & Reflexion',
      ko: '일일 읽기 및 묵상',
    },
    description: {
      en: 'Quiet daily study tracks in TBC paired with personal notes and 60-item memory review.',
      de: 'Ruhige Tageslesepläne in TBC kombiniert mit eigenen Notizen und TMS60-Wiederholung.',
      ko: 'TBC 오늘의 읽기 트랙과 개인 성찰 노트, TMS60 암기 복습을 차분하게 이어갑니다.',
    },
    appIds: ['tbc', 'notes', 'tms60', 'library'],
    starterTasks: [
      { en: 'Complete today’s TBC reading track', de: 'Heutigen TBC-Leseabschnitt lesen', ko: '오늘의 TBC 읽기 트랙 완료하기' },
    ],
    recommendedFlowId: 'flow-daily-routine',
  },
  {
    id: 'tpl-creative',
    purpose: 'creative',
    name: {
      en: 'Visual & Media Studio',
      de: 'Visuelles & Medien-Studio',
      ko: '시각화 및 미디어 스튜디오',
    },
    description: {
      en: 'Spatial boards, local video timeline cuts, and zero-upload everyday utilities.',
      de: 'Zeichenflächen, lokaler Videoschnitt und datenschutzfreundliche Hilfswerkzeuge.',
      ko: '무한 캔버스 스케치, 로컬 영상 컷 편집, 일상 유틸리티를 한 작업 공간에 둡니다.',
    },
    appIds: ['canvas', 'voidcut', 'tiny-tools', 'pdf-studio'],
    starterTasks: [],
    recommendedFlowId: 'flow-visual-build',
  },
];

export interface EcosystemReleaseNote {
  id: string;
  version: string;
  date: string;
  title: LocalizedText;
  summary: LocalizedText;
}

export const ECOSYSTEM_NOTES: readonly EcosystemReleaseNote[] = [
  {
    id: 'rel-v31-catalogue',
    version: 'Catalogue V3.1',
    date: '2026-12',
    title: {
      en: 'Unified 14-application V3.1 gateway on thiepn.dev',
      de: 'Einheitliches V3.1-Gateway für alle 14 Anwendungen auf thiepn.dev',
      ko: 'thiepn.dev 기반 14개 V3.1 애플리케이션 통합 게이트웨이',
    },
    summary: {
      en: 'All 14 approved public applications share canonical identifiers, direct subdomain links, localized EN/DE/KO metadata, and explicit account/offline indicators.',
      de: 'Alle 14 freigegebenen Anwendungen nutzen kanonische Kennungen, direkte Subdomain-Links, EN/DE/KO-Metadaten sowie klare Konto- und Offline-Hinweise.',
      ko: '승인된 14개 공개 앱이 표준 ID, 서브도메인 직행 링크, 영·독·한 메타데이터, 계정·오프라인 안내를 일관되게 제공합니다.',
    },
  },
  {
    id: 'rel-local-first',
    version: 'Hub Architecture',
    date: '2026-12',
    title: {
      en: 'Offline-first personal hub with explicit THIEPN Account boundary',
      de: 'Offline-fähiger persönlicher Hub mit klarer THIEPN-Account-Grenze',
      ko: '명확한 THIEPN Account 경계를 갖춘 오프라인 우선 개인 허브',
    },
    summary: {
      en: 'Workspaces, Planner, Inbox, local Documents with revision history, and Flows run offline in browser storage while respecting THIEPN Account as the sole authority for identity and sync.',
      de: 'Workspaces, Planner, Inbox, lokale Dokumente mit Versionsverlauf und Flows laufen offline im Browser, während THIEPN Account für Identität und Synchronisierung zuständig bleibt.',
      ko: '워크스페이스, 플래너, 인박스, 리비전 복원을 지원하는 로컬 문서, 플로우가 오프라인으로 동작하며 인증과 동기화 권한은 THIEPN Account 경계를 엄격히 유지합니다.',
    },
  },
];
