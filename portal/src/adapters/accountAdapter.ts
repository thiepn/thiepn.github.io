import { ACCOUNT_PORTAL_URL, HUB_DOMAIN } from '../data/registry';
import type { AccountStatus, ConnectionDescriptor, LocalizedText } from '../types/hub';

export interface AccountBoundaryInfo {
  status: AccountStatus;
  portalUrl: string;
  sessionOrigin: string;
  syncConfigured: boolean;
  lastCheckedAt: string;
}

export function getAccountBoundaryInfo(isOnline: boolean): AccountBoundaryInfo {
  return {
    status: isOnline ? 'guest' : 'offline',
    portalUrl: ACCOUNT_PORTAL_URL,
    sessionOrigin: `https://${HUB_DOMAIN}`,
    syncConfigured: false,
    lastCheckedAt: new Date().toISOString(),
  };
}

export const ACCOUNT_STATE_DEFINITIONS: Array<{
  state: AccountStatus;
  label: LocalizedText;
  description: LocalizedText;
}> = [
  {
    state: 'guest',
    label: { en: 'Guest (Active)', de: 'Gast (Aktiv)', ko: '게스트 (활성)' },
    description: {
      en: 'Full access to the V3.1 directory and offline-first local Hub storage. No account required.',
      de: 'Voller Zugriff auf den V3.1-Katalog und lokalen Hub-Speicher ohne Anmeldung.',
      ko: '로그인 없이 V3.1 디렉터리와 오프라인 우선 로컬 허브 저장소를 완전히 사용합니다.',
    },
  },
  {
    state: 'authenticated',
    label: { en: 'Signed in via THIEPN Account', de: 'Mit THIEPN Account angemeldet', ko: 'THIEPN Account 로그인됨' },
    description: {
      en: 'Requires a live THIEPN Account session issued by account.thiepn.dev. Not simulated locally.',
      de: 'Erfordert eine aktive Sitzung über account.thiepn.dev. Wird lokal nicht simuliert.',
      ko: 'account.thiepn.dev에서 발급된 실제 세션이 필요하며 로컬에서 임의로 시뮬레이션하지 않습니다.',
    },
  },
  {
    state: 'offline',
    label: { en: 'Offline', de: 'Offline', ko: '오프라인' },
    description: {
      en: 'Network unavailable; local preferences, workspaces, planner, inbox, and saved documents stay accessible.',
      de: 'Keine Verbindung; lokale Einstellungen, Workspaces, Planner, Inbox und Dokumente bleiben verfügbar.',
      ko: '네트워크 연결이 없어도 로컬 설정, 워크스페이스, 플래너, 인박스 및 저장된 문서에 접근할 수 있습니다.',
    },
  },
  {
    state: 'expired',
    label: { en: 'Session expired', de: 'Sitzung abgelaufen', ko: '세션 만료' },
    description: {
      en: 'When an authenticated session expires, private sync pauses safely while local guest data remains intact.',
      de: 'Bei abgelaufener Sitzung pausiert die Synchronisierung sicher, lokale Daten bleiben erhalten.',
      ko: '인증 세션이 만료되면 비공개 동기화가 안전하게 일시 중지되고 로컬 데이터는 보존됩니다.',
    },
  },
  {
    state: 'sync_error',
    label: { en: 'Synchronization failure', de: 'Synchronisierungsfehler', ko: '동기화 실패' },
    description: {
      en: 'Transient sync failures fall back to local storage without blocking app launches or daily planning.',
      de: 'Synchronisierungsfehler fallen sicher auf lokalen Speicher zurück, ohne den Hub zu blockieren.',
      ko: '일시적인 동기화 오류가 발생해도 앱 실행이나 일정 관리를 차단하지 않고 로컬 저장소로 안전하게 유지됩니다.',
    },
  },
  {
    state: 'unavailable',
    label: { en: 'Account service unavailable', de: 'Kontodienst nicht erreichbar', ko: '계정 서비스 사용 불가' },
    description: {
      en: 'If account.thiepn.dev is unreachable, public discovery and local Hub workflows remain uninterrupted.',
      de: 'Ist account.thiepn.dev nicht erreichbar, bleiben öffentlicher Katalog und lokaler Hub voll nutzbar.',
      ko: 'account.thiepn.dev에 연결할 수 없는 경우에도 공개 탐색과 로컬 허브 작업은 중단되지 않습니다.',
    },
  },
];

export function getConnectionDescriptors(isOnline: boolean): ConnectionDescriptor[] {
  return [
    {
      id: 'conn-thiepn-account',
      name: 'THIEPN Account',
      category: 'identity',
      connected: false,
      status: isOnline ? 'guest_boundary' : 'offline',
      endpoint: ACCOUNT_PORTAL_URL,
      capabilities: [
        { en: 'Identity & session verification', de: 'Identität & Sitzungsprüfung', ko: '신원 및 세션 검증' },
        { en: 'Consent & privacy management', de: 'Einwilligungs- & Datenschutzverwaltung', ko: '동의 및 프라이버시 관리' },
        { en: 'Opt-in preference synchronization', de: 'Optionale Einstellungs-Synchronisierung', ko: '선택적 설정 동기화' },
      ],
      permissionsGranted: [],
      boundaryNote: {
        en: 'Hub never creates a parallel authentication backend or stores external OAuth tokens.',
        de: 'Der Hub erstellt kein paralleles Authentifizierungssystem und speichert keine fremden OAuth-Tokens.',
        ko: '허브는 별도의 인증 백엔드를 만들거나 외부 인증 토큰을 임의로 저장하지 않습니다.',
      },
    },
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
