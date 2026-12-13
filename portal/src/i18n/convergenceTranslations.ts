import type { Locale, PortalDensityPreset, PortalModuleId } from '../types/hub';

export interface ConvergenceDictionary {
  launchpad: {
    title: string;
    tabFavorites: string;
    tabCollections: string;
    tabAllApps: string;
    viewGrid: string;
    viewTiles: string;
    viewList: string;
    filterPlaceholder: string;
    allCollections: string;
    uncategorized: string;
    appsCountSuffix: string;
    sitesCountSuffix: string;
    addAppToCollection: string;
    manageBoards: string;
    openSuite: string;
    emptyCollection: string;
    emptyFilter: string;
    pinApp: string;
    unpinApp: string;
    inspectApp: string;
    mixedAppsLabel: string;
    toggleAppInBoard: string;
    boardCreatedToast: string;
    contextAll: string;
    contextSpacesLabel: string;
    contextReturnAll: string;
    moreActions: string;
    openNewTab: string;
    moveToCollection: string;
    noCollection: string;
    editSite: string;
    removeSite: string;
    readLaterBoard: string;
    altLaunchHint: string;
    clearFilter: string;
    navPrimaryLabel: string;
  };
  appSwitcher: {
    triggerLabel: string;
    title: string;
    searchPlaceholder: string;
    allSuiteLink: string;
    pinnedSection: string;
    allAppsSection: string;
    noMatches: string;
    deepLinksLabel: string;
  };
  omnibox: {
    syntaxToggleLabel: string;
    enterLaunchHint: string;
    enterWebHint: string;
    shiftEnterWebHint: string;
    shiftEnterSmartHint: string;
    enterCopyHint: string;
    copiedAnswerToast: string;
    enterBehaviorLabel: string;
    enterModeSmart: string;
    enterModeWeb: string;
    enterModeSmartHint: string;
    enterModeWebHint: string;
    boardsPageTitle: string;
    boardsPageSubtitle: string;
  };
  desk: {
    pillarToday: string;
    pillarPlan: string;
    pillarFocusReview: string;
    pillarDocsSpaces: string;
  };
  customize: {
    buttonLabel: string;
    densityHeading: string;
    densityPresets: Record<PortalDensityPreset, { label: string; hint: string }>;
    launcherViewHeading: string;
    autoFocusLabel: string;
    autoFocusHint: string;
    newsCompactLabel: string;
    newsCompactHint: string;
    continueStripLabel: string;
    continueStripHint: string;
    moduleLabels: Record<PortalModuleId, string>;
  };
  news: {
    briefTab: string;
    briefTune: string;
    briefTopicsLabel: string;
    briefIncludeRss: string;
    muteKeywordsLabel: string;
    mutePlaceholder: string;
    muteAddBtn: string;
    removeMutedKeyword: string;
    mutedEmpty: string;
    allMutedNotice: string;
    resetMutedBtn: string;
    filteredHiddenSuffix: string;
    expandDigest: string;
    collapseDigest: string;
    hideNews: string;
    fallbackBadge: string;
    fallbackNotice: string;
  };
  weather: {
    loadingCity: string;
    retry: string;
    failedCity: string;
  };
  shortcuts: {
    buttonLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    searchFocus: string;
    launchTopItems: string;
    forceWebSearch: string;
    goPortal: string;
    goBoards: string;
    goDesk: string;
    goSuite: string;
    addSite: string;
    toggleHelp: string;
    closeOverlays: string;
  };
  transfer: {
    sectionTitle: string;
    sectionDesc: string;
    privacyNote: string;
    payloadSizeLabel: string;
    backupExportedToast: string;
    storageQuotaError: string;
    generateCopyCode: string;
    copyLocalLink: string;
    codeCopiedToast: string;
    linkCopiedToast: string;
    pastePlaceholder: string;
    previewBtn: string;
    invalidCodeError: string;
    confirmTitle: string;
    confirmSubtitle: string;
    confirmMergeBtn: string;
    confirmReplaceBtn: string;
    confirmCancelBtn: string;
    appliedToast: string;
    openInNewTabLabel: string;
    openInNewTabHint: string;
    backupHealthTitle: string;
    lastBackupLabel: string;
    neverBackedUp: string;
    quickExportBtn: string;
    quickImportBtn: string;
    summarySites: string;
    summaryCollections: string;
    summaryApps: string;
    summaryFeeds: string;
    summarySaved: string;
  };
  boards: {
    readLaterQuickAddPlaceholder: string;
    readLaterTitlePlaceholder: string;
    readLaterAddBtn: string;
    readLaterInvalidUrl: string;
  };
  startPage: {
    buttonLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    pwaSectionTitle: string;
    pwaInstalledStatus: string;
    pwaInstallCta: string;
    pwaIosCta: string;
    pwaGenericHint: string;
    browserHomeTitle: string;
    browserHomeDesc: string;
    copyUrl: string;
    copied: string;
    browserStepsChrome: string;
    browserStepsFirefox: string;
    browserStepsSafari: string;
    openSearchTitle: string;
    openSearchDesc: string;
    openSearchTemplateLabel: string;
    bookmarkletTitle: string;
    bookmarkletDesc: string;
    bookmarkletLinkLabel: string;
    bookmarkletCopyBtn: string;
    clipConfirmNotice: string;
  };
}

