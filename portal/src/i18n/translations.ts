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

export const TRANSLATIONS: Record<Locale, Dictionary> = {
  en: {
    nav: {
      gateway: 'Home',
      directory: 'Directory',
      workspace: 'Workbench',
      organize: 'Organize',
      system: 'System',
      command: 'Command',
      menu: 'Menu',
      close: 'Close',
      quickJump: 'Quick jump',
    },
    gateway: {
      eyebrow: 'THIEPN Application Ecosystem · Catalogue V3.1',
      headline: 'One coherent gateway to every THIEPN tool.',
      subheadline:
        'Discover and launch all 14 public THIEPN applications directly on thiepn.dev, or switch into your offline-first personal hub for daily priorities, workspaces, and focused work.',
      primaryCta: 'Explore Directory',
      secondaryCta: 'Open Today Mode',
      returningTitle: 'Continue where you left off',
      returningResume: 'Open Today',
      returningOpenTasks: 'open tasks',
      returningInboxWaiting: 'in Inbox',
      indexTitle: 'Approved V3.1 Catalogue',
      indexSubtitle: 'All 14 public applications in canonical order. Launch immediately—no account required to explore.',
      viewAllDirectory: 'Filter & inspect all 14 apps',
      clustersTitle: 'How the tools fit together',
      clustersSubtitle: 'Independent applications designed to complement each other without locking your work into a monolith.',
      runClusterFlow: 'Run routine',
      createClusterWorkspace: 'Start workspace',
      updatesTitle: 'Ecosystem notes',
      updatesSubtitle: 'Factual architecture and catalogue updates.',
      accountNoticeTitle: 'Guest-first with explicit THIEPN Account boundaries',
      accountNoticeBody:
        'Explore every public application and organize local workspaces without signing in. THIEPN Account remains the dedicated service for identity, consent, and future authorized synchronization.',
      accountPortalLink: 'Open THIEPN Account',
      footerAbout: 'About THIEPN',
      footerDirectory: 'Application Directory',
      footerAccount: 'THIEPN Account',
      footerSettings: 'Settings & Data',
      footerPrivacyNote: 'Zero tracking · Local-first persistence · No private content index',
    },
    directory: {
      title: 'Application Directory',
      subtitle: 'Browse, search, and launch the 14 approved THIEPN V3.1 applications on thiepn.dev.',
      searchPlaceholder: 'Search by name, capability, tag, or language...',
      allCategories: 'All',
      filterAllAccount: 'Any account',
      filterNoAccount: 'No account needed',
      filterOfflineOnly: 'Offline capable',
      filterFavorites: 'Favorites',
      sortCanonical: 'Canonical V3.1',
      sortAlpha: 'A–Z',
      sortRecent: 'Recently launched',
      resultsCount: 'applications',
      emptyTitle: 'No matching applications',
      emptyBody: 'Try clearing a filter or searching by category, tag, or capability.',
      resetFilters: 'Reset filters',
      launch: 'Launch',
      details: 'Inspect',
      pin: 'Pin',
      unpin: 'Pinned',
      favorite: 'Favorite',
      unfavorite: 'Favorited',
      share: 'Share link',
      copied: 'Link copied',
      noAccountNeeded: 'No account needed',
      optionalAccount: 'Optional account',
      accountRequired: 'Account required',
      offlineReady: 'Offline capable',
      onlineOnly: 'Requires connection',
      available: 'Available',
      preview: 'Preview',
      deepLinks: 'Direct deep links',
      features: 'Key capabilities',
      relatedApps: 'Complementary applications',
      capabilities: 'Integration contract',
      documentation: 'Documentation',
      canonicalId: 'Canonical ID',
      inWorkspaces: 'Workspace membership',
      addToWorkspace: 'Add to workspace',
      createTaskForApp: 'Plan a task with this app',
      relatedFlows: 'Workflows using this app',
    },
    modes: {
      today: 'Today',
      focus: 'Focus',
      workspace: 'Workspaces',
      todaySubtitle: 'Daily priorities, recent launches, pinned tools, and quick capture.',
      focusSubtitle: 'Concentrate on one task or project with only the tools you need.',
      workspaceSubtitle: 'Organize applications, links, tasks, and local documents around distinct areas of life.',
      scopeAllWorkspaces: 'All workspaces',
      resurfaceTitle: 'Needs attention',
      resurfacePausedFocus: 'Paused focus session',
      resurfaceOverdue: 'Overdue task',
      resurfaceDueToday: 'Due today',
      resurfaceInbox: 'Inbox items waiting',
      resurfaceRecentDoc: 'Recent document',
      recommendedTitle: 'Complementary for your current tools',
      recommendedBasis: 'Based on your local apps & workspaces',
      recommendedFlowLabel: 'Suggested routine',
      quickLaunch: 'Quick Launch & Shortcuts',
      continueTitle: 'Continue & Recent Activity',
      prioritiesTitle: 'Today’s Priorities',
      quickCaptureTitle: 'Quick Capture',
      captureToInbox: 'To Inbox',
      captureToPlanner: 'Direct to Planner',
      activeWorkspacesTitle: 'Active Workspaces',
      addShortcut: 'Add shortcut',
      shortcutLabel: 'Shortcut title',
      shortcutUrl: 'Destination URL or app deep link',
      shortcutValidation: 'Enter both a shortcut title and destination URL.',
      saveShortcut: 'Save shortcut',
      noPinnedTitle: 'No pinned apps or shortcuts yet',
      noPinnedBody: 'Pin apps from the Directory or add a custom shortcut for one-click access.',
      noHistoryTitle: 'No recorded activity yet',
      noHistoryBody: 'When you launch an app, open a workspace, or edit a local document, it appears here honestly.',
      historyPaused: 'Activity history recording is paused in Settings.',
      clearHistory: 'Clear history',
      noPrioritiesTitle: 'Your priority list is clear',
      noPrioritiesBody: 'Add a task in Planner or capture one above to structure your day.',
      openPlanner: 'Open Planner',
      openDirectory: 'Browse Directory',
      openInbox: 'Open Inbox',
      capturePlaceholder: 'Capture a note, task, idea, or link...',
      captureAction: 'Capture',
      focusGoalPlaceholder: 'What are you focusing on right now?',
      focusSelectTask: 'Link to an open task',
      focusSelectWorkspace: 'Load tools from workspace',
      focusCompleteActiveTask: 'Mark task complete',
      focusStart: 'Start session',
      focusPause: 'Pause',
      focusReset: 'Reset',
      focusExit: 'Return to Today',
      focusToolsTitle: 'Scoped tools for this session',
      focusCaptureHint: 'Park a distraction in Inbox without leaving Focus mode',
      createWorkspace: 'New workspace',
      workspaceTemplatesTitle: 'Start from a template',
      workspaceTemplatesSubtitle: 'Pre-configured V3.1 app combinations you can customize or archive anytime.',
      useTemplate: 'Use template',
      importWorkspace: 'Import JSON',
      exportWorkspace: 'Export JSON',
      focusWorkspace: 'Focus',
      workspaceNamePlaceholder: 'Workspace name (e.g., University Studies)',
      workspaceNameRequired: 'Workspace name is required.',
      workspaceDescPlaceholder: 'Short purpose or notes for this workspace',
      archiveWorkspace: 'Archive',
      archivedLabel: 'Archived',
      restoreWorkspace: 'Restore',
      noWorkspacesTitle: 'Create your first workspace',
      noWorkspacesBody: 'Group THIEPN applications, reference links, documents, and tasks by life area—or start from a template below.',
      attachedApps: 'Workspace applications',
      savedLinks: 'Saved links & resources',
      addLink: 'Add link',
      linkLabel: 'Link title',
      linkUrl: 'https://...',
      workspaceTasksEmpty: 'No tasks linked to this workspace yet.',
      workspaceAddTaskPlaceholder: 'Add a task to this workspace...',
      workspaceDocsTitle: 'Workspace documents',
      workspaceDocsEmpty: 'No local documents linked to this workspace yet.',
      workspaceNewDoc: 'New document',
      workspaceFlowsTitle: 'Matching routines',
      appsCountUnit: 'apps',
    },
    organize: {
      planner: 'Planner',
      inbox: 'Inbox',
      documents: 'Documents',
      flows: 'Flows',
      plannerTitle: 'Daily Planner',
      plannerSubtitle: 'Keep tasks, recurring routines, reminders, and workspace actions connected to your tools.',
      addTaskPlaceholder: 'Add a task or priority...',
      addTaskBtn: 'Add task',
      allTasks: 'Open',
      todayAndOverdue: 'Today & overdue',
      highPriority: 'High priority',
      completedTasks: 'Completed',
      noWorkspace: 'No workspace',
      noLinkedApp: 'No linked app',
      reminderLabel: 'Reminder',
      overdueTag: 'Overdue',
      emptyTasksTitle: 'No tasks in this view',
      emptyTasksBody: 'Add a task above or promote a captured item from your Inbox.',
      focusThisTask: 'Focus',
      inboxTitle: 'Quick Capture & Inbox',
      inboxSubtitle: 'Capture notes, tasks, ideas, links, and reminders immediately—triage them to their destination when ready.',
      inboxBodyPlaceholder: 'Optional note details...',
      inboxUrlPlaceholder: 'Optional URL (https://...)',
      promoteToPlanner: 'Move to Planner',
      saveAsDocument: 'Save to Documents',
      saveToWorkspaceLinks: 'Add to workspace links',
      saveAsShortcut: 'Save as shortcut',
      emptyInboxTitle: 'Inbox is clear',
      emptyInboxBody: 'Captured thoughts, links, and reminders land here until you organize or remove them.',
      docsTitle: 'Documents & Local Resources',
      docsSubtitle: 'Discover, link to workspaces, export, and restore revisions for local Hub documents while respecting THIEPN Office boundaries.',
      docsSearchPlaceholder: 'Search local documents...',
      docsBoundaryNote: 'Local Hub documents stay in your browser storage with revision history and export. Full long-form drafting belongs in Manuscript or Notes.',
      docsOwnerScopeLabel: 'Owner scope',
      docsUnsavedChanges: 'Unsaved changes',
      docsWorkspaceLabel: 'Workspace',
      docsAppLabel: 'Companion app',
      newDocument: 'New document',
      docTitlePlaceholder: 'Document title',
      docContentPlaceholder: 'Write structured notes, outlines, or reference text...',
      saveRevision: 'Save revision',
      revisions: 'Revision history',
      restoreRevision: 'Restore',
      exportMarkdown: 'Export Markdown',
      exportJson: 'Export JSON',
      emptyDocsTitle: 'No local documents yet',
      emptyDocsBody: 'Create a Hub reference document or promote an item from Inbox. Revisions are tracked automatically on save.',
      flowsTitle: 'Cross-Application Flows',
      flowsSubtitle: 'Explicit, step-by-step multi-app launch routines—no hidden automation or fabricated cross-app syncing.',
      runFlow: 'Start checklist',
      activeFlowRunnerTitle: 'Active flow checklist',
      activeFlowRunnerHint: 'Open each step directly in sequence and check off as you go.',
      markStepDone: 'Done',
      closeRunner: 'Finish routine',
      createFlow: 'New flow',
      flowNamePlaceholder: 'Flow name (e.g., Thesis Morning Routine)',
      flowDescPlaceholder: 'Describe what this workflow opens',
      flowPickAppsOrLinks: 'Select apps or deep links in launch order',
      stepsLabel: 'steps',
      builtInLabel: 'Standard routine',
      customLabel: 'Custom flow',
    },
    system: {
      account: 'THIEPN Account',
      connections: 'Connections',
      settings: 'Settings',
      about: 'About & Status',
      accountTitle: 'THIEPN Account',
      accountSubtitle: 'Identity, authorization, consent, and supported sync live strictly within THIEPN Account.',
      accountLocalSessionTitle: 'Local-First Guest Session',
      accountLocalSessionBody:
        'THIEPN Hub preserves the strict separation between Hub orchestration and THIEPN Account identity. No parallel login system or unapproved third-party identity provider is created here. All personal workspaces, planner items, inbox captures, and documents remain safely in local browser storage until connected to a live THIEPN Account session.',
      accountLocalNameLabel: 'Local Greeting Name (stored locally only)',
      accountLocalNamePlaceholder: 'Optional name for Today mode...',
      accountLocalNameHint: 'Never sent to any server. You can export or clear all local data at any time in Settings.',
      accountStateModelTitle: 'Account & Session State Model',
      accountCurrentTag: 'Current',
      guestBadge: 'Guest Mode (Local-First)',
      offlineBadge: 'Offline',
      onlineBadge: 'Online',
      connectionsTitle: 'Connections & Integrations',
      connectionsSubtitle: 'Transparent overview of integration contracts, granted permissions, and privacy boundaries.',
      connectionsCapabilities: 'Supported capabilities',
      connectionsPermissions: 'Permissions granted',
      connectionsNoneGranted: 'None granted (guest mode)',
      connectionsGuestStatus: 'Guest boundary (not signed in)',
      connectionsOptInStatus: 'Not connected · Opt-in only',
      settingsTitle: 'Settings & Personalization',
      settingsSubtitle: 'Configure locale, appearance, personal home modules, history controls, and local data backup.',
      languageLabel: 'Language & Locale',
      themeLabel: 'Appearance',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      startSurfaceLabel: 'Default start view',
      startGateway: 'Home & Launcher',
      startToday: 'Workbench (Today)',
      homeModulesLabel: 'Today mode visibility',
      privacyDataLabel: 'Privacy, History & Backup',
      recordHistoryLabel: 'Record local activity history',
      reducedMotionLabel: 'Reduce interface motion',
      exportBackup: 'Export Hub backup (JSON)',
      importBackup: 'Import backup (JSON)',
      resetPrefs: 'Reset local preferences',
      resetConfirm: 'Confirm reset',
      aboutTitle: 'About THIEPN Hub',
      aboutSubtitle: 'Architecture, V3.1 catalogue governance, offline capabilities, and privacy commitments.',
      aboutArchitectureBody:
        'THIEPN Hub serves as the public gateway, canonical V3.1 directory (14 approved applications on *.thiepn.dev), and local-first personal coordination workspace. Every application remains independent, preserving clear security, privacy, and ownership boundaries.',
      offlineTruthTitle: 'What works offline vs. what requires connectivity',
      offlineAvailableTitle: 'Available offline inside THIEPN Hub',
      offlineRequiresNetTitle: 'Requires network connectivity',
      offlineAvailableItems: [
        'Full V3.1 14-application directory, metadata & search',
        'Favorites, pinned applications & custom shortcuts',
        'Workspaces, templates, recurring Planner tasks, Focus timer & Inbox',
        'Local Hub Documents, revision restore & Markdown/JSON export',
        'Language (EN/DE/KO), theme, workspace bundles & local activity history',
      ],
      offlineRequiresNetItems: [
        'First-time loading of external *.thiepn.dev applications',
        'Live THIEPN Account sign-in and remote synchronization',
        'External documentation pages and saved third-party links',
      ],
    },
    command: {
      placeholder: 'Search apps, sites, tasks, workspaces, docs, or type a command...',
      noResults: 'No matching applications, sites, tasks, workspaces, or commands.',
      recentSearches: 'Recent searches',
      groupApps: 'Applications (V3.1)',
      groupSites: 'External Sites & Tools',
      groupTasks: 'Open Tasks',
      groupInbox: 'Inbox Items',
      groupCommands: 'Actions & Commands',
      groupPages: 'Hub Navigation',
      groupWorkspaces: 'Workspaces',
      groupShortcuts: 'Saved Shortcuts',
      groupDocs: 'Local Documents',
      hintNavigate: 'Navigate',
      hintSelect: 'Select',
      hintClose: 'Close',
      openExternal: 'Launch',
    },
    toasts: {
      shortcutSaved: 'Shortcut saved',
      shortcutRemoved: 'Shortcut removed',
      workspaceCreated: 'Workspace created',
      workspaceImported: 'Workspace bundle imported',
      workspaceArchived: 'Workspace archived',
      taskDeleted: 'Task deleted',
      taskRecurringNext: 'Completed · next occurrence scheduled',
      capturedInbox: 'Captured to Inbox',
      inboxRemoved: 'Removed from Inbox',
      movedToPlanner: 'Moved to Planner',
      savedToDocs: 'Saved to Local Documents',
      savedToWorkspace: 'Added to Workspace links',
      savedToShortcuts: 'Saved to Quick Shortcuts',
      docCreated: 'Document created',
      docSaved: 'Document revision saved',
      docRestored: 'Previous revision restored',
      docDeleted: 'Document deleted',
      flowPrepared: 'Flow checklist ready',
      flowCreated: 'Custom flow created',
      historyCleared: 'Local activity history cleared',
      backupImported: 'Hub backup imported',
      prefsReset: 'Local preferences reset to defaults',
      focusCompleted: 'Focus session completed',
      siteSaved: 'Website saved',
      siteRemoved: 'Website removed',
      syncedFromOtherTab: 'Synced latest changes from another tab',
      draftDiscarded: 'Unsaved draft discarded',
    },
    hub: {
      skipToMain: 'Skip to main content',
      appsMetricLabel: '14 V3.1 Apps',
      externalSiteSingular: 'External Site',
      externalSitePlural: 'External Sites',
      addSiteShort: 'Add Site',
      addExternalSite: 'Add External Site',
      shelfSubtitle:
        'Launch any of the 14 THIEPN applications or keep your own external websites and web tools on the same shelf.',
      shelfFilterLabel: 'Filter Launch Shelf',
      pinnedAndSites: 'Pinned & Sites',
      emptyShelfTitle: 'No pinned apps or saved external websites yet.',
      emptyShelfBody: 'Pin any THIEPN app from the shelf or add external tools you use every day.',
      showAllApps: 'Show all 14 apps',
      showFewerApps: 'Show compact shelf',
      siteBadge: 'SITE',
      deskLabel: 'Desk',
      desksTitle: 'Workspace Desks',
      desksSubtitle:
        'Bring THIEPN apps, external websites, and reusable step-by-step checklists together into dedicated desks for each project or study area.',
      manageAllDesks: 'Manage All Desks',
      newDesk: 'New Desk',
      appSingular: 'app',
      appPlural: 'apps',
      openTaskSingular: 'open task',
      openTaskPlural: 'open tasks',
      addSiteToDesk: 'Add Site to Desk',
      openDesk: 'Open Desk',
      deskAppsHeading: 'THIEPN Apps in this Desk',
      deskAppsEmpty: 'No apps attached yet. Open the Desk to pick apps from the V3.1 catalogue.',
      deskSitesHeading: 'Connected External Sites & Tools',
      deskSitesEmpty: 'Add external references, university portals, or web tools directly to this Desk.',
      addSiteInline: '+ Add site',
      methodChecklistHeading: 'Method Checklist',
      startRun: 'Start Run',
      restartRun: 'Restart',
      openTasksHeading: 'Open Tasks',
      deskTasksEmpty: 'No open tasks assigned to this Desk.',
      starterDesksLabel: 'Starter Desks',
      adoptAsDesk: 'Adopt as My Desk',
      bundledAppsHeading: 'Bundled THIEPN Applications',
      includedChecklistHeading: 'Included Method Checklist',
      connectedSitesAndLinks: 'Connected External Sites & Links',
      saveToSites: 'Save to Sites',
      methodsTab: 'Methods',
      workbenchInstrumentsLabel: 'Workbench instruments',
      workbenchRailLabel: 'Workbench instrument rail',
      focusChronometer: 'Focus Chronometer',
      fullView: 'Full view',
      quickCaptureHeading: 'Quick Capture',
      captureModeInbox: 'Inbox',
      captureModeTask: 'Task',
      captureModeSite: 'Site',
      capturePlaceholderSite: 'Paste website URL to save to Hub...',
      capturePlaceholderTask: 'Add priority task for today...',
      capturePlaceholderInbox: 'Drop note, idea, or URL to Inbox...',
      captureEmptyError: 'Enter a note, task, or website URL.',
      captureInvalidUrlError: 'Enter a valid domain or URL (e.g. docs.python.org).',
      captureSubmitLabel: 'Submit quick capture',
      railManage: 'Manage',
      railDesksEmpty:
        'Create a Workspace Desk to combine apps, external sites, checklists, docs, and tasks.',
      launchDockHeading: 'Launch Dock',
      railDockEmpty:
        'Pin THIEPN apps or save external sites from the Hub Home for instant launching here.',
      siteModalAriaLabel: 'Add external website or tool',
      siteModalTitle: 'Add website or external tool',
      siteModalSubtitle: 'Place any site on your Hub Launch Shelf or attach it to a Workspace Desk.',
      siteNameLabel: 'Site or tool name',
      siteNamePlaceholder: 'e.g., MDN Web Docs, University LMS, GitHub',
      siteKindLabel: 'Category',
      siteUrlLabel: 'Destination URL',
      siteDescLabel: 'Short note (optional)',
      siteDescPlaceholder: 'How you use this tool alongside THIEPN',
      siteDeskLabel: 'Assign to Workspace Desk (optional)',
      siteDeskGeneralOption: 'General Launch Shelf (all desks)',
      siteUrlInvalidError: 'Enter a valid website domain or URL (e.g., developer.mozilla.org).',
      siteSaveFailedError: 'Could not save this website. Check the URL and try again.',
      saveSiteBtn: 'Save Site',
      returningGreeting: 'Welcome back',
      returningSubtitle: 'Your pinned tools, external sites, active desks, and unfinished work in one place.',
      returningFavoritesAndSites: 'Favorites, Pinned & Sites',
      returningAttentionTitle: 'Continue & Needs Attention',
      returningAllClear: 'No unfinished tasks or pending items right now.',
      returningOpenWorkbench: 'Open Workbench',
      returningExploreCatalogue: 'Browse 14 Apps',
      draftRestoredBadge: 'Unsaved draft restored',
      draftAutoSavedNote: 'Draft saved locally',
      discardDraft: 'Discard draft',
      syncConflictBanner:
        'Another THIEPN Hub tab saved newer changes. Choose which version to keep so nothing is silently overwritten.',
      syncLoadLatest: 'Load newer tab changes',
      syncKeepLocal: 'Keep this tab',
    },
    common: {
      offlineBanner: 'You are currently offline. Local Hub views, workspaces, planner, inbox, and saved documents remain available; external app launches require connectivity unless previously cached.',
      undo: 'Undo',
      cancel: 'Cancel',
      save: 'Save',
      delete: 'Delete',
      edit: 'Edit',
      open: 'Open',
      launchExternal: 'Open in new tab',
      activityAppLaunch: 'App launch',
      activityResourceOpen: 'Local resource',
      activityWorkspaceVisit: 'Workspace',
      activityShortcutLaunch: 'Shortcut',
      activityFlowRun: 'Flow routine',
      all: 'All',
      none: 'None',
      today: 'Today',
      clearSearch: 'Clear search',
    },
  },
  de: {
    nav: {
      gateway: 'Start',
      directory: 'Verzeichnis',
      workspace: 'Werkbank',
      organize: 'Organisation',
      system: 'System',
      command: 'Befehl',
      menu: 'Menü',
      close: 'Schließen',
      quickJump: 'Direktzugriff',
    },
    gateway: {
      eyebrow: 'THIEPN-Ökosystem · Katalog V3.1',
      headline: 'Ein klarer Zugang zu jeder THIEPN-Anwendung.',
      subheadline:
        'Entdecke und starte alle 14 öffentlichen THIEPN-Apps direkt auf thiepn.dev oder wechsle in deinen offline-fähigen persönlichen Hub für Tagesziele, Workspaces und konzentriertes Arbeiten.',
      primaryCta: 'Verzeichnis öffnen',
      secondaryCta: 'Heute-Modus öffnen',
      returningTitle: 'Dort weitermachen, wo du aufgehört hast',
      returningResume: 'Heute öffnen',
      returningOpenTasks: 'offene Aufgaben',
      returningInboxWaiting: 'in der Inbox',
      indexTitle: 'Freigegebener V3.1-Katalog',
      indexSubtitle: 'Alle 14 öffentlichen Anwendungen in verbindlicher Reihenfolge. Sofort startbar—ohne Kontozwang.',
      viewAllDirectory: 'Alle 14 Apps filtern & prüfen',
      clustersTitle: 'Wie die Werkzeuge zusammenwirken',
      clustersSubtitle: 'Eigenständige Anwendungen, die sich sinnvoll ergänzen, ohne deine Arbeit einzusperren.',
      runClusterFlow: 'Routine starten',
      createClusterWorkspace: 'Workspace anlegen',
      updatesTitle: 'Ökosystem-Hinweise',
      updatesSubtitle: 'Sachliche Updates zu Katalog und Architektur.',
      accountNoticeTitle: 'Sofort als Gast nutzbar mit klarer THIEPN-Account-Grenze',
      accountNoticeBody:
        'Nutze öffentliche Apps und lokale Workspaces ohne Anmeldung. THIEPN Account bleibt der zentrale Dienst für Identität, Einwilligung und künftige Synchronisierung.',
      accountPortalLink: 'THIEPN Account öffnen',
      footerAbout: 'Über THIEPN',
      footerDirectory: 'App-Verzeichnis',
      footerAccount: 'THIEPN Account',
      footerSettings: 'Einstellungen & Daten',
      footerPrivacyNote: 'Kein Tracking · Lokale Datenhaltung · Kein privater Suchindex',
    },
    directory: {
      title: 'Anwendungsverzeichnis',
      subtitle: 'Durchsuche, filtere und starte alle 14 freigegebenen THIEPN-V3.1-Apps auf thiepn.dev.',
      searchPlaceholder: 'Nach Name, Funktion, Tag oder Sprache suchen...',
      allCategories: 'Alle',
      filterAllAccount: 'Jedes Konto',
      filterNoAccount: 'Ohne Konto',
      filterOfflineOnly: 'Offline-fähig',
      filterFavorites: 'Favoriten',
      sortCanonical: 'Katalog V3.1',
      sortAlpha: 'A–Z',
      sortRecent: 'Zuletzt gestartet',
      resultsCount: 'Anwendungen',
      emptyTitle: 'Keine passenden Anwendungen',
      emptyBody: 'Setze Filter zurück oder suche nach Kategorie, Tag oder Funktion.',
      resetFilters: 'Filter zurücksetzen',
      launch: 'Starten',
      details: 'Details',
      pin: 'Anheften',
      unpin: 'Angeheftet',
      favorite: 'Favorit',
      unfavorite: 'Favorisiert',
      share: 'Link teilen',
      copied: 'Link kopiert',
      noAccountNeeded: 'Kein Konto nötig',
      optionalAccount: 'Konto optional',
      accountRequired: 'Konto erforderlich',
      offlineReady: 'Offline-fähig',
      onlineOnly: 'Verbindung erforderlich',
      available: 'Verfügbar',
      preview: 'Vorschau',
      deepLinks: 'Direkte Deep-Links',
      features: 'Kernfunktionen',
      relatedApps: 'Passende Ergänzungen',
      capabilities: 'Integrationsgrenzen',
      documentation: 'Dokumentation',
      canonicalId: 'Kanonische ID',
      inWorkspaces: 'In Workspaces',
      addToWorkspace: 'Zu Workspace hinzufügen',
      createTaskForApp: 'Aufgabe mit dieser App planen',
      relatedFlows: 'Passende Routinen',
    },
    modes: {
      today: 'Heute',
      focus: 'Fokus',
      workspace: 'Workspaces',
      todaySubtitle: 'Tagesprioritäten, letzte Starts, angeheftete Apps und Schnellerfassung.',
      focusSubtitle: 'Konzentriere dich auf eine Aufgabe mit genau den nötigen Werkzeugen.',
      workspaceSubtitle: 'Ordne Anwendungen, Links, Aufgaben und Dokumente nach Arbeitsbereichen.',
      scopeAllWorkspaces: 'Alle Workspaces',
      resurfaceTitle: 'Aktuell offen',
      resurfacePausedFocus: 'Pausierte Fokus-Sitzung',
      resurfaceOverdue: 'Überfällige Aufgabe',
      resurfaceDueToday: 'Heute fällig',
      resurfaceInbox: 'Einträge in der Inbox',
      resurfaceRecentDoc: 'Zuletzt bearbeitetes Dokument',
      recommendedTitle: 'Passend zu deinen aktuellen Werkzeugen',
      recommendedBasis: 'Basierend auf deinen lokalen Apps & Workspaces',
      recommendedFlowLabel: 'Passende Routine',
      quickLaunch: 'Schnellstart & Verknüpfungen',
      continueTitle: 'Fortsetzen & Verlauf',
      prioritiesTitle: 'Heutige Prioritäten',
      quickCaptureTitle: 'Schnellerfassung',
      captureToInbox: 'In Inbox',
      captureToPlanner: 'Direkt in Planner',
      activeWorkspacesTitle: 'Aktive Workspaces',
      addShortcut: 'Verknüpfung hinzufügen',
      shortcutLabel: 'Bezeichnung',
      shortcutUrl: 'Ziel-URL oder App-Deep-Link',
      shortcutValidation: 'Bitte Bezeichnung und Ziel-URL angeben.',
      saveShortcut: 'Speichern',
      noPinnedTitle: 'Noch keine angehefteten Apps oder Verknüpfungen',
      noPinnedBody: 'Hefte Apps im Verzeichnis an oder lege eine eigene Verknüpfung an.',
      noHistoryTitle: 'Noch kein lokaler Verlauf',
      noHistoryBody: 'Gestartete Apps, geöffnete Workspaces und lokale Dokumente erscheinen hier nachvollziehbar.',
      historyPaused: 'Die Verlaufsaufzeichnung ist in den Einstellungen pausiert.',
      clearHistory: 'Verlauf löschen',
      noPrioritiesTitle: 'Keine offenen Tagesprioritäten',
      noPrioritiesBody: 'Lege im Planner eine Aufgabe an oder nutze die Schnellerfassung oben.',
      openPlanner: 'Planner öffnen',
      openDirectory: 'Verzeichnis öffnen',
      openInbox: 'Inbox öffnen',
      capturePlaceholder: 'Notiz, Aufgabe, Idee oder Link erfassen...',
      captureAction: 'Erfassen',
      focusGoalPlaceholder: 'Woran möchtest du jetzt fokussiert arbeiten?',
      focusSelectTask: 'Offene Aufgabe wählen',
      focusSelectWorkspace: 'Werkzeuge aus Workspace laden',
      focusCompleteActiveTask: 'Aufgabe erledigen',
      focusStart: 'Sitzung starten',
      focusPause: 'Pause',
      focusReset: 'Zurücksetzen',
      focusExit: 'Zurück zu Heute',
      focusToolsTitle: 'Werkzeuge für diese Fokus-Sitzung',
      focusCaptureHint: 'Gedanken direkt in die Inbox legen, ohne den Fokus zu verlassen',
      createWorkspace: 'Neuer Workspace',
      workspaceTemplatesTitle: 'Mit Vorlage starten',
      workspaceTemplatesSubtitle: 'Bewährte V3.1-App-Kombinationen, jederzeit anpassbar oder archivierbar.',
      useTemplate: 'Vorlage nutzen',
      importWorkspace: 'JSON importieren',
      exportWorkspace: 'JSON exportieren',
      focusWorkspace: 'Fokus',
      workspaceNamePlaceholder: 'Name (z. B. Studium, Schreiben)',
      workspaceNameRequired: 'Ein Workspace-Name ist erforderlich.',
      workspaceDescPlaceholder: 'Kurze Beschreibung oder Zweck',
      archiveWorkspace: 'Archivieren',
      archivedLabel: 'Archiviert',
      restoreWorkspace: 'Wiederherstellen',
      noWorkspacesTitle: 'Ersten Workspace anlegen',
      noWorkspacesBody: 'Bündle THIEPN-Apps, Links, Dokumente und Aufgaben für Studium, Sprachenlernen oder Projekte.',
      attachedApps: 'Zugeordnete Apps',
      savedLinks: 'Gespeicherte Links & Quellen',
      addLink: 'Link hinzufügen',
      linkLabel: 'Titel',
      linkUrl: 'https://...',
      workspaceTasksEmpty: 'Noch keine Aufgaben mit diesem Workspace verknüpft.',
      workspaceAddTaskPlaceholder: 'Aufgabe für diesen Workspace hinzufügen...',
      workspaceDocsTitle: 'Workspace-Dokumente',
      workspaceDocsEmpty: 'Noch keine lokalen Dokumente mit diesem Workspace verknüpft.',
      workspaceNewDoc: 'Neues Dokument',
      workspaceFlowsTitle: 'Passende Routinen',
      appsCountUnit: 'Apps',
    },
    organize: {
      planner: 'Planner',
      inbox: 'Inbox',
      documents: 'Dokumente',
      flows: 'Flows',
      plannerTitle: 'Tagesplaner',
      plannerSubtitle: 'Halte Aufgaben, wiederkehrende Routinen und Erinnerungen direkt mit deinen Apps verbunden.',
      addTaskPlaceholder: 'Aufgabe oder Priorität hinzufügen...',
      addTaskBtn: 'Hinzufügen',
      allTasks: 'Offen',
      todayAndOverdue: 'Heute & überfällig',
      highPriority: 'Hohe Priorität',
      completedTasks: 'Erledigt',
      noWorkspace: 'Kein Workspace',
      noLinkedApp: 'Keine App verknüpft',
      reminderLabel: 'Erinnerung',
      overdueTag: 'Überfällig',
      emptyTasksTitle: 'Keine Aufgaben in dieser Ansicht',
      emptyTasksBody: 'Erstelle oben eine Aufgabe oder übernimm einen Eintrag aus der Inbox.',
      focusThisTask: 'Fokus',
      inboxTitle: 'Schnellerfassung & Inbox',
      inboxSubtitle: 'Erfasse Notizen, Aufgaben, Ideen, Links und Erinnerungen sofort und leite sie gezielt weiter.',
      inboxBodyPlaceholder: 'Optionale Notizdetails...',
      inboxUrlPlaceholder: 'Optionale URL (https://...)',
      promoteToPlanner: 'In Planner übernehmen',
      saveAsDocument: 'Als Dokument sichern',
      saveToWorkspaceLinks: 'In Workspace-Links sichern',
      saveAsShortcut: 'Als Verknüpfung sichern',
      emptyInboxTitle: 'Inbox ist leer',
      emptyInboxBody: 'Erfasste Einträge landen hier, bis du sie einordnest oder entfernst.',
      docsTitle: 'Dokumente & lokale Ressourcen',
      docsSubtitle: 'Lokale Hub-Dokumente mit Workspaces verknüpfen, exportieren und ältere Versionen wiederherstellen.',
      docsSearchPlaceholder: 'Lokale Dokumente durchsuchen...',
      docsBoundaryNote: 'Lokale Hub-Dokumente bleiben mit Versionsverlauf im Browser gespeichert. Ausführliche Langtexte gehören in Manuscript oder Notes.',
      docsOwnerScopeLabel: 'Speicherbereich',
      docsUnsavedChanges: 'Ungespeicherte Änderungen',
      docsWorkspaceLabel: 'Workspace',
      docsAppLabel: 'Begleit-App',
      newDocument: 'Neues Dokument',
      docTitlePlaceholder: 'Dokumenttitel',
      docContentPlaceholder: 'Strukturierte Notizen, Gliederungen oder Referenztexte...',
      saveRevision: 'Version sichern',
      revisions: 'Versionsverlauf',
      restoreRevision: 'Wiederherstellen',
      exportMarkdown: 'Markdown exportieren',
      exportJson: 'JSON exportieren',
      emptyDocsTitle: 'Noch keine lokalen Dokumente',
      emptyDocsBody: 'Lege ein neues Hub-Dokument an oder übernimm einen Inbox-Eintrag.',
      flowsTitle: 'App-übergreifende Flows',
      flowsSubtitle: 'Klare Schritt-für-Schritt-Routinen für mehrere Anwendungen—ohne versteckte Automatisierung.',
      runFlow: 'Checkliste starten',
      activeFlowRunnerTitle: 'Aktive Flow-Checkliste',
      activeFlowRunnerHint: 'Öffne jeden Schritt der Reihe nach und hake erledigte Schritte ab.',
      markStepDone: 'Erledigt',
      closeRunner: 'Routine beenden',
      createFlow: 'Neuer Flow',
      flowNamePlaceholder: 'Flow-Name (z. B. Lernblock Morgen)',
      flowDescPlaceholder: 'Beschreibe, welche Apps dieser Ablauf öffnet',
      flowPickAppsOrLinks: 'Apps oder Deep-Links in Startreihenfolge auswählen',
      stepsLabel: 'Schritte',
      builtInLabel: 'Standard-Routine',
      customLabel: 'Eigener Flow',
    },
    system: {
      account: 'THIEPN Account',
      connections: 'Verbindungen',
      settings: 'Einstellungen',
      about: 'Über & Status',
      accountTitle: 'THIEPN Account',
      accountSubtitle: 'Identität, Autorisierung, Einwilligung und Synchronisierung liegen ausschließlich bei THIEPN Account.',
      accountLocalSessionTitle: 'Lokale Gast-Sitzung',
      accountLocalSessionBody:
        'THIEPN Hub trennt klar zwischen Hub-Orchestrierung und THIEPN-Account-Identität. Es wird kein paralleles Login-System aufgebaut. Alle Workspaces, Aufgaben, Inbox-Einträge und Dokumente bleiben lokal im Browser, bis eine echte THIEPN-Account-Sitzung verbunden wird.',
      accountLocalNameLabel: 'Lokaler Begrüßungsname (nur lokal gespeichert)',
      accountLocalNamePlaceholder: 'Optionaler Name für den Heute-Modus...',
      accountLocalNameHint: 'Wird niemals an Server übertragen. Daten lassen sich jederzeit exportieren oder zurücksetzen.',
      accountStateModelTitle: 'Konto- & Sitzungszustände',
      accountCurrentTag: 'Aktiv',
      guestBadge: 'Gastmodus (Lokal)',
      offlineBadge: 'Offline',
      onlineBadge: 'Online',
      connectionsTitle: 'Verbindungen & Integrationen',
      connectionsSubtitle: 'Transparente Übersicht über aktive Schnittstellen, Berechtigungen und Datenschutzgrenzen.',
      connectionsCapabilities: 'Unterstützte Funktionen',
      connectionsPermissions: 'Erteilte Berechtigungen',
      connectionsNoneGranted: 'Keine erteilt (Gastmodus)',
      connectionsGuestStatus: 'Gast-Grenze (nicht angemeldet)',
      connectionsOptInStatus: 'Nicht verbunden · Nur Opt-in',
      settingsTitle: 'Einstellungen & Personalisierung',
      settingsSubtitle: 'Sprache, Erscheinungsbild, Heute-Module, Verlauf und lokale Datensicherung verwalten.',
      languageLabel: 'Sprache & Region',
      themeLabel: 'Erscheinungsbild',
      themeLight: 'Hell',
      themeDark: 'Dunkel',
      themeSystem: 'System',
      startSurfaceLabel: 'Standard-Startansicht',
      startGateway: 'Startseite & Hub',
      startToday: 'Werkbank (Heute)',
      homeModulesLabel: 'Sichtbare Module in Heute',
      privacyDataLabel: 'Datenschutz, Verlauf & Sicherung',
      recordHistoryLabel: 'Lokalen Aktivitätsverlauf aufzeichnen',
      reducedMotionLabel: 'Animationen reduzieren',
      exportBackup: 'Hub-Backup exportieren (JSON)',
      importBackup: 'Backup importieren (JSON)',
      resetPrefs: 'Lokale Einstellungen zurücksetzen',
      resetConfirm: 'Zurücksetzen bestätigen',
      aboutTitle: 'Über THIEPN Hub',
      aboutSubtitle: 'Architektur, V3.1-Katalogregeln, Offline-Verhalten und Datenschutzgrundsätze.',
      aboutArchitectureBody:
        'THIEPN Hub dient als öffentliches Gateway, verbindliches V3.1-Verzeichnis (14 freigegebene Apps auf *.thiepn.dev) und lokaler persönlicher Koordinationsbereich. Jede Anwendung bleibt eigenständig mit klaren Sicherheits- und Datenschutzgrenzen.',
      offlineTruthTitle: 'Offline-Funktionen vs. Online-Abhängigkeiten',
      offlineAvailableTitle: 'Offline in THIEPN Hub verfügbar',
      offlineRequiresNetTitle: 'Erfordert Internetverbindung',
      offlineAvailableItems: [
        'Vollständiges V3.1-Verzeichnis (14 Apps), Metadaten & Suche',
        'Favoriten, angeheftete Apps & eigene Verknüpfungen',
        'Workspaces, Vorlagen, wiederkehrende Aufgaben, Fokus-Timer & Inbox',
        'Lokale Hub-Dokumente, Versionswiederherstellung & Markdown/JSON-Export',
        'Sprache (EN/DE/KO), Design, Workspace-Pakete & lokaler Verlauf',
      ],
      offlineRequiresNetItems: [
        'Erstmaliges Laden externer *.thiepn.dev-Anwendungen',
        'Anmeldung bei THIEPN Account und entfernte Synchronisierung',
        'Externe Dokumentationsseiten und gespeicherte Drittanbieter-Links',
      ],
    },
    command: {
      placeholder: 'Apps, Websites, Aufgaben, Workspaces suchen oder Befehl...',
      noResults: 'Keine passenden Apps, Websites, Aufgaben oder Befehle gefunden.',
      recentSearches: 'Letzte Suchen',
      groupApps: 'Anwendungen (V3.1)',
      groupSites: 'Externe Websites & Tools',
      groupTasks: 'Offene Aufgaben',
      groupInbox: 'Inbox-Einträge',
      groupCommands: 'Aktionen & Befehle',
      groupPages: 'Hub-Navigation',
      groupWorkspaces: 'Workspaces',
      groupShortcuts: 'Verknüpfungen',
      groupDocs: 'Lokale Dokumente',
      hintNavigate: 'Navigieren',
      hintSelect: 'Auswählen',
      hintClose: 'Schließen',
      openExternal: 'Starten',
    },
    toasts: {
      shortcutSaved: 'Verknüpfung gespeichert',
      shortcutRemoved: 'Verknüpfung entfernt',
      workspaceCreated: 'Workspace erstellt',
      workspaceImported: 'Workspace-Paket importiert',
      workspaceArchived: 'Workspace archiviert',
      taskDeleted: 'Aufgabe gelöscht',
      taskRecurringNext: 'Erledigt · nächster Termin geplant',
      capturedInbox: 'In Inbox erfasst',
      inboxRemoved: 'Aus Inbox entfernt',
      movedToPlanner: 'In Planner verschoben',
      savedToDocs: 'Als lokales Dokument gesichert',
      savedToWorkspace: 'Zu Workspace-Links hinzugefügt',
      savedToShortcuts: 'Als Schnellverknüpfung gespeichert',
      docCreated: 'Dokument erstellt',
      docSaved: 'Dokumentversion gespeichert',
      docRestored: 'Frühere Version wiederhergestellt',
      docDeleted: 'Dokument gelöscht',
      flowPrepared: 'Flow-Checkliste bereit',
      flowCreated: 'Eigener Flow erstellt',
      historyCleared: 'Lokaler Verlauf gelöscht',
      backupImported: 'Hub-Backup importiert',
      prefsReset: 'Lokale Einstellungen zurückgesetzt',
      focusCompleted: 'Fokus-Sitzung abgeschlossen',
      siteSaved: 'Website gespeichert',
      siteRemoved: 'Website entfernt',
      syncedFromOtherTab: 'Aktuelle Änderungen aus anderem Tab synchronisiert',
      draftDiscarded: 'Ungespeicherten Entwurf verworfen',
    },
    hub: {
      skipToMain: 'Zum Hauptinhalt springen',
      appsMetricLabel: '14 V3.1-Apps',
      externalSiteSingular: 'Externe Website',
      externalSitePlural: 'Externe Websites',
      addSiteShort: 'Website hinzufügen',
      addExternalSite: 'Externe Website hinzufügen',
      shelfSubtitle:
        'Starte jede der 14 THIEPN-Anwendungen oder halte eigene externe Websites und Web-Tools auf derselben Ablage bereit.',
      shelfFilterLabel: 'Start-Ablage filtern',
      pinnedAndSites: 'Angeheftet & Websites',
      emptyShelfTitle: 'Noch keine angehefteten Apps oder gespeicherten Websites.',
      emptyShelfBody:
        'Hefte beliebige THIEPN-Apps an oder ergänze externe Tools, die du täglich nutzt.',
      showAllApps: 'Alle 14 Apps anzeigen',
      showFewerApps: 'Kompakte Ansicht',
      siteBadge: 'SITE',
      deskLabel: 'Desk',
      desksTitle: 'Workspace-Desks',
      desksSubtitle:
        'Verbinde THIEPN-Apps, externe Websites und wiederverwendbare Checklisten in eigenen Desks für jedes Projekt oder Studienfach.',
      manageAllDesks: 'Alle Desks verwalten',
      newDesk: 'Neuer Desk',
      appSingular: 'App',
      appPlural: 'Apps',
      openTaskSingular: 'offene Aufgabe',
      openTaskPlural: 'offene Aufgaben',
      addSiteToDesk: 'Website zum Desk',
      openDesk: 'Desk öffnen',
      deskAppsHeading: 'THIEPN-Apps in diesem Desk',
      deskAppsEmpty:
        'Noch keine Apps verknüpft. Öffne den Desk, um Apps aus dem V3.1-Katalog auszuwählen.',
      deskSitesHeading: 'Verknüpfte externe Websites & Tools',
      deskSitesEmpty:
        'Füge externe Referenzen, Uni-Portale oder Web-Tools direkt zu diesem Desk hinzu.',
      addSiteInline: '+ Website hinzufügen',
      methodChecklistHeading: 'Methoden-Checkliste',
      startRun: 'Starten',
      restartRun: 'Neu starten',
      openTasksHeading: 'Offene Aufgaben',
      deskTasksEmpty: 'Keine offenen Aufgaben in diesem Desk.',
      starterDesksLabel: 'Starter-Desks',
      adoptAsDesk: 'Als meinen Desk übernehmen',
      bundledAppsHeading: 'Enthaltene THIEPN-Anwendungen',
      includedChecklistHeading: 'Enthaltene Methoden-Checkliste',
      connectedSitesAndLinks: 'Verknüpfte externe Websites & Links',
      saveToSites: 'Zu Websites speichern',
      methodsTab: 'Methoden',
      workbenchInstrumentsLabel: 'Werkbank-Bereiche',
      workbenchRailLabel: 'Werkbank-Seitenleiste',
      focusChronometer: 'Fokus-Chronometer',
      fullView: 'Vollansicht',
      quickCaptureHeading: 'Schnellerfassung',
      captureModeInbox: 'Inbox',
      captureModeTask: 'Aufgabe',
      captureModeSite: 'Website',
      capturePlaceholderSite: 'Website-URL zum Speichern einfügen...',
      capturePlaceholderTask: 'Heutige Aufgabe hinzufügen...',
      capturePlaceholderInbox: 'Notiz, Idee oder URL in die Inbox...',
      captureEmptyError: 'Bitte eine Notiz, Aufgabe oder Website-URL eingeben.',
      captureInvalidUrlError: 'Bitte eine gültige Domain oder URL eingeben (z. B. docs.python.org).',
      captureSubmitLabel: 'Schnellerfassung absenden',
      railManage: 'Verwalten',
      railDesksEmpty:
        'Erstelle einen Workspace-Desk für Apps, externe Websites, Checklisten, Dokumente und Aufgaben.',
      launchDockHeading: 'Schnellstart-Dock',
      railDockEmpty:
        'Hefte THIEPN-Apps an oder speichere externe Websites auf der Startseite für den Direktstart.',
      siteModalAriaLabel: 'Externe Website oder Tool hinzufügen',
      siteModalTitle: 'Website oder externes Tool hinzufügen',
      siteModalSubtitle:
        'Platziere jede Website in deiner Start-Ablage oder verknüpfe sie mit einem Workspace-Desk.',
      siteNameLabel: 'Name der Website oder des Tools',
      siteNamePlaceholder: 'z. B. MDN Web Docs, Uni-Portal, GitHub',
      siteKindLabel: 'Kategorie',
      siteUrlLabel: 'Ziel-URL',
      siteDescLabel: 'Kurze Notiz (optional)',
      siteDescPlaceholder: 'Wie du dieses Tool zusammen mit THIEPN nutzt',
      siteDeskLabel: 'Workspace-Desk zuordnen (optional)',
      siteDeskGeneralOption: 'Allgemeine Start-Ablage (alle Desks)',
      siteUrlInvalidError: 'Bitte eine gültige Website-Domain oder URL eingeben (z. B. developer.mozilla.org).',
      siteSaveFailedError: 'Website konnte nicht gespeichert werden. Bitte URL prüfen.',
      saveSiteBtn: 'Website speichern',
      returningGreeting: 'Willkommen zurück',
      returningSubtitle: 'Deine Favoriten, gespeicherten Websites, aktiven Desks und offenen Aufgaben auf einen Blick.',
      returningFavoritesAndSites: 'Favoriten, Angeheftet & Websites',
      returningAttentionTitle: 'Fortsetzen & Aktuell offen',
      returningAllClear: 'Aktuell keine unerledigten Aufgaben oder offenen Entwürfe.',
      returningOpenWorkbench: 'Werkbank öffnen',
      returningExploreCatalogue: 'Alle 14 Apps ansehen',
      draftRestoredBadge: 'Ungespeicherter Entwurf wiederhergestellt',
      draftAutoSavedNote: 'Entwurf lokal gesichert',
      discardDraft: 'Entwurf verwerfen',
      syncConflictBanner:
        'Ein anderer THIEPN-Hub-Tab hat neuere Änderungen gespeichert. Wähle, welche Version behalten werden soll.',
      syncLoadLatest: 'Änderungen aus anderem Tab laden',
      syncKeepLocal: 'Diesen Tab behalten',
    },
    common: {
      offlineBanner: 'Du bist derzeit offline. Lokale Hub-Ansichten, Workspaces, Planner, Inbox und Dokumente bleiben nutzbar; externe Apps erfordern eine Verbindung, sofern nicht zwischengespeichert.',
      undo: 'Rückgängig',
      cancel: 'Abbrechen',
      save: 'Speichern',
      delete: 'Löschen',
      edit: 'Bearbeiten',
      open: 'Öffnen',
      launchExternal: 'In neuem Tab öffnen',
      activityAppLaunch: 'App-Start',
      activityResourceOpen: 'Lokale Ressource',
      activityWorkspaceVisit: 'Workspace',
      activityShortcutLaunch: 'Verknüpfung',
      activityFlowRun: 'Flow-Routine',
      all: 'Alle',
      none: 'Keine',
      today: 'Heute',
      clearSearch: 'Suche leeren',
    },
  },
  ko: {
    nav: {
      gateway: '홈',
      directory: '디렉터리',
      workspace: '워크벤치',
      organize: '정리',
      system: '시스템',
      command: '명령',
      menu: '메뉴',
      close: '닫기',
      quickJump: '빠른 이동',
    },
    gateway: {
      eyebrow: 'THIEPN 애플리케이션 생태계 · 카탈로그 V3.1',
      headline: '모든 THIEPN 도구를 잇는 하나의 중심 게이트웨이.',
      subheadline:
        'thiepn.dev의 승인된 14개 공개 앱을 바로 탐색하고 실행하거나, 오프라인 우선 개인 허브로 전환해 오늘의 우선순위와 워크스페이스를 정리하세요.',
      primaryCta: '디렉터리 탐색',
      secondaryCta: '오늘 모드 열기',
      returningTitle: '이전 작업 이어서 하기',
      returningResume: '오늘 모드 열기',
      returningOpenTasks: '진행 중 작업',
      returningInboxWaiting: '인박스 대기',
      indexTitle: '승인된 V3.1 카탈로그',
      indexSubtitle: '표준 순서대로 정리된 14개 공개 앱. 계정 없이 바로 탐색하고 실행할 수 있습니다.',
      viewAllDirectory: '14개 앱 전체 필터 및 상세 보기',
      clustersTitle: '앱이 서로 연결되는 방식',
      clustersSubtitle: '하나의 무거운 앱에 가두지 않고, 독립된 도구들이 자연스럽게 보완하도록 설계했습니다.',
      runClusterFlow: '루틴 시작',
      createClusterWorkspace: '워크스페이스 만들기',
      updatesTitle: '생태계 소식',
      updatesSubtitle: '카탈로그 및 아키텍처의 실제 변경 사항입니다.',
      accountNoticeTitle: '게스트 우선 경험과 명확한 THIEPN Account 경계',
      accountNoticeBody:
        '로그인 없이 모든 공개 앱과 로컬 워크스페이스를 사용할 수 있습니다. 계정 인증, 동의 및 향후 동기화는 THIEPN Account가 전담합니다.',
      accountPortalLink: 'THIEPN Account 열기',
      footerAbout: 'THIEPN 소개',
      footerDirectory: '앱 디렉터리',
      footerAccount: 'THIEPN Account',
      footerSettings: '설정 및 데이터',
      footerPrivacyNote: '추적 없음 · 로컬 우선 저장 · 비공개 콘텐츠 인덱스 없음',
    },
    directory: {
      title: '애플리케이션 디렉터리',
      subtitle: 'thiepn.dev에 호스팅된 14개의 승인된 THIEPN V3.1 앱을 검색하고 바로 실행하세요.',
      searchPlaceholder: '앱 이름, 기능, 태그 또는 언어로 검색...',
      allCategories: '전체',
      filterAllAccount: '모든 계정 조건',
      filterNoAccount: '계정 불필요',
      filterOfflineOnly: '오프라인 지원',
      filterFavorites: '즐겨찾기',
      sortCanonical: 'V3.1 표준 순서',
      sortAlpha: '이름순',
      sortRecent: '최근 실행순',
      resultsCount: '개 앱',
      emptyTitle: '일치하는 앱이 없습니다',
      emptyBody: '필터를 초기화하거나 다른 카테고리·태그로 검색해 보세요.',
      resetFilters: '필터 초기화',
      launch: '실행',
      details: '상세',
      pin: '고정',
      unpin: '고정됨',
      favorite: '즐겨찾기',
      unfavorite: '즐겨찾기됨',
      share: '링크 복사',
      copied: '복사됨',
      noAccountNeeded: '계정 불필요',
      optionalAccount: '계정 선택',
      accountRequired: '계정 필요',
      offlineReady: '오프라인 지원',
      onlineOnly: '인터넷 연결 필요',
      available: '사용 가능',
      preview: '미리보기',
      deepLinks: '바로가기 딥링크',
      features: '주요 기능',
      relatedApps: '함께 쓰면 좋은 앱',
      capabilities: '연동 계약',
      documentation: '문서 보기',
      canonicalId: '표준 ID',
      inWorkspaces: '연결된 워크스페이스',
      addToWorkspace: '워크스페이스에 추가',
      createTaskForApp: '이 앱으로 할 일 계획',
      relatedFlows: '이 앱이 포함된 루틴',
    },
    modes: {
      today: '오늘',
      focus: '집중',
      workspace: '워크스페이스',
      todaySubtitle: '오늘의 우선순위, 최근 실행 기록, 고정된 앱 및 빠른 캡처.',
      focusSubtitle: '불필요한 요소를 비우고 필요한 도구만으로 한 작업에 몰입합니다.',
      workspaceSubtitle: '학업, 언어, 집필, 프로젝트별로 앱과 자료, 문서, 작업을 묶어 관리합니다.',
      scopeAllWorkspaces: '전체 워크스페이스',
      resurfaceTitle: '지금 확인할 항목',
      resurfacePausedFocus: '일시정지된 집중 세션',
      resurfaceOverdue: '기한 지난 작업',
      resurfaceDueToday: '오늘 마감',
      resurfaceInbox: '정리 대기 중인 인박스',
      resurfaceRecentDoc: '최근 수정 문서',
      recommendedTitle: '현재 도구와 어울리는 추천',
      recommendedBasis: '로컬 앱 및 워크스페이스 활동 기반',
      recommendedFlowLabel: '추천 루틴',
      quickLaunch: '빠른 실행 및 바로가기',
      continueTitle: '이어서 작업 및 활동 기록',
      prioritiesTitle: '오늘의 우선순위',
      quickCaptureTitle: '빠른 캡처',
      captureToInbox: '인박스로',
      captureToPlanner: '플래너로 바로 추가',
      activeWorkspacesTitle: '활성 워크스페이스',
      addShortcut: '바로가기 추가',
      shortcutLabel: '바로가기 이름',
      shortcutUrl: 'URL 또는 앱 딥링크',
      shortcutValidation: '바로가기 이름과 URL을 모두 입력해 주세요.',
      saveShortcut: '저장',
      noPinnedTitle: '고정된 앱이나 바로가기가 없습니다',
      noPinnedBody: '디렉터리에서 자주 쓰는 앱을 고정하거나 맞춤 바로가기를 추가하세요.',
      noHistoryTitle: '기록된 활동이 아직 없습니다',
      noHistoryBody: '앱을 실행하거나 워크스페이스·로컬 문서를 열면 실제 기록이 여기에 표시됩니다.',
      historyPaused: '설정에서 로컬 활동 기록이 일시 중지되어 있습니다.',
      clearHistory: '기록 지우기',
      noPrioritiesTitle: '오늘의 우선순위가 비어 있습니다',
      noPrioritiesBody: '플래너에 할 일을 추가하거나 위에서 빠르게 캡처해 보세요.',
      openPlanner: '플래너 열기',
      openDirectory: '디렉터리 보기',
      openInbox: '인박스 열기',
      capturePlaceholder: '메모, 할 일, 아이디어, 링크를 빠르게 저장...',
      captureAction: '캡처',
      focusGoalPlaceholder: '지금 집중할 목표나 작업을 입력하세요',
      focusSelectTask: '진행 중 작업 선택',
      focusSelectWorkspace: '워크스페이스 도구 불러오기',
      focusCompleteActiveTask: '작업 완료 표시',
      focusStart: '세션 시작',
      focusPause: '일시정지',
      focusReset: '재설정',
      focusExit: '오늘 모드로 돌아가기',
      focusToolsTitle: '이 세션에 연결된 도구',
      focusCaptureHint: '집중 모드를 벗어나지 않고 떠오른 생각을 인박스에 기록하세요',
      createWorkspace: '새 워크스페이스',
      workspaceTemplatesTitle: '템플릿으로 빠르게 시작',
      workspaceTemplatesSubtitle: '목적별 V3.1 앱 구성을 불러온 뒤 자유롭게 수정하거나 보관할 수 있습니다.',
      useTemplate: '템플릿 사용',
      importWorkspace: 'JSON 가져오기',
      exportWorkspace: 'JSON 내보내기',
      focusWorkspace: '집중',
      workspaceNamePlaceholder: '워크스페이스 이름 (예: 대학 학습)',
      workspaceNameRequired: '워크스페이스 이름을 입력해 주세요.',
      workspaceDescPlaceholder: '간단한 목적 또는 설명',
      archiveWorkspace: '보관',
      archivedLabel: '보관됨',
      restoreWorkspace: '복원',
      noWorkspacesTitle: '첫 워크스페이스를 만들어 보세요',
      noWorkspacesBody: '대학 공부, 언어 학습, 집필, 개인 프로젝트별로 앱과 자료를 묶거나 아래 템플릿으로 바로 시작하세요.',
      attachedApps: '연결된 앱',
      savedLinks: '저장된 링크 및 참고 자료',
      addLink: '링크 추가',
      linkLabel: '링크 이름',
      linkUrl: 'https://...',
      workspaceTasksEmpty: '이 워크스페이스에 연결된 작업이 아직 없습니다.',
      workspaceAddTaskPlaceholder: '이 워크스페이스에 작업 추가...',
      workspaceDocsTitle: '워크스페이스 문서',
      workspaceDocsEmpty: '연결된 로컬 문서가 아직 없습니다.',
      workspaceNewDoc: '새 문서',
      workspaceFlowsTitle: '어울리는 루틴',
      appsCountUnit: '개 앱',
    },
    organize: {
      planner: '플래너',
      inbox: '인박스',
      documents: '문서',
      flows: '플로우',
      plannerTitle: '일일 플래너',
      plannerSubtitle: '할 일, 반복 루틴, 알림을 가볍게 관리하고 필요한 앱으로 바로 이동하세요.',
      addTaskPlaceholder: '할 일 또는 우선순위 추가...',
      addTaskBtn: '추가',
      allTasks: '진행 중',
      todayAndOverdue: '오늘 및 지연',
      highPriority: '높은 우선순위',
      completedTasks: '완료됨',
      noWorkspace: '워크스페이스 없음',
      noLinkedApp: '연결 앱 없음',
      reminderLabel: '알림',
      overdueTag: '기한 지남',
      emptyTasksTitle: '표시할 작업이 없습니다',
      emptyTasksBody: '위에서 작업을 추가하거나 인박스 항목을 플래너로 옮겨보세요.',
      focusThisTask: '집중',
      inboxTitle: '빠른 캡처 및 인박스',
      inboxSubtitle: '메모, 할 일, 아이디어, 링크, 알림을 즉시 기록하고 원하는 곳으로 정리하세요.',
      inboxBodyPlaceholder: '선택 메모 내용...',
      inboxUrlPlaceholder: '선택 URL (https://...)',
      promoteToPlanner: '플래너로 이동',
      saveAsDocument: '문서로 저장',
      saveToWorkspaceLinks: '워크스페이스 링크로 저장',
      saveAsShortcut: '바로가기로 저장',
      emptyInboxTitle: '인박스가 비어 있습니다',
      emptyInboxBody: '빠르게 캡처한 항목이 정리되기 전까지 이곳에 안전하게 보관됩니다.',
      docsTitle: '문서 및 로컬 리소스',
      docsSubtitle: 'THIEPN Office 경계를 존중하면서 로컬 허브 문서를 워크스페이스와 연결하고 버전 복원 및 내보내기합니다.',
      docsSearchPlaceholder: '로컬 문서 검색...',
      docsBoundaryNote: '로컬 허브 문서는 버전 기록과 함께 브라우저에 저장됩니다. 본격적인 장문 집필은 Manuscript 또는 Notes를 사용하세요.',
      docsOwnerScopeLabel: '저장 범위',
      docsUnsavedChanges: '저장되지 않은 변경사항',
      docsWorkspaceLabel: '워크스페이스',
      docsAppLabel: '연관 앱',
      newDocument: '새 문서',
      docTitlePlaceholder: '문서 제목',
      docContentPlaceholder: '구조화된 메모, 개요 또는 참고 내용을 작성하세요...',
      saveRevision: '버전 저장',
      revisions: '버전 기록',
      restoreRevision: '복원',
      exportMarkdown: 'Markdown 내보내기',
      exportJson: 'JSON 내보내기',
      emptyDocsTitle: '로컬 문서가 아직 없습니다',
      emptyDocsBody: '새 허브 문서를 만들거나 인박스 항목을 문서로 변환해 보세요.',
      flowsTitle: '크로스 앱 플로우',
      flowsSubtitle: '숨겨진 자동화 없이 여러 앱을 단계별로 여는 투명한 체크리스트 루틴입니다.',
      runFlow: '체크리스트 시작',
      activeFlowRunnerTitle: '실행 중인 플로우 체크리스트',
      activeFlowRunnerHint: '각 단계를 순서대로 열고 완료한 항목을 체크하세요.',
      markStepDone: '완료',
      closeRunner: '루틴 닫기',
      createFlow: '새 플로우',
      flowNamePlaceholder: '플로우 이름 (예: 오전 학습 루틴)',
      flowDescPlaceholder: '이 루틴이 여는 도구 조합 설명',
      flowPickAppsOrLinks: '실행할 앱 또는 딥링크를 순서대로 선택',
      stepsLabel: '단계',
      builtInLabel: '기본 루틴',
      customLabel: '사용자 플로우',
    },
    system: {
      account: 'THIEPN Account',
      connections: '연결',
      settings: '설정',
      about: '소개 및 상태',
      accountTitle: 'THIEPN Account',
      accountSubtitle: '계정 인증, 권한 동의 및 지원되는 동기화는 전적으로 THIEPN Account가 담당합니다.',
      accountLocalSessionTitle: '로컬 우선 게스트 세션',
      accountLocalSessionBody:
        'THIEPN Hub는 허브 오케스트레이션과 THIEPN Account 인증 경계를 엄격히 분리합니다. 별도의 자체 로그인 시스템을 만들지 않으며, 모든 워크스페이스·작업·인박스·문서는 실제 THIEPN Account 세션이 연결되기 전까지 브라우저 로컬 저장소에 안전하게 유지됩니다.',
      accountLocalNameLabel: '로컬 인사말 이름 (로컬 전용)',
      accountLocalNamePlaceholder: '오늘 모드에 표시할 선택 이름...',
      accountLocalNameHint: '외부 서버로 전송되지 않습니다. 설정에서 언제든 데이터를 내보내거나 초기화할 수 있습니다.',
      accountStateModelTitle: '계정 및 세션 상태 모델',
      accountCurrentTag: '현재 상태',
      guestBadge: '게스트 모드 (로컬 우선)',
      offlineBadge: '오프라인',
      onlineBadge: '온라인',
      connectionsTitle: '연결 및 통합',
      connectionsSubtitle: '연동 계약, 부여된 권한 및 프라이버시 경계를 투명하게 확인합니다.',
      connectionsCapabilities: '지원 기능',
      connectionsPermissions: '부여된 권한',
      connectionsNoneGranted: '부여된 권한 없음 (게스트 모드)',
      connectionsGuestStatus: '게스트 경계 (로그인 안 됨)',
      connectionsOptInStatus: '미연결 · 선택적 연동',
      settingsTitle: '설정 및 개인화',
      settingsSubtitle: '언어, 테마, 오늘 모드 구성, 활동 기록 및 로컬 데이터 백업을 관리합니다.',
      languageLabel: '언어 및 로캘',
      themeLabel: '화면 테마',
      themeLight: '라이트',
      themeDark: '다크',
      themeSystem: '시스템',
      startSurfaceLabel: '기본 시작 화면',
      startGateway: '홈 및 런처',
      startToday: '워크벤치 (오늘)',
      homeModulesLabel: '오늘 모드 표시 항목',
      privacyDataLabel: '프라이버시, 기록 및 백업',
      recordHistoryLabel: '로컬 활동 기록 저장',
      reducedMotionLabel: '화면 모션 줄이기',
      exportBackup: '허브 백업 내보내기 (JSON)',
      importBackup: '백업 가져오기 (JSON)',
      resetPrefs: '로컬 설정 초기화',
      resetConfirm: '초기화 확인',
      aboutTitle: 'THIEPN Hub 소개',
      aboutSubtitle: '아키텍처, V3.1 카탈로그 원칙, 오프라인 범위 및 프라이버시 기준.',
      aboutArchitectureBody:
        'THIEPN Hub는 공개 게이트웨이, 표준 V3.1 디렉터리(*.thiepn.dev의 14개 승인 앱), 그리고 로컬 우선 개인 작업 허브 역할을 수행합니다. 각 앱은 독립적으로 유지되며 명확한 보안 및 프라이버시 경계를 지킵니다.',
      offlineTruthTitle: '오프라인 가능 기능과 연결이 필요한 기능',
      offlineAvailableTitle: 'THIEPN Hub 내에서 오프라인 사용 가능',
      offlineRequiresNetTitle: '네트워크 연결 필요',
      offlineAvailableItems: [
        'V3.1 14개 전체 앱 디렉터리, 메타데이터 및 검색',
        '즐겨찾기, 고정된 앱 및 사용자 정의 바로가기',
        '워크스페이스, 템플릿, 반복 플래너 작업, 집중 타이머 및 인박스',
        '로컬 허브 문서, 리비전 복원 및 Markdown/JSON 내보내기',
        '언어(EN/DE/KO), 테마, 개별 워크스페이스 백업 및 로컬 활동 기록',
      ],
      offlineRequiresNetItems: [
        '외부 *.thiepn.dev 애플리케이션의 최초 로드',
        'THIEPN Account 실시간 로그인 및 원격 동기화',
        '외부 문서 페이지 및 저장된 제3자 링크 접속',
      ],
    },
    command: {
      placeholder: '앱, 사이트, 작업, 워크스페이스, 문서 검색 또는 명령 입력...',
      noResults: '일치하는 앱, 사이트, 작업, 워크스페이스 또는 명령이 없습니다.',
      recentSearches: '최근 검색',
      groupApps: '애플리케이션 (V3.1)',
      groupSites: '외부 사이트 및 도구',
      groupTasks: '진행 중 작업',
      groupInbox: '인박스 항목',
      groupCommands: '작업 및 명령',
      groupPages: '허브 탐색',
      groupWorkspaces: '워크스페이스',
      groupShortcuts: '저장된 바로가기',
      groupDocs: '로컬 문서',
      hintNavigate: '이동',
      hintSelect: '선택',
      hintClose: '닫기',
      openExternal: '실행',
    },
    toasts: {
      shortcutSaved: '바로가기가 저장되었습니다',
      shortcutRemoved: '바로가기가 삭제되었습니다',
      workspaceCreated: '워크스페이스가 생성되었습니다',
      workspaceImported: '워크스페이스 번들을 가져왔습니다',
      workspaceArchived: '워크스페이스를 보관했습니다',
      taskDeleted: '작업이 삭제되었습니다',
      taskRecurringNext: '완료됨 · 다음 반복 일정이 예약되었습니다',
      capturedInbox: '인박스에 저장되었습니다',
      inboxRemoved: '인박스에서 삭제되었습니다',
      movedToPlanner: '플래너로 이동했습니다',
      savedToDocs: '로컬 문서로 저장했습니다',
      savedToWorkspace: '워크스페이스 링크에 추가했습니다',
      savedToShortcuts: '빠른 바로가기로 저장했습니다',
      docCreated: '문서가 생성되었습니다',
      docSaved: '문서 버전이 저장되었습니다',
      docRestored: '이전 버전을 복원했습니다',
      docDeleted: '문서가 삭제되었습니다',
      flowPrepared: '플로우 체크리스트가 준비되었습니다',
      flowCreated: '사용자 플로우가 생성되었습니다',
      historyCleared: '로컬 활동 기록을 지웠습니다',
      backupImported: '허브 백업을 가져왔습니다',
      prefsReset: '로컬 설정을 초기화했습니다',
      focusCompleted: '집중 세션을 완료했습니다',
      siteSaved: '웹사이트가 저장되었습니다',
      siteRemoved: '웹사이트가 삭제되었습니다',
      syncedFromOtherTab: '다른 탭의 최신 변경 사항을 동기화했습니다',
      draftDiscarded: '저장되지 않은 임시 초안을 삭제했습니다',
    },
    hub: {
      skipToMain: '본문으로 바로가기',
      appsMetricLabel: '14개 V3.1 앱',
      externalSiteSingular: '외부 사이트',
      externalSitePlural: '외부 사이트',
      addSiteShort: '사이트 추가',
      addExternalSite: '외부 사이트 추가',
      shelfSubtitle:
        '14개의 THIEPN 앱을 바로 실행하거나 자주 쓰는 외부 웹사이트와 웹 도구를 같은 런처에 모아두세요.',
      shelfFilterLabel: '런처 필터',
      pinnedAndSites: '고정 및 사이트',
      emptyShelfTitle: '고정된 앱이나 저장된 외부 웹사이트가 아직 없습니다.',
      emptyShelfBody: '자주 쓰는 THIEPN 앱을 고정하거나 매일 사용하는 외부 도구를 추가해 보세요.',
      showAllApps: '14개 앱 모두 보기',
      showFewerApps: '간단히 보기',
      siteBadge: 'SITE',
      deskLabel: '데스크',
      desksTitle: '워크스페이스 데스크',
      desksSubtitle:
        '프로젝트나 학습 주제별로 THIEPN 앱, 외부 웹사이트, 단계별 메서드 체크리스트를 하나의 데스크로 묶어 관리하세요.',
      manageAllDesks: '모든 데스크 관리',
      newDesk: '새 데스크',
      appSingular: '개 앱',
      appPlural: '개 앱',
      openTaskSingular: '개 진행 중 작업',
      openTaskPlural: '개 진행 중 작업',
      addSiteToDesk: '데스크에 사이트 추가',
      openDesk: '데스크 열기',
      deskAppsHeading: '이 데스크의 THIEPN 앱',
      deskAppsEmpty: '연결된 앱이 아직 없습니다. 데스크를 열어 V3.1 카탈로그에서 앱을 선택하세요.',
      deskSitesHeading: '연결된 외부 사이트 및 도구',
      deskSitesEmpty: '참고 자료, 학교 포털, 웹 도구를 이 데스크에 바로 추가하세요.',
      addSiteInline: '+ 사이트 추가',
      methodChecklistHeading: '메서드 체크리스트',
      startRun: '실행 시작',
      restartRun: '다시 시작',
      openTasksHeading: '진행 중 작업',
      deskTasksEmpty: '이 데스크에 배정된 진행 중 작업이 없습니다.',
      starterDesksLabel: '스타터 데스크',
      adoptAsDesk: '내 데스크로 가져오기',
      bundledAppsHeading: '포함된 THIEPN 앱',
      includedChecklistHeading: '포함된 메서드 체크리스트',
      connectedSitesAndLinks: '연결된 외부 사이트 및 링크',
      saveToSites: '사이트로 저장',
      methodsTab: '메서드',
      workbenchInstrumentsLabel: '워크벤치 도구 모음',
      workbenchRailLabel: '워크벤치 사이드 레일',
      focusChronometer: '집중 크로노미터',
      fullView: '전체 화면',
      quickCaptureHeading: '빠른 캡처',
      captureModeInbox: '인박스',
      captureModeTask: '작업',
      captureModeSite: '사이트',
      capturePlaceholderSite: '허브에 저장할 웹사이트 URL 붙여넣기...',
      capturePlaceholderTask: '오늘의 우선순위 작업 추가...',
      capturePlaceholderInbox: '메모, 아이디어, URL을 인박스에 저장...',
      captureEmptyError: '메모, 작업 또는 웹사이트 URL을 입력해 주세요.',
      captureInvalidUrlError: '올바른 도메인 또는 URL을 입력해 주세요 (예: docs.python.org).',
      captureSubmitLabel: '빠른 캡처 저장',
      railManage: '관리',
      railDesksEmpty: '앱, 외부 사이트, 체크리스트, 문서, 작업을 묶는 워크스페이스 데스크를 만들어 보세요.',
      launchDockHeading: '빠른 실행 독',
      railDockEmpty: '허브 홈에서 THIEPN 앱을 고정하거나 외부 사이트를 저장하면 여기서 바로 실행할 수 있습니다.',
      siteModalAriaLabel: '외부 웹사이트 또는 도구 추가',
      siteModalTitle: '웹사이트 또는 외부 도구 추가',
      siteModalSubtitle: '자주 쓰는 사이트를 허브 런처에 두거나 워크스페이스 데스크에 연결하세요.',
      siteNameLabel: '사이트 또는 도구 이름',
      siteNamePlaceholder: '예: MDN Web Docs, 학교 LMS, GitHub',
      siteKindLabel: '분류',
      siteUrlLabel: '대상 URL',
      siteDescLabel: '간단한 메모 (선택)',
      siteDescPlaceholder: 'THIEPN과 함께 이 도구를 활용하는 방법',
      siteDeskLabel: '워크스페이스 데스크 지정 (선택)',
      siteDeskGeneralOption: '공용 런처 (모든 데스크)',
      siteUrlInvalidError: '올바른 웹사이트 도메인 또는 URL을 입력해 주세요 (예: developer.mozilla.org).',
      siteSaveFailedError: '웹사이트를 저장할 수 없습니다. URL을 확인 후 다시 시도해 주세요.',
      saveSiteBtn: '사이트 저장',
      returningGreeting: '다시 오셨군요',
      returningSubtitle: '즐겨찾기 앱, 저장한 사이트, 활성 데스크, 이어서 할 작업을 한눈에 확인하세요.',
      returningFavoritesAndSites: '즐겨찾기 · 고정 앱 및 사이트',
      returningAttentionTitle: '이어서 하기 및 확인할 항목',
      returningAllClear: '지금 바로 처리할 미완료 작업이나 대기 항목이 없습니다.',
      returningOpenWorkbench: '워크벤치 열기',
      returningExploreCatalogue: '14개 앱 둘러보기',
      draftRestoredBadge: '저장되지 않은 임시 초안 복원됨',
      draftAutoSavedNote: '임시 초안 로컬 자동 저장됨',
      discardDraft: '초안 버리기',
      syncConflictBanner:
        '다른 THIEPN Hub 탭에서 최신 변경 사항이 저장되었습니다. 덮어쓰기를 방지하려면 유지할 버전을 선택하세요.',
      syncLoadLatest: '다른 탭의 최신 내용 불러오기',
      syncKeepLocal: '현재 탭 유지',
    },
    common: {
      offlineBanner: '현재 오프라인 상태입니다. 로컬 허브, 워크스페이스, 플래너, 인박스 및 저장된 문서는 계속 사용할 수 있으며, 외부 앱 실행은 캐시되지 않은 경우 연결이 필요합니다.',
      undo: '실행 취소',
      cancel: '취소',
      save: '저장',
      delete: '삭제',
      edit: '편집',
      open: '열기',
      launchExternal: '새 탭에서 열기',
      activityAppLaunch: '앱 실행',
      activityResourceOpen: '로컬 문서',
      activityWorkspaceVisit: '워크스페이스',
      activityShortcutLaunch: '바로가기',
      activityFlowRun: '플로우 실행',
      all: '전체',
      none: '없음',
      today: '오늘',
      clearSearch: '검색 지우기',
    },
  },
};
