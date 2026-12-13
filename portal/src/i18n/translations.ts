import type {
  AppCategory,
  ExternalSiteKind,
  InboxItemKind,
  Locale,
  LocalizedText,
  TaskPriority,
  TaskRecurrence,
  WorkspacePurpose,
} from '../types/hub';

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.en;
}

export function formatDateLocalized(isoDate: string, locale: Locale): string {
  try {
    const parsed = isoDate.length === 10 ? new Date(`${isoDate}T12:00:00`) : new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    const tag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';
    return new Intl.DateTimeFormat(tag, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return isoDate;
  }
}

export function formatTimeLocalized(isoTimestamp: string, locale: Locale): string {
  try {
    const parsed = new Date(isoTimestamp);
    if (Number.isNaN(parsed.getTime())) return '';
    const tag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';
    return new Intl.DateTimeFormat(tag, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  } catch {
    return '';
  }
}

export const CATEGORY_LABELS: Record<AppCategory, LocalizedText> = {
  writing: { en: 'Writing', de: 'Schreiben', ko: '집필' },
  visual: { en: 'Visual', de: 'Visuell', ko: '시각화' },
  utilities: { en: 'Utilities', de: 'Werkzeuge', ko: '유틸리티' },
  study: { en: 'Study & Language', de: 'Lernen & Sprache', ko: '학습 및 언어' },
  media: { en: 'Media', de: 'Medien', ko: '미디어' },
  games: { en: 'Games & Strategy', de: 'Spiele & Strategie', ko: '게임 및 전략' },
};

export const WORKSPACE_PURPOSE_LABELS: Record<WorkspacePurpose, LocalizedText> = {
  university: { en: 'University Studies', de: 'Studium', ko: '대학 학습' },
  language: { en: 'Language Learning', de: 'Sprachenlernen', ko: '언어 학습' },
  research: { en: 'Research', de: 'Forschung', ko: '연구' },
  writing: { en: 'Writing', de: 'Schreiben', ko: '집필' },
  productivity: { en: 'Personal Productivity', de: 'Produktivität', ko: '개인 생산성' },
  faith: { en: 'Faith & Bible Study', de: 'Glaube & Bibelstudium', ko: '신앙 및 성경 공부' },
  creative: { en: 'Creative Projects', de: 'Kreativprojekte', ko: '창작 프로젝트' },
  fitness: { en: 'Fitness', de: 'Fitness', ko: '피트니스' },
  entertainment: { en: 'Entertainment', de: 'Unterhaltung', ko: '여가' },
  project: { en: 'Individual Project', de: 'Einzelprojekt', ko: '개별 프로젝트' },
};

export const INBOX_KIND_LABELS: Record<InboxItemKind, LocalizedText> = {
  note: { en: 'Note', de: 'Notiz', ko: '메모' },
  task: { en: 'Task', de: 'Aufgabe', ko: '할 일' },
  idea: { en: 'Idea', de: 'Idee', ko: '아이디어' },
  link: { en: 'Link', de: 'Link', ko: '링크' },
  reminder: { en: 'Reminder', de: 'Erinnerung', ko: '알림' },
};

export const PRIORITY_LABELS: Record<TaskPriority, LocalizedText> = {
  high: { en: 'High priority', de: 'Hohe Priorität', ko: '높은 우선순위' },
  medium: { en: 'Medium priority', de: 'Mittlere Priorität', ko: '보통 우선순위' },
  normal: { en: 'Normal priority', de: 'Normale Priorität', ko: '일반 우선순위' },
};

export const RECURRENCE_LABELS: Record<TaskRecurrence, LocalizedText> = {
  none: { en: 'One-time', de: 'Einmalig', ko: '반복 없음' },
  daily: { en: 'Daily', de: 'Täglich', ko: '매일' },
  weekdays: { en: 'Weekdays', de: 'Werktags', ko: '평일마다' },
  weekly: { en: 'Weekly', de: 'Wöchentlich', ko: '매주' },
};

export const EXTERNAL_SITE_KIND_LOCALIZED: Record<ExternalSiteKind, LocalizedText> = {
  reference: { en: 'Reference', de: 'Referenz', ko: '참고 자료' },
  tool: { en: 'Web Tool', de: 'Web-Tool', ko: '웹 도구' },
  portal: { en: 'Portal', de: 'Portal', ko: '포털' },
  docs: { en: 'Docs', de: 'Dokumentation', ko: '문서' },
  community: { en: 'Community', de: 'Community', ko: '커뮤니티' },
};

export interface Dictionary {
  nav: {
    gateway: string;
    directory: string;
    workspace: string;
    organize: string;
    system: string;
    command: string;
    menu: string;
    close: string;
    quickJump: string;
  };
  gateway: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    returningTitle: string;
    returningResume: string;
    returningOpenTasks: string;
    returningInboxWaiting: string;
    indexTitle: string;
    indexSubtitle: string;
    viewAllDirectory: string;
    clustersTitle: string;
    clustersSubtitle: string;
    runClusterFlow: string;
    createClusterWorkspace: string;
    updatesTitle: string;
    updatesSubtitle: string;
    accountNoticeTitle: string;
    accountNoticeBody: string;
    accountPortalLink: string;
    footerAbout: string;
    footerDirectory: string;
    footerAccount: string;
    footerSettings: string;
    footerPrivacyNote: string;
  };
  directory: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    filterAllAccount: string;
    filterNoAccount: string;
    filterOfflineOnly: string;
    filterFavorites: string;
    sortCanonical: string;
    sortAlpha: string;
    sortRecent: string;
    resultsCount: string;
    emptyTitle: string;
    emptyBody: string;
    resetFilters: string;
    launch: string;
    details: string;
    pin: string;
    unpin: string;
    favorite: string;
    unfavorite: string;
    share: string;
    copied: string;
    noAccountNeeded: string;
    optionalAccount: string;
    accountRequired: string;
    offlineReady: string;
    onlineOnly: string;
    available: string;
    preview: string;
    deepLinks: string;
    features: string;
    relatedApps: string;
    capabilities: string;
    documentation: string;
    canonicalId: string;
    inWorkspaces: string;
    addToWorkspace: string;
    createTaskForApp: string;
    relatedFlows: string;
  };
  modes: {
    today: string;
    focus: string;
    workspace: string;
    todaySubtitle: string;
    focusSubtitle: string;
    workspaceSubtitle: string;
    scopeAllWorkspaces: string;
    resurfaceTitle: string;
    resurfacePausedFocus: string;
    resurfaceOverdue: string;
    resurfaceDueToday: string;
    resurfaceInbox: string;
    resurfaceRecentDoc: string;
    recommendedTitle: string;
    recommendedBasis: string;
    recommendedFlowLabel: string;
    quickLaunch: string;
    continueTitle: string;
    prioritiesTitle: string;
    quickCaptureTitle: string;
    captureToInbox: string;
    captureToPlanner: string;
    activeWorkspacesTitle: string;
    addShortcut: string;
    shortcutLabel: string;
    shortcutUrl: string;
    shortcutValidation: string;
    saveShortcut: string;
    noPinnedTitle: string;
    noPinnedBody: string;
    noHistoryTitle: string;
    noHistoryBody: string;
    historyPaused: string;
    clearHistory: string;
    noPrioritiesTitle: string;
    noPrioritiesBody: string;
    openPlanner: string;
    openDirectory: string;
    openInbox: string;
    capturePlaceholder: string;
    captureAction: string;
    focusGoalPlaceholder: string;
    focusSelectTask: string;
    focusSelectWorkspace: string;
    focusCompleteActiveTask: string;
    focusStart: string;
    focusPause: string;
    focusReset: string;
    focusExit: string;
    focusToolsTitle: string;
    focusCaptureHint: string;
    createWorkspace: string;
    workspaceTemplatesTitle: string;
    workspaceTemplatesSubtitle: string;
    useTemplate: string;
    importWorkspace: string;
    exportWorkspace: string;
    focusWorkspace: string;
    workspaceNamePlaceholder: string;
    workspaceNameRequired: string;
    workspaceDescPlaceholder: string;
    archiveWorkspace: string;
    archivedLabel: string;
    restoreWorkspace: string;
    noWorkspacesTitle: string;
    noWorkspacesBody: string;
    attachedApps: string;
    savedLinks: string;
    addLink: string;
    linkLabel: string;
    linkUrl: string;
    workspaceTasksEmpty: string;
    workspaceAddTaskPlaceholder: string;
    workspaceDocsTitle: string;
    workspaceDocsEmpty: string;
    workspaceNewDoc: string;
    workspaceFlowsTitle: string;
    appsCountUnit: string;
  };
  organize: {
    planner: string;
    inbox: string;
    documents: string;
    flows: string;
    plannerTitle: string;
    plannerSubtitle: string;
    addTaskPlaceholder: string;
    addTaskBtn: string;
    allTasks: string;
    todayAndOverdue: string;
    highPriority: string;
    completedTasks: string;
    noWorkspace: string;
    noLinkedApp: string;
    reminderLabel: string;
    overdueTag: string;
    emptyTasksTitle: string;
    emptyTasksBody: string;
    focusThisTask: string;
    inboxTitle: string;
    inboxSubtitle: string;
    inboxBodyPlaceholder: string;
    inboxUrlPlaceholder: string;
    promoteToPlanner: string;
    saveAsDocument: string;
    saveToWorkspaceLinks: string;
    saveAsShortcut: string;
    emptyInboxTitle: string;
    emptyInboxBody: string;
    docsTitle: string;
    docsSubtitle: string;
    docsSearchPlaceholder: string;
    docsBoundaryNote: string;
    docsOwnerScopeLabel: string;
    docsUnsavedChanges: string;
    docsWorkspaceLabel: string;
    docsAppLabel: string;
    newDocument: string;
    docTitlePlaceholder: string;
    docContentPlaceholder: string;
    saveRevision: string;
    revisions: string;
    restoreRevision: string;
    exportMarkdown: string;
    exportJson: string;
    emptyDocsTitle: string;
    emptyDocsBody: string;
    flowsTitle: string;
    flowsSubtitle: string;
    runFlow: string;
    activeFlowRunnerTitle: string;
    activeFlowRunnerHint: string;
    markStepDone: string;
    closeRunner: string;
    createFlow: string;
    flowNamePlaceholder: string;
    flowDescPlaceholder: string;
    flowPickAppsOrLinks: string;
    stepsLabel: string;
    builtInLabel: string;
    customLabel: string;
  };
  system: {
    account: string;
    connections: string;
    settings: string;
    about: string;
    accountTitle: string;
    accountSubtitle: string;
    accountLocalSessionTitle: string;
    accountLocalSessionBody: string;
    accountLocalNameLabel: string;
    accountLocalNamePlaceholder: string;
    accountLocalNameHint: string;
    accountStateModelTitle: string;
    accountCurrentTag: string;
    guestBadge: string;
    offlineBadge: string;
    onlineBadge: string;
    connectionsTitle: string;
    connectionsSubtitle: string;
    connectionsCapabilities: string;
    connectionsPermissions: string;
    connectionsNoneGranted: string;
    connectionsGuestStatus: string;
    connectionsOptInStatus: string;
    settingsTitle: string;
    settingsSubtitle: string;
    languageLabel: string;
    themeLabel: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    startSurfaceLabel: string;
    startGateway: string;
    startToday: string;
    homeModulesLabel: string;
    privacyDataLabel: string;
    recordHistoryLabel: string;
    reducedMotionLabel: string;
    exportBackup: string;
    importBackup: string;
    resetPrefs: string;
    resetConfirm: string;
    aboutTitle: string;
    aboutSubtitle: string;
    aboutArchitectureBody: string;
    offlineTruthTitle: string;
    offlineAvailableTitle: string;
    offlineRequiresNetTitle: string;
    offlineAvailableItems: string[];
    offlineRequiresNetItems: string[];
  };
  command: {
    placeholder: string;
    noResults: string;
    recentSearches: string;
    groupApps: string;
    groupSites: string;
    groupTasks: string;
    groupInbox: string;
    groupCommands: string;
    groupPages: string;
    groupWorkspaces: string;
    groupShortcuts: string;
    groupDocs: string;
    hintNavigate: string;
    hintSelect: string;
    hintClose: string;
    openExternal: string;
  };
  toasts: {
    shortcutSaved: string;
    shortcutRemoved: string;
    workspaceCreated: string;
    workspaceImported: string;
    workspaceArchived: string;
    taskDeleted: string;
    taskRecurringNext: string;
    capturedInbox: string;
    inboxRemoved: string;
    movedToPlanner: string;
    savedToDocs: string;
    savedToWorkspace: string;
    savedToShortcuts: string;
    docCreated: string;
    docSaved: string;
    docRestored: string;
    docDeleted: string;
    flowPrepared: string;
    flowCreated: string;
    historyCleared: string;
    backupImported: string;
    prefsReset: string;
    focusCompleted: string;
    siteSaved: string;
    siteRemoved: string;
    syncedFromOtherTab: string;
    draftDiscarded: string;
  };
  hub: {
    skipToMain: string;
    appsMetricLabel: string;
    externalSiteSingular: string;
    externalSitePlural: string;
    addSiteShort: string;
    addExternalSite: string;
    shelfSubtitle: string;
    shelfFilterLabel: string;
    pinnedAndSites: string;
    emptyShelfTitle: string;
    emptyShelfBody: string;
    showAllApps: string;
    showFewerApps: string;
    siteBadge: string;
    deskLabel: string;
    desksTitle: string;
    desksSubtitle: string;
    manageAllDesks: string;
    newDesk: string;
    appSingular: string;
    appPlural: string;
    openTaskSingular: string;
    openTaskPlural: string;
    addSiteToDesk: string;
    openDesk: string;
    deskAppsHeading: string;
    deskAppsEmpty: string;
    deskSitesHeading: string;
    deskSitesEmpty: string;
    addSiteInline: string;
    methodChecklistHeading: string;
    startRun: string;
    restartRun: string;
    openTasksHeading: string;
    deskTasksEmpty: string;
    starterDesksLabel: string;
    adoptAsDesk: string;
    bundledAppsHeading: string;
    includedChecklistHeading: string;
    connectedSitesAndLinks: string;
    saveToSites: string;
    methodsTab: string;
    workbenchInstrumentsLabel: string;
    workbenchRailLabel: string;
    focusChronometer: string;
    fullView: string;
    quickCaptureHeading: string;
    captureModeInbox: string;
    captureModeTask: string;
    captureModeSite: string;
    capturePlaceholderSite: string;
    capturePlaceholderTask: string;
    capturePlaceholderInbox: string;
    captureEmptyError: string;
    captureInvalidUrlError: string;
    captureSubmitLabel: string;
    railManage: string;
    railDesksEmpty: string;
    launchDockHeading: string;
    railDockEmpty: string;
    siteModalAriaLabel: string;
    siteModalTitle: string;
    siteModalSubtitle: string;
    siteNameLabel: string;
    siteNamePlaceholder: string;
    siteKindLabel: string;
    siteUrlLabel: string;
    siteDescLabel: string;
    siteDescPlaceholder: string;
    siteDeskLabel: string;
    siteDeskGeneralOption: string;
    siteUrlInvalidError: string;
    siteSaveFailedError: string;
    saveSiteBtn: string;
    returningGreeting: string;
    returningSubtitle: string;
    returningFavoritesAndSites: string;
    returningAttentionTitle: string;
    returningAllClear: string;
    returningOpenWorkbench: string;
    returningExploreCatalogue: string;
    draftRestoredBadge: string;
    draftAutoSavedNote: string;
    discardDraft: string;
    syncConflictBanner: string;
    syncLoadLatest: string;
    syncKeepLocal: string;
  };
  common: {
    offlineBanner: string;
    undo: string;
    cancel: string;
    save: string;
    delete: string;
    edit: string;
    open: string;
    launchExternal: string;
    activityAppLaunch: string;
    activityResourceOpen: string;
    activityWorkspaceVisit: string;
    activityShortcutLaunch: string;
    activityFlowRun: string;
    all: string;
    none: string;
    today: string;
    clearSearch: string;
  };
}

export const TRANSLATIONS = {} as Record<Locale, Dictionary>;