export const CONVERGENCE_TRANSLATIONS: Record<Locale, ConvergenceDictionary> = {
  en: {
    launchpad: {
      title: 'Launchpad',
      tabFavorites: 'Favorites',
      tabCollections: 'Collections',
      tabAllApps: 'All 14 Apps',
      viewGrid: 'Grid',
      viewTiles: 'Tiles',
      viewList: 'List',
      filterPlaceholder: 'Filter sites or apps...',
      allCollections: 'All saved',
      uncategorized: 'General',
      appsCountSuffix: 'apps',
      sitesCountSuffix: 'sites',
      addAppToCollection: 'Add THIEPN App',
      manageBoards: 'Manage Boards',
      openSuite: 'Full Suite',
      emptyCollection: 'No websites or THIEPN apps in this collection yet.',
      emptyFilter: 'No matching sites or apps.',
      pinApp: 'Pin app to Favorites',
      unpinApp: 'Unpin app from Favorites',
      inspectApp: 'Details',
      mixedAppsLabel: 'THIEPN Apps in this board',
      toggleAppInBoard: 'Link THIEPN apps',
      boardCreatedToast: 'Collection created',
      contextAll: 'All',
      contextSpacesLabel: 'Context',
      contextReturnAll: 'Show all',
      moreActions: 'More actions',
      openNewTab: 'Open in New Tab',
      moveToCollection: 'Move to Collection',
      noCollection: 'General (no collection)',
      editSite: 'Edit Website',
      removeSite: 'Remove Website',
      readLaterBoard: 'Read Later',
      altLaunchHint: 'Press 1–9 to launch · Hold Shift for numbers',
      clearFilter: 'Clear filter',
      navPrimaryLabel: 'Primary navigation',
    },
    appSwitcher: {
      triggerLabel: 'THIEPN Apps',
      title: 'All 14 THIEPN Apps',
      searchPlaceholder: 'Jump to app or action...',
      allSuiteLink: 'Open Suite Catalogue',
      pinnedSection: 'Pinned',
      allAppsSection: 'All Applications',
      noMatches: 'No matching applications.',
      deepLinksLabel: 'Quick Actions',
    },
    omnibox: {
      syntaxToggleLabel: 'Search & command shortcuts',
      enterLaunchHint: 'Enter: Open',
      enterWebHint: 'Enter: Web search',
      shiftEnterWebHint: 'Shift+Enter: Web',
      shiftEnterSmartHint: 'Shift+Enter: Top match',
      enterCopyHint: 'Enter: Copy answer',
      copiedAnswerToast: 'Copied result',
      enterBehaviorLabel: 'Omnibox Enter Behavior',
      enterModeSmart: 'Smart-first',
      enterModeWeb: 'Web search',
      enterModeSmartHint: 'Open exact sites, apps, math & @bangs on Enter; search the web otherwise.',
      enterModeWebHint: 'Always search the web on Enter (unless you pick a row or type a URL/@bang).',
      boardsPageTitle: 'Boards & Sites',
      boardsPageSubtitle: 'Bookmarks, collections, Read Later, and @search shortcuts',
    },
    desk: {
      pillarToday: 'Today',
      pillarPlan: 'Plan',
      pillarFocusReview: 'Focus & Review',
      pillarDocsSpaces: 'Docs & Spaces',
    },
    customize: {
      buttonLabel: 'Customize',
      densityHeading: 'Homepage Density Preset',
      densityPresets: {
        focus: { label: 'Focus', hint: 'Launchpad, Weather, Tasks & Habits — hides News' },
        balanced: { label: 'Balanced', hint: 'Launchpad + Today glance + compact My Brief' },
        command: { label: 'Command', hint: 'High-density icon grid with all modules active' },
      },
      launcherViewHeading: 'Default Launchpad View',
      autoFocusLabel: 'Auto-focus Omnibox on load',
      autoFocusHint: 'Start typing immediately when opening a new start page tab.',
      newsCompactLabel: 'Compact News Digest',
      newsCompactHint: 'Show a restrained 4-story digest with expand toggle.',
      continueStripLabel: 'Continue & Read Later Strip',
      continueStripHint: 'Show recent visits, active tasks, and Read Later links under the Launchpad.',
      moduleLabels: {
        websites: 'Launchpad: Websites & Collections',
        apps: 'Launchpad: All 14 THIEPN Apps',
        weather: 'Today & Weather Forecast',
        tasks: 'Focus Timer & Today Tasks',
        calendar: 'Daily Habits & Up Next',
        workspaces: 'Quick Scratchpad',
        feeds: 'My Brief, Topics & RSS Digest',
        utilities: 'Quick Utilities Strip',
      },
    },
    news: {
      briefTab: 'My Brief',
      briefTune: 'Tune Brief',
      briefTopicsLabel: 'Included topics',
      briefIncludeRss: 'Include my custom RSS feeds',
      muteKeywordsLabel: 'Muted keywords',
      mutePlaceholder: 'Mute topic or word (e.g. crypto)...',
      muteAddBtn: 'Mute',
      removeMutedKeyword: 'Remove muted keyword',
      mutedEmpty: 'No muted keywords yet.',
      allMutedNotice: 'All stories in this view are hidden by your muted keywords.',
      resetMutedBtn: 'Clear muted keywords',
      filteredHiddenSuffix: 'filtered out',
      expandDigest: 'Show more',
      collapseDigest: 'Compact view',
      hideNews: 'Hide News',
      fallbackBadge: 'Backup source',
      fallbackNotice: 'Regional feeds were unreachable — showing live backup articles.',
    },
    weather: {
      loadingCity: 'Loading weather...',
      retry: 'Retry',
      failedCity: 'Weather unavailable for this city.',
    },
    shortcuts: {
      buttonLabel: 'Shortcuts',
      modalTitle: 'Keyboard Shortcuts',
      modalSubtitle: 'Move through THIEPN without lifting your hands from the keyboard.',
      searchFocus: 'Focus Universal Omnibox',
      launchTopItems: 'Launch visible Launchpad items 1–9 (hold Shift to preview numbers)',
      forceWebSearch: 'Run alternate Omnibox action (Web search / Top match)',
      goPortal: 'Go to Portal',
      goBoards: 'Go to Boards & Read Later',
      goDesk: 'Go to My Desk',
      goSuite: 'Go to THIEPN Suite',
      addSite: 'Add a new website',
      toggleHelp: 'Open keyboard shortcuts',
      closeOverlays: 'Close active dialog or sheet',
    },
    transfer: {
      sectionTitle: 'Transfer to Another Device (Zero-Server)',
      sectionDesc: 'Includes all sites, collections, pins, feeds, Read Later, muted keywords, Brief and launcher settings. Excludes accounts, workspace data, documents, notes and other preferences. Limit 64 KiB.',
      privacyNote: 'Stays in your browser (#transfer= hash is never sent to any server). Private tasks, documents, and history are excluded.',
      payloadSizeLabel: 'Portable size',
      backupExportedToast: 'JSON backup downloaded',
      storageQuotaError: 'Local browser storage quota reached or unavailable.',
      generateCopyCode: 'Copy Transfer Code',
      copyLocalLink: 'Copy Local Transfer Link',
      codeCopiedToast: 'Portable transfer code copied',
      linkCopiedToast: 'Local transfer link copied',
      pastePlaceholder: 'Paste a thiepn-xfer-v1 code or #transfer= link...',
      previewBtn: 'Preview & Import',
      invalidCodeError: 'That transfer code is invalid or contains unsafe links.',
      confirmTitle: 'Import Portal Setup from Another Device',
      confirmSubtitle: 'Replace deletes local portal lists and overwrites transferred settings. Merge keeps local records and skips matching links.',
      confirmMergeBtn: 'Merge with this device',
      confirmReplaceBtn: 'Replace portal setup',
      confirmCancelBtn: 'Cancel',
      appliedToast: 'Device transfer applied',
      openInNewTabLabel: 'Open external websites in a new tab',
      openInNewTabHint: 'Keep THIEPN open as your anchor tab when launching websites.',
      backupHealthTitle: 'Quick Local Backup',
      lastBackupLabel: 'Last backed up',
      neverBackedUp: 'Not backed up yet',
      quickExportBtn: 'Export JSON',
      quickImportBtn: 'Import JSON',
      summarySites: 'websites',
      summaryCollections: 'collections',
      summaryApps: 'pinned apps',
      summaryFeeds: 'RSS feeds',
      summarySaved: 'Read Later items',
    },
    boards: {
      readLaterQuickAddPlaceholder: 'Paste an article or link URL (https://...)...',
      readLaterTitlePlaceholder: 'Optional title...',
      readLaterAddBtn: 'Save to Read Later',
      readLaterInvalidUrl: 'Enter a valid http:// or https:// URL.',
    },
    startPage: {
      buttonLabel: 'Start Page & Transfer',
      modalTitle: 'Start Page, Return & Device Transfer',
      modalSubtitle: 'Make THIEPN your daily browser home, control tab behavior, and transfer your setup across devices.',
      pwaSectionTitle: 'Install as Desktop or Mobile App',
      pwaInstalledStatus: 'Already running as an installed app.',
      pwaInstallCta: 'Install THIEPN App',
      pwaIosCta: 'iOS Add to Home Screen Guide',
      pwaGenericHint: 'Use your browser menu ("Install App" or "Add to Home Screen") to launch THIEPN standalone.',
      browserHomeTitle: 'Set as Browser Homepage / Startup Page',
      browserHomeDesc: 'Copy this URL into your browser startup or homepage settings:',
      copyUrl: 'Copy URL',
      copied: 'Copied',
      browserStepsChrome: 'Chrome / Edge: Settings -> On startup -> Open a specific page -> paste URL.',
      browserStepsFirefox: 'Firefox: Settings -> Home -> Homepage and new windows -> Custom URLs.',
      browserStepsSafari: 'Safari: Settings -> General -> Homepage -> paste URL (and set New windows open with Homepage).',
      openSearchTitle: 'Address-Bar Search (?q=)',
      openSearchDesc: 'Add THIEPN as a custom search engine in your browser to run @bangs, math, and FX directly from the address bar:',
      openSearchTemplateLabel: 'Search Engine URL Template',
      bookmarkletTitle: '1-Click Save Webpage Bookmarklet',
      bookmarkletDesc: 'Drag this button to your browser bookmarks bar (or copy the script) to clip any webpage into THIEPN:',
      bookmarkletLinkLabel: 'Save to THIEPN',
      bookmarkletCopyBtn: 'Copy Bookmarklet',
      clipConfirmNotice: 'Review and save this clipped webpage to your THIEPN Boards.',
    },
  },
  de: {
    launchpad: {
      title: 'Launchpad',
      tabFavorites: 'Favoriten',
      tabCollections: 'Sammlungen',
      tabAllApps: 'Alle 14 Apps',
      viewGrid: 'Raster',
      viewTiles: 'Kacheln',
      viewList: 'Liste',
      filterPlaceholder: 'Websites oder Apps filtern...',
      allCollections: 'Alle gespeicherten',
      uncategorized: 'Allgemein',
      appsCountSuffix: 'Apps',
      sitesCountSuffix: 'Websites',
      addAppToCollection: 'THIEPN-App hinzufügen',
      manageBoards: 'Boards verwalten',
      openSuite: 'Alle Apps',
      emptyCollection: 'Noch keine Websites oder THIEPN-Apps in dieser Sammlung.',
      emptyFilter: 'Keine passenden Websites oder Apps.',
      pinApp: 'App an Favoriten anheften',
      unpinApp: 'App aus Favoriten lösen',
      inspectApp: 'Details',
      mixedAppsLabel: 'THIEPN-Apps in diesem Board',
      toggleAppInBoard: 'THIEPN-Apps verknüpfen',
      boardCreatedToast: 'Sammlung erstellt',
      contextAll: 'Alle',
      contextSpacesLabel: 'Kontext',
      contextReturnAll: 'Alle zeigen',
      moreActions: 'Weitere Aktionen',
      openNewTab: 'In neuem Tab öffnen',
      moveToCollection: 'In Sammlung verschieben',
      noCollection: 'Allgemein (ohne Sammlung)',
      editSite: 'Website bearbeiten',
      removeSite: 'Website entfernen',
      readLaterBoard: 'Später lesen',
      altLaunchHint: 'Drücke 1–9 zum Starten · Umschalt zeigt Nummern',
      clearFilter: 'Filter löschen',
      navPrimaryLabel: 'Hauptnavigation',
    },
    appSwitcher: {
      triggerLabel: 'THIEPN Apps',
      title: 'Alle 14 THIEPN-Apps',
      searchPlaceholder: 'App oder Aktion suchen...',
      allSuiteLink: 'App-Katalog öffnen',
      pinnedSection: 'Angeheftet',
      allAppsSection: 'Alle Anwendungen',
      noMatches: 'Keine passenden Anwendungen.',
      deepLinksLabel: 'Schnellaktionen',
    },
    omnibox: {
      syntaxToggleLabel: 'Such- & Befehlshilfe',
      enterLaunchHint: 'Enter: Öffnen',
      enterWebHint: 'Enter: Websuche',
      shiftEnterWebHint: 'Umschalt+Enter: Web',
      shiftEnterSmartHint: 'Umschalt+Enter: Top-Treffer',
      enterCopyHint: 'Enter: Ergebnis kopieren',
      copiedAnswerToast: 'Ergebnis kopiert',
      enterBehaviorLabel: 'Omnibox Enter-Verhalten',
      enterModeSmart: 'Smart-first',
      enterModeWeb: 'Websuche',
      enterModeSmartHint: 'Öffnet exakte Websites, Apps, Mathe & @bangs mit Enter; sonst Websuche.',
      enterModeWebHint: 'Sucht mit Enter immer im Web (außer bei Zeilenauswahl, URL oder @bang).',
      boardsPageTitle: 'Boards & Websites',
      boardsPageSubtitle: 'Lesezeichen, Sammlungen, Später lesen & @Suchkürzel',
    },
    desk: {
      pillarToday: 'Heute',
      pillarPlan: 'Planen',
      pillarFocusReview: 'Fokus & Rückblick',
      pillarDocsSpaces: 'Dokus & Bereiche',
    },
    customize: {
      buttonLabel: 'Anpassen',
      densityHeading: 'Startseiten-Dichte',
      densityPresets: {
        focus: { label: 'Fokus', hint: 'Launchpad, Wetter, Aufgaben & Gewohnheiten — ohne News' },
        balanced: { label: 'Ausgewogen', hint: 'Launchpad + Heute-Überblick + kompaktes Mein Briefing' },
        command: { label: 'Kompakt', hint: 'Dichtes Symbolraster mit allen aktiven Modulen' },
      },
      launcherViewHeading: 'Standard-Ansicht im Launchpad',
      autoFocusLabel: 'Omnibox beim Laden fokussieren',
      autoFocusHint: 'Direkt lostippen, sobald ein neuer Startseiten-Tab geöffnet wird.',
      newsCompactLabel: 'Kompakter News-Digest',
      newsCompactHint: 'Zeigt 4 kompakte Meldungen mit Erweiterungs-Toggle.',
      continueStripLabel: 'Weiterarbeiten- & Leseliste-Leiste',
      continueStripHint: 'Zeigt letzte Besuche, aktive Aufgaben und Später-lesen-Links unter dem Launchpad.',
      moduleLabels: {
        websites: 'Launchpad: Websites & Sammlungen',
        apps: 'Launchpad: Alle 14 THIEPN-Apps',
        weather: 'Heute & Wettervorhersage',
        tasks: 'Fokus-Timer & Heutige Aufgaben',
        calendar: 'Tägliche Gewohnheiten & Als Nächstes',
        workspaces: 'Schnell-Notizblock',
        feeds: 'Mein Briefing, Themen & RSS-Digest',
        utilities: 'Schnellwerkzeuge',
      },
    },
    news: {
      briefTab: 'Mein Briefing',
      briefTune: 'Briefing anpassen',
      briefTopicsLabel: 'Enthaltene Themen',
      briefIncludeRss: 'Eigene RSS-Feeds einbinden',
      muteKeywordsLabel: 'Stummgeschaltete Begriffe',
      mutePlaceholder: 'Begriff ausblenden (z. B. Krypto)...',
      muteAddBtn: 'Ausblenden',
      removeMutedKeyword: 'Stummgeschalteten Begriff entfernen',
      mutedEmpty: 'Noch keine stummgeschalteten Begriffe.',
      allMutedNotice: 'Alle Meldungen in dieser Ansicht werden durch deine stummgeschalteten Begriffe ausgeblendet.',
      resetMutedBtn: 'Filter zurücksetzen',
      filteredHiddenSuffix: 'ausgeblendet',
      expandDigest: 'Mehr anzeigen',
      collapseDigest: 'Kompakte Ansicht',
      hideNews: 'News ausblenden',
      fallbackBadge: 'Ausweichquelle',
      fallbackNotice: 'Regionale Feeds nicht erreichbar — Live-Ausweichmeldungen werden angezeigt.',
    },
    weather: {
      loadingCity: 'Wetter wird geladen...',
      retry: 'Erneut laden',
      failedCity: 'Wetter für diese Stadt nicht verfügbar.',
    },
    shortcuts: {
      buttonLabel: 'Tastenkürzel',
      modalTitle: 'Tastenkürzel',
      modalSubtitle: 'Bedienung von THIEPN direkt über die Tastatur.',
      searchFocus: 'Universelle Omnibox fokussieren',
      launchTopItems: 'Sichtbare Launchpad-Einträge 1–9 öffnen (Umschalt zeigt Nummern)',
      forceWebSearch: 'Alternative Omnibox-Aktion (Websuche / Top-Treffer)',
      goPortal: 'Zum Portal',
      goBoards: 'Zu Boards & Später lesen',
      goDesk: 'Zu Mein Desk',
      goSuite: 'Zur THIEPN Suite',
      addSite: 'Neue Website hinzufügen',
      toggleHelp: 'Tastenkürzel öffnen',
      closeOverlays: 'Aktiven Dialog schließen',
    },
    transfer: {
      sectionTitle: 'Auf anderes Gerät übertragen (Ohne Server)',
      sectionDesc: 'Alle Websites, Sammlungen, Pins, Feeds, Leseliste, stumme Wörter, Brief- und Launcher-Einstellungen. Ohne Konten, Arbeitsbereiche, Dokumente, Notizen und sonstige Einstellungen. Maximal 64 KiB.',
      privacyNote: 'Bleibt im Browser (#transfer= wird nie an Server gesendet). Private Aufgaben, Dokumente und Verlauf werden nicht enthalten.',
      payloadSizeLabel: 'Paketgröße',
      backupExportedToast: 'JSON-Backup heruntergeladen',
      storageQuotaError: 'Lokaler Browser-Speicher voll oder nicht verfügbar.',
      generateCopyCode: 'Transfer-Code kopieren',
      copyLocalLink: 'Lokalen Transfer-Link kopieren',
      codeCopiedToast: 'Transfer-Code kopiert',
      linkCopiedToast: 'Transfer-Link kopiert',
      pastePlaceholder: 'thiepn-xfer-v1 Code oder #transfer= Link einfügen...',
      previewBtn: 'Vorschau & Import',
      invalidCodeError: 'Dieser Transfer-Code ist ungültig oder enthält unsichere Links.',
      confirmTitle: 'Portal-Setup von anderem Gerät importieren',
      confirmSubtitle: 'Ersetzen löscht lokale Portallisten und überschreibt übertragene Einstellungen. Zusammenführen behält lokale Daten und überspringt gleiche Links.',
      confirmMergeBtn: 'Mit diesem Gerät zusammenführen',
      confirmReplaceBtn: 'Portal-Setup ersetzen',
      confirmCancelBtn: 'Abbrechen',
      appliedToast: 'Geräte-Transfer übernommen',
      openInNewTabLabel: 'Externe Websites in neuem Tab öffnen',
      openInNewTabHint: 'Hält THIEPN beim Öffnen von Websites als Anker-Tab offen.',
      backupHealthTitle: 'Schnelles lokales Backup',
      lastBackupLabel: 'Letztes Backup',
      neverBackedUp: 'Noch kein Backup erstellt',
      quickExportBtn: 'JSON exportieren',
      quickImportBtn: 'JSON importieren',
      summarySites: 'Websites',
      summaryCollections: 'Sammlungen',
      summaryApps: 'angeheftete Apps',
      summaryFeeds: 'RSS-Feeds',
      summarySaved: 'Später-lesen-Artikel',
    },
    boards: {
      readLaterQuickAddPlaceholder: 'Artikel- oder Link-URL einfügen (https://...)...',
      readLaterTitlePlaceholder: 'Optionaler Titel...',
      readLaterAddBtn: 'Für später speichern',
      readLaterInvalidUrl: 'Bitte eine gültige http:// oder https:// URL eingeben.',
    },
    startPage: {
      buttonLabel: 'Startseite & Transfer',
      modalTitle: 'Startseite, Tab-Verhalten & Transfer',
      modalSubtitle: 'Nutze THIEPN als Browser-Startseite, steuere das Tab-Verhalten und übertrage dein Setup geräteübergreifend.',
      pwaSectionTitle: 'Als Desktop- oder Mobile-App installieren',
      pwaInstalledStatus: 'Bereits als installierte App aktiv.',
      pwaInstallCta: 'THIEPN-App installieren',
      pwaIosCta: 'iOS Zum Home-Bildschirm Anleitung',
      pwaGenericHint: 'Nutze das Browser-Menü („App installieren“ oder „Zum Home-Bildschirm“).',
      browserHomeTitle: 'Als Browser-Startseite festlegen',
      browserHomeDesc: 'Kopiere diese URL in die Startseiten-Einstellungen deines Browsers:',
      copyUrl: 'URL kopieren',
      copied: 'Kopiert',
      browserStepsChrome: 'Chrome / Edge: Einstellungen -> Beim Start -> Bestimmte Seite öffnen -> URL einfügen.',
      browserStepsFirefox: 'Firefox: Einstellungen -> Startseite -> Benutzerdefinierte Adressen.',
      browserStepsSafari: 'Safari: Einstellungen -> Allgemein -> Homepage -> URL einfügen.',
      openSearchTitle: 'Adressleisten-Suche (?q=)',
      openSearchDesc: 'Füge THIEPN als benutzerdefinierte Suchmaschine hinzu, um @bangs, Mathe & Währungen direkt aus der Adressleiste zu starten:',
      openSearchTemplateLabel: 'Suchmaschinen-URL-Vorlage',
      bookmarkletTitle: '1-Klick-Lesezeichen-Clipper (Bookmarklet)',
      bookmarkletDesc: 'Ziehe diesen Button in deine Lesezeichenleiste (oder kopiere den Code), um jede Webseite direkt in THIEPN zu speichern:',
      bookmarkletLinkLabel: 'In THIEPN speichern',
      bookmarkletCopyBtn: 'Bookmarklet kopieren',
      clipConfirmNotice: 'Prüfe und speichere diese Webseite in deinen THIEPN-Boards.',
    },
  },
  ko: {
    launchpad: {
      title: '런치패드',
      tabFavorites: '즐겨찾기',
      tabCollections: '컬렉션',
      tabAllApps: '전체 14개 앱',
      viewGrid: '그리드',
      viewTiles: '타일',
      viewList: '목록',
      filterPlaceholder: '웹사이트 또는 앱 필터...',
      allCollections: '전체 저장됨',
      uncategorized: '일반',
      appsCountSuffix: '개 앱',
      sitesCountSuffix: '개 사이트',
      addAppToCollection: 'THIEPN 앱 추가',
      manageBoards: '보드 관리',
      openSuite: '전체 스위트',
      emptyCollection: '이 컬렉션에 아직 웹사이트나 THIEPN 앱이 없습니다.',
      emptyFilter: '일치하는 웹사이트나 앱이 없습니다.',
      pinApp: '즐겨찾기에 앱 고정',
      unpinApp: '즐겨찾기에서 앱 해제',
      inspectApp: '상세',
      mixedAppsLabel: '이 보드의 THIEPN 앱',
      toggleAppInBoard: 'THIEPN 앱 연결',
      boardCreatedToast: '컬렉션이 생성되었습니다',
      contextAll: '전체',
      contextSpacesLabel: '컨텍스트',
      contextReturnAll: '전체 보기',
      moreActions: '추가 작업',
      openNewTab: '새 탭에서 열기',
      moveToCollection: '컬렉션으로 이동',
      noCollection: '일반 (컬렉션 없음)',
      editSite: '웹사이트 편집',
      removeSite: '웹사이트 삭제',
      readLaterBoard: '나중에 읽기',
      altLaunchHint: '1–9 키로 바로 실행 · Shift 키로 번호 표시',
      clearFilter: '필터 지우기',
      navPrimaryLabel: '주요 탐색',
    },
    appSwitcher: {
      triggerLabel: 'THIEPN 앱',
      title: '전체 14개 THIEPN 앱',
      searchPlaceholder: '앱 또는 빠른 작업 검색...',
      allSuiteLink: '스위트 카탈로그 열기',
      pinnedSection: '고정됨',
      allAppsSection: '모든 앱',
      noMatches: '일치하는 앱이 없습니다.',
      deepLinksLabel: '빠른 작업',
    },
    omnibox: {
      syntaxToggleLabel: '검색 및 명령 단축어 안내',
      enterLaunchHint: 'Enter: 열기',
      enterWebHint: 'Enter: 웹 검색',
      shiftEnterWebHint: 'Shift+Enter: 웹 검색',
      shiftEnterSmartHint: 'Shift+Enter: 최상단 항목',
      enterCopyHint: 'Enter: 결과 복사',
      copiedAnswerToast: '결과가 복사되었습니다',
      enterBehaviorLabel: '옴니박스 Enter 동작',
      enterModeSmart: '스마트 우선',
      enterModeWeb: '웹 검색 우선',
      enterModeSmartHint: '정확한 사이트·앱·계산·@뱅은 바로 열고, 일반 검색어는 웹 검색을 실행합니다.',
      enterModeWebHint: '목록을 선택하거나 URL/@뱅을 입력하지 않으면 Enter로 항상 웹 검색을 실행합니다.',
      boardsPageTitle: '보드 & 웹사이트',
      boardsPageSubtitle: '북마크, 컬렉션, 나중에 읽기 및 @검색 단축어',
    },
    desk: {
      pillarToday: '오늘',
      pillarPlan: '계획',
      pillarFocusReview: '집중 · 회고',
      pillarDocsSpaces: '문서 · 공간',
    },
    customize: {
      buttonLabel: '맞춤 설정',
      densityHeading: '홈 화면 밀도 프리셋',
      densityPresets: {
        focus: { label: '집중', hint: '런치패드, 날씨, 할 일 및 습관 — 뉴스 숨김' },
        balanced: { label: '균형', hint: '런치패드 + 오늘 요약 + 컴팩트 내 브리핑' },
        command: { label: '커맨드', hint: '모든 모듈이 활성화된 고밀도 아이콘 그리드' },
      },
      launcherViewHeading: '기본 런치패드 보기',
      autoFocusLabel: '열 때 옴니박스 자동 포커스',
      autoFocusHint: '새 시작 페이지를 열자마자 바로 검색어를 입력합니다.',
      newsCompactLabel: '컴팩트 뉴스 다이제스트',
      newsCompactHint: '기본 4개 헤드라인만 깔끔하게 표시하고 펼치기 지원.',
      continueStripLabel: '이어하기 · 나중에 읽기 바',
      continueStripHint: '런치패드 아래에 최근 방문, 진행 작업, 나중에 읽기 항목을 표시합니다.',
      moduleLabels: {
        websites: '런치패드: 웹사이트 & 컬렉션',
        apps: '런치패드: 전체 14개 THIEPN 앱',
        weather: '오늘 & 날씨 예보',
        tasks: '집중 타이머 & 오늘 할 일',
        calendar: '데일리 습관 & 다음 일정',
        workspaces: '빠른 스크래치패드',
        feeds: '내 브리핑, 토픽 & RSS 다이제스트',
        utilities: '빠른 유틸리티',
      },
    },
    news: {
      briefTab: '내 브리핑',
      briefTune: '브리핑 설정',
      briefTopicsLabel: '포함할 토픽',
      briefIncludeRss: '내 RSS 피드 함께 보기',
      muteKeywordsLabel: '숨길 키워드',
      mutePlaceholder: '제외할 단어 입력 (예: 광고)...',
      muteAddBtn: '숨김 추가',
      removeMutedKeyword: '숨긴 키워드 제거',
      mutedEmpty: '숨긴 키워드가 없습니다.',
      allMutedNotice: '현재 보기의 모든 기사가 숨김 키워드 필터로 가려졌습니다.',
      resetMutedBtn: '숨김 키워드 초기화',
      filteredHiddenSuffix: '건 제외됨',
      expandDigest: '더 보기',
      collapseDigest: '간단히 보기',
      hideNews: '뉴스 숨기기',
      fallbackBadge: '대체 소스',
      fallbackNotice: '지역 뉴스 피드에 연결할 수 없어 실시간 대체 기사를 표시합니다.',
    },
    weather: {
      loadingCity: '날씨 불러오는 중...',
      retry: '다시 시도',
      failedCity: '이 도시의 날씨를 불러올 수 없습니다.',
    },
    shortcuts: {
      buttonLabel: '단축키',
      modalTitle: '키보드 단축키',
      modalSubtitle: '마우스 없이 THIEPN의 주요 기능을 빠르게 실행하세요.',
      searchFocus: '통합 옴니박스 포커스',
      launchTopItems: '화면에 보이는 런치패드 1–9번 실행 (Shift 키로 번호 미리보기)',
      forceWebSearch: '옴니박스 보조 동작 실행 (웹 검색 / 최상단 항목)',
      goPortal: '포털로 이동',
      goBoards: '보드 및 나중에 읽기로 이동',
      goDesk: '내 데스크로 이동',
      goSuite: 'THIEPN 스위트로 이동',
      addSite: '새 웹사이트 추가',
      toggleHelp: '단축키 안내 열기',
      closeOverlays: '열린 창 또는 시트 닫기',
    },
    transfer: {
      sectionTitle: '다른 기기로 전송 (무서버)',
      sectionDesc: '사이트, 컬렉션, 고정 앱, 피드, 읽기 목록, 숨긴 키워드, 브리핑 및 런처 설정 포함. 계정, 작업 공간, 문서, 메모와 기타 설정 제외. 최대 64 KiB.',
      privacyNote: '브라우저 안에서만 처리됩니다(#transfer= 해시는 서버로 전송되지 않음). 개인 할 일·문서·기록은 포함되지 않습니다.',
      payloadSizeLabel: '전송 크기',
      backupExportedToast: 'JSON 백업 파일이 다운로드되었습니다',
      storageQuotaError: '브라우저 로컬 저장 공간이 가득 찼거나 사용할 수 없습니다.',
      generateCopyCode: '전송 코드 복사',
      copyLocalLink: '로컬 전송 링크 복사',
      codeCopiedToast: '전송 코드가 복사되었습니다',
      linkCopiedToast: '로컬 전송 링크가 복사되었습니다',
      pastePlaceholder: 'thiepn-xfer-v1 코드 또는 #transfer= 링크 붙여넣기...',
      previewBtn: '미리보기 및 가져오기',
      invalidCodeError: '유효하지 않거나 안전하지 않은 링크가 포함된 코드입니다.',
      confirmTitle: '다른 기기의 포털 설정 가져오기',
      confirmSubtitle: '교체하면 로컬 포털 목록이 삭제되고 전송된 설정으로 덮어씁니다. 병합은 기존 기록을 유지하고 중복 링크를 건너뜁니다.',
      confirmMergeBtn: '현재 기기와 병합',
      confirmReplaceBtn: '포털 설정 덮어쓰기',
      confirmCancelBtn: '취소',
      appliedToast: '기기 전송이 적용되었습니다',
      openInNewTabLabel: '외부 웹사이트를 새 탭에서 열기',
      openInNewTabHint: '외부 사이트를 열어도 THIEPN 시작 페이지 탭이 유지됩니다.',
      backupHealthTitle: '빠른 로컬 백업',
      lastBackupLabel: '마지막 백업',
      neverBackedUp: '아직 백업되지 않음',
      quickExportBtn: 'JSON 내보내기',
      quickImportBtn: 'JSON 가져오기',
      summarySites: '웹사이트',
      summaryCollections: '컬렉션',
      summaryApps: '고정된 앱',
      summaryFeeds: 'RSS 피드',
      summarySaved: '나중에 읽기',
    },
    boards: {
      readLaterQuickAddPlaceholder: '기사 또는 웹페이지 URL 붙여넣기 (https://...)...',
      readLaterTitlePlaceholder: '제목 (선택)...',
      readLaterAddBtn: '나중에 읽기에 저장',
      readLaterInvalidUrl: '올바른 http:// 또는 https:// 주소를 입력하세요.',
    },
    startPage: {
      buttonLabel: '시작 페이지 · 전송',
      modalTitle: '시작 페이지, 탭 제어 및 기기 전송',
      modalSubtitle: 'THIEPN을 브라우저 홈으로 지정하고 탭 열기 방식 및 기기 간 설정 전송을 관리하세요.',
      pwaSectionTitle: '데스크톱 / 모바일 앱으로 설치',
      pwaInstalledStatus: '이미 설치된 앱으로 실행 중입니다.',
      pwaInstallCta: 'THIEPN 앱 설치',
      pwaIosCta: 'iOS 홈 화면 추가 안내',
      pwaGenericHint: '브라우저 메뉴의 "앱 설치" 또는 "홈 화면에 추가"로 독립 실행할 수 있습니다.',
      browserHomeTitle: '브라우저 홈페이지 / 시작 페이지 설정',
      browserHomeDesc: '아래 주소를 복사해 브라우저 시작 페이지 설정에 붙여넣으세요:',
      copyUrl: 'URL 복사',
      copied: '복사됨',
      browserStepsChrome: 'Chrome / Edge: 설정 -> 시작 그룹 -> 특정 페이지 열기 -> URL 붙여넣기.',
      browserStepsFirefox: 'Firefox: 설정 -> 홈 -> 홈페이지 및 새 창 -> 사용자 지정 URL.',
      browserStepsSafari: 'Safari: 설정 -> 일반 -> 홈페이지 -> URL 붙여넣기.',
      openSearchTitle: '주소창 통합 검색 (?q=)',
      openSearchDesc: '브라우저의 사용자 지정 검색 엔진에 THIEPN을 등록하면 주소창에서 바로 @뱅, 계산, 환율을 실행할 수 있습니다:',
      openSearchTemplateLabel: '검색 엔진 URL 템플릿',
      bookmarkletTitle: '원클릭 웹페이지 저장 북마클릿',
      bookmarkletDesc: '아래 버튼을 브라우저 북마크바에 끌어다 놓거나 코드를 복사해 어떤 웹페이지든 THIEPN으로 저장하세요:',
      bookmarkletLinkLabel: 'THIEPN에 저장',
      bookmarkletCopyBtn: '북마클릿 복사',
      clipConfirmNotice: '클립한 웹페이지를 확인한 뒤 THIEPN 보드에 저장하세요.',
    },
  },
};
