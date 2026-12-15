export type Locale = 'en' | 'de' | 'ko';

export type ThemeMode = 'light' | 'dark' | 'system';

export type StartSurface = 'gateway' | 'today';

export type PersonalMode = 'today' | 'focus' | 'workspace' | 'review';

export type AppCategory =
  | 'writing'
  | 'visual'
  | 'utilities'
  | 'study'
  | 'media'
  | 'games';

export type AccountRequirement = 'none' | 'optional' | 'required';

export type AvailabilityStatus = 'available' | 'preview' | 'maintenance';

export type VisibilityLevel = 'public' | 'preview' | 'hidden';

export type PlatformTarget = 'web' | 'mobile-web' | 'desktop-pwa';

export interface LocalizedText {
  en: string;
  de: string;
  ko: string;
}

export interface AppDeepLink {
  id: string;
  label: LocalizedText;
  path: string;
  description: LocalizedText;
}

export interface AppDefinition {
  id: string;
  order: number;
  name: string;
  subdomain: string;
  url: string;
  category: AppCategory;
  shortDescription: LocalizedText;
  extendedDescription: LocalizedText;
  tags: string[];
  platforms: PlatformTarget[];
  availability: AvailabilityStatus;
  releaseStage: 'stable' | 'v3.1' | 'beta';
  visibility: VisibilityLevel;
  accountRequirement: AccountRequirement;
  offlineCapable: boolean;
  offlineNotes: LocalizedText;
  supportedLanguages: Locale[];
  features: LocalizedText[];
  documentationUrl: string;
  deepLinks: AppDeepLink[];
  integrationCapabilities: string[];
  version?: string;
  relatedAppIds: string[];
  iconName: string;
}

export interface UseCaseCluster {
  id: string;
  index: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  appIds: string[];
  image?: string;
  defaultFlowId?: string;
}

export type WorkspacePurpose =
  | 'university'
  | 'language'
  | 'research'
  | 'writing'
  | 'productivity'
  | 'faith'
  | 'creative'
  | 'fitness'
  | 'entertainment'
  | 'project';

export interface WorkspaceLink {
  id: string;
  label: string;
  url: string;
  note?: string;
}

