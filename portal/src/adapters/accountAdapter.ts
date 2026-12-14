import { HUB_DOMAIN } from '../data/registry';
import type { ConnectionDescriptor } from '../types/hub';

export function getConnectionDescriptors(isOnline: boolean): ConnectionDescriptor[] {
  return [
    {
      id: 'conn-thiepn-office',
      name: 'THIEPN Office & Document Providers',
      category: 'documents',
      connected: false,
      status: isOnline ? 'not_configured' : 'offline',
      endpoint: `https://manuscript.${HUB_DOMAIN}`,
      capabilities: [
        { en: 'Remote document discovery (authorized)', de: 'Autorisierte Dokumentensuche', ko: '승인된 원격 문서 탐색' },
        { en: 'Deep-link handoff to Manuscript & Notes', de: 'Direktübergabe an Manuscript & Notes', ko: 'Manuscript 및 Notes로 딥링크 전달' },
      ],
      permissionsGranted: [],
      boundaryNote: {
        en: 'Hub Documents currently operate locally in browser storage with revision history and export. Remote document storage stays owned by THIEPN Office.',
        de: 'Hub-Dokumente arbeiten derzeit lokal mit Versionsverlauf und Export. Ferner Dokumentspeicher bleibt bei THIEPN Office.',
        ko: '현재 허브 문서는 버전 기록 및 내보내기와 함께 로컬 저장소에서 동작하며 원격 문서 저장소는 THIEPN Office 경계를 따릅니다.',
      },
    },
    {
      id: 'conn-authorized-search',
      name: 'Authorized Cross-App Search Providers',
      category: 'search',
      connected: false,
      status: isOnline ? 'not_configured' : 'offline',
      endpoint: `https://${HUB_DOMAIN}`,
      capabilities: [
        { en: 'Public V3.1 app & local Hub search (active)', de: 'Öffentliche V3.1-App- & lokale Hub-Suche (aktiv)', ko: '공개 V3.1 앱 및 로컬 허브 검색 (활성)' },
        { en: 'Private app content search (requires explicit provider consent)', de: 'Suche in privaten App-Inhalten (nur mit expliziter Freigabe)', ko: '비공개 앱 콘텐츠 검색 (명시적 프로바이더 동의 필요)' },
      ],
      permissionsGranted: ['local-hub-metadata'],
      boundaryNote: {
        en: 'Zero centralized private-content index. Private app search only runs when an authenticated provider explicitly authorizes it.',
        de: 'Kein zentraler Index privater Inhalte. Private Suche erfolgt nur bei ausdrücklicher Freigabe durch autorisierte Provider.',
        ko: '중앙 집중식 비공개 콘텐츠 인덱스를 생성하지 않으며, 인증된 프로바이더가 명시적으로 허용한 경우에만 검색합니다.',
      },
    },
  ];
}