export interface Workspace {
  id: string;
  name: string;
  purpose: WorkspacePurpose;
  description: string;
  appIds: string[];
  links: WorkspaceLink[];
  flowIds: string[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomShortcut {
  id: string;
  label: string;
  url: string;
  appId?: string;
  workspaceId?: string;
  note?: string;
  createdAt: string;
  lastUsedAt?: string;
}

export type ActivityKind =
  | 'app_launch'
  | 'resource_open'
  | 'workspace_visit'
  | 'shortcut_launch'
  | 'flow_run';

export interface ActivityEvent {
  visits?:number;
  id: string;
  kind: ActivityKind;
  title: string;
  subtitle?: string;
  targetUrl?: string;
  targetRoute?: string;
  appId?: string;
  workspaceId?: string;
  timestamp: string;
}

export type TaskPriority = 'high' | 'medium' | 'normal';

export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface PlannerTask {
  id: string;
  title: string;
  notes?: string;
  priority: TaskPriority;
  status?: TaskStatus;
  tags?: string[];
  subtasks?: TaskSubtask[];
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  recurrence?: TaskRecurrence;
  reminder: boolean;
  completed: boolean;
  completedAt?: string;
  recurrenceSpawnedTaskId?: string;
  workspaceId?: string;
  appId?: string;
  focusMinutes?: number;
  createdAt: string;
}

export type HabitCadence = 'daily' | 'weekdays';

export interface HabitItem {
  id: string;
  title: string;
  cadence: HabitCadence;
  completedDates: string[]; // YYYY-MM-DD
  workspaceId?: string;
  archived: boolean;
  createdAt: string;
}

export type TimeBlockCategory = 'focus' | 'meeting' | 'study' | 'personal';

export interface TimeBlock {
  id: string;
  date: string; // YYYY-MM-DD
  startMinutes: number; // 0..1439
  endMinutes: number; // 1..1440
  title: string;
  category: TimeBlockCategory;
  taskId?: string;
  workspaceId?: string;
  completed: boolean;
}

export type PomodoroPhase = 'focus' | 'short_break' | 'long_break';

export interface FocusLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string;
  durationMinutes: number;
  phase: PomodoroPhase;
  goal?: string;
  taskId?: string;
  workspaceId?: string;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
  tags: string[];
  builtIn?: boolean;
  createdAt: string;
}

export interface WorkspaceTemplate {
  id: string;
  purpose: WorkspacePurpose;
  name: LocalizedText;
  description: LocalizedText;
  appIds: string[];
  starterTasks: LocalizedText[];
  recommendedFlowId?: string;
}

export type ExternalSiteKind = 'reference' | 'tool' | 'portal' | 'docs' | 'community';

export type ExternalSiteCategory =
  | 'productivity'
  | 'education'
  | 'university'
  | 'research'
  | 'ai'
  | 'programming'
  | 'language'
  | 'communication'
  | 'entertainment'
  | 'shopping'
  | 'news'
  | 'personal';

export interface ExternalSite {
  id: string;
  name: string;
  url: string;
  kind: ExternalSiteKind;
  category?: ExternalSiteCategory;
  boardId?: string;
  description?: string;
  workspaceId?: string;
  tags: string[];
  pinned?: boolean;
  favorite?: boolean;
  icon?: string;
  iconColor?: string;
  searchBang?: string;
  searchTemplateUrl?: string;
  openInNewTab?: boolean;
  visitCount?: number;
  lastVisitedAt?: string;
  createdAt: string;
}

export interface AtlasLink {
  id: string;
  sourceId: string;
  targetId: string;
  label: string;
  pathwayId?: string;
  createdAt: string;
}

export interface AtlasNodePosition {
  x: number;
  y: number;
}

export interface PortableWorkspaceBundle {
  bundleType: 'thiepn-workspace-v1';
  exportedAt: string;
  workspace: Workspace;
  tasks: PlannerTask[];
  documents: LocalDocument[];
  shortcuts: CustomShortcut[];
  externalSites?: ExternalSite[];
  customFlows?: FlowDefinition[];
  atlasLinks?: AtlasLink[];
}

export type InboxItemKind = 'note' | 'task' | 'idea' | 'link' | 'reminder';

export interface InboxItem {
  id: string;
  kind: InboxItemKind;
  title: string;
  body?: string;
  url?: string;
  workspaceId?: string;
  appId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRevision {
  id: string;
  timestamp: string;
  title: string;
  content: string;
  summary: string;
}

export interface LocalDocument {
  id: string;
  title: string;
  content: string;
  summary: string;
  tags: string[];
  workspaceId?: string;
  associatedAppId?: string;
  ownerScope: 'local-guest' | 'account-scoped';
  createdAt: string;
  updatedAt: string;
  revisions: DocumentRevision[];
}

export interface FlowStep {
  id: string;
  kind: 'app' | 'deeplink' | 'route' | 'link';
  label: string;
  localizedLabel?: LocalizedText;
  appId?: string;
  url?: string;
  route?: string;
}

export interface FlowDefinition {
  id: string;
  name: string;
  localizedName?: LocalizedText;
  description: string;
  localizedDescription?: LocalizedText;
  workspaceId?: string;
  builtIn: boolean;
  steps: FlowStep[];
  lastRunAt?: string;
}

export type SearchProviderId =
  | 'google'
  | 'duckduckgo'
  | 'bing'
  | 'brave'
  | 'ecosia'
  | 'naver'
  | 'perplexity'
  | 'wikipedia';

export type SearchCategoryId =
  | 'all'
  | 'web'
  | 'images'
  | 'videos'
  | 'news'
  | 'maps'
  | 'shopping'
  | 'scholar'
  | 'dictionary'
  | 'translate'
  | 'apps'
  | 'personal';

export type PortalModuleId =
  | 'websites'
  | 'apps'
  | 'feeds'
  | 'utilities'
  | 'weather'
  | 'tasks'
  | 'workspaces'
  | 'calendar';

export type PortalNewsTab = 'brief' | 'top' | 'tech' | 'science' | 'wikipedia' | 'rss' | 'saved';

export type PortalBriefTopic = 'top' | 'tech' | 'science';

export type PortalStarterPresetId = 'general' | 'student' | 'developer';

export type PortalAtmosphereId = 'nordic' | 'paper' | 'scenic' | 'dusk';

export type PortalDensityPreset = 'focus' | 'balanced' | 'command';

export type PortalLauncherView = 'grid' | 'tiles' | 'list';

export type PortalLauncherTab = 'favorites' | 'collections' | 'apps';

export type OmniboxEnterBehavior = 'smart' | 'web';

export interface SavedArticleItem {
  id: string;
  title: string;
  url: string;
  source: string;
  summary?: string;
  imageUrl?: string;
  savedAt: string;
}

export interface PortalBoard {
  id: string;
  name: string;
  description?: string;
  appIds?: string[];
  createdAt: string;
}

export interface PortalWeatherLocation {
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface PortalWorldClock {
  id: string;
  label: string;
  timeZone: string;
}

export interface PortalFeedSource {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

export interface PortalPreferences {
  searchProvider: SearchProviderId;
  openLinksInNewTab: boolean;
  temperatureUnit: 'c' | 'f';
  weatherLocation: PortalWeatherLocation | null;
  enabledModules: Record<PortalModuleId, boolean>;
  moduleOrder: PortalModuleId[];
  worldClocks: PortalWorldClock[];
  customFeeds: PortalFeedSource[];
  activeNewsTab: PortalNewsTab;
  starterPreset?: PortalStarterPresetId;
  starterBannerDismissed?: boolean;
  customBoards?: PortalBoard[];
  atmosphere?: PortalAtmosphereId;
  scratchpad?: string;
  readLater?: SavedArticleItem[];
  densityPreset?: PortalDensityPreset;
  launcherView?: PortalLauncherView;
  launcherTab?: PortalLauncherTab;
  newsCompact?: boolean;
  autoFocusOmnibox?: boolean;
  omniboxEnterBehavior?: OmniboxEnterBehavior;
  activeContextId?: string | null;
  omniboxHintsDismissed?: boolean;
  briefTopics?: PortalBriefTopic[];
  briefIncludeCustomRss?: boolean;
  mutedNewsKeywords?: string[];
  lastBackupAt?: string;
  showContinueStrip?: boolean;
  suggestApps?: boolean;
}

export interface HomeVisibilityPrefs {
  showPriorities: boolean;
  showContinue: boolean;
  showQuickLaunch: boolean;
  showQuickCapture: boolean;
  showWorkspaces: boolean;
}

export interface HubPreferences {
  studio?: import('../studio/model').Studio;
  locale: Locale;
  theme: ThemeMode;
  defaultStartSurface: StartSurface;
  reducedMotion: boolean;
  recordHistory: boolean;
  notificationsEnabled: boolean;
  hiddenAppIdsInPersonal: string[];
  homeVisibility: HomeVisibilityPrefs;
  displayName: string;
  portal?: PortalPreferences;
}

export interface FocusSessionState {
  activeTaskId?: string;
  activeWorkspaceId?: string;
  customGoal: string;
  pinnedAppIds: string[];
  durationMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  endsAt?: number;
  phase?: PomodoroPhase;
  shortBreakMinutes?: number;
  longBreakMinutes?: number;
  cyclesBeforeLongBreak?: number;
  completedFocusCycles?: number;
  autoAdvance?: boolean;
  soundEnabled?: boolean;
}

export type AccountStatus =
  | 'guest'
  | 'authenticated'
  | 'loading'
  | 'offline'
  | 'expired'
  | 'sync_error'
  | 'unavailable';

export interface ConnectionDescriptor {
  id: string;
  name: string;
  category: 'identity' | 'documents' | 'search';
  connected: boolean;
  status: 'not_configured' | 'guest_boundary' | 'offline' | 'active';
  endpoint: string;
  capabilities: LocalizedText[];
  permissionsGranted: string[];
  boundaryNote: LocalizedText;
}

export interface HubState {
  schemaVersion: number;
  preferences: HubPreferences;
  favoriteAppIds: string[];
  pinnedAppIds: string[];
  customShortcuts: CustomShortcut[];
  externalSites: ExternalSite[];
  atlasLinks: AtlasLink[];
  atlasPositions: Record<string, AtlasNodePosition>;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  activityHistory: ActivityEvent[];
  recentSearches: string[];
  plannerTasks: PlannerTask[];
  inboxItems: InboxItem[];
  localDocuments: LocalDocument[];
  customFlows: FlowDefinition[];
  focusSession: FocusSessionState;
  habits?: HabitItem[];
  timeBlocks?: TimeBlock[];
  focusLogs?: FocusLogEntry[];
  documentTemplates?: DocumentTemplate[];
}

export type PrimarySection =
  | 'gateway'
  | 'boards'
  | 'directory'
  | 'workspace'
  | 'organize'
  | 'system';

export type OrganizeTab = 'planner' | 'inbox' | 'documents' | 'flows';
export type SystemTab = 'account' | 'connections' | 'settings' | 'about';

export interface ParsedRoute {
  section: PrimarySection;
  personalMode: PersonalMode;
  organizeTab: OrganizeTab;
  systemTab: SystemTab;
  appId?: string;
  workspaceId?: string;
  path: string;
}
