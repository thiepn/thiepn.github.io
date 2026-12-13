import type {
  ExternalSiteCategory,
  Locale,
  PortalModuleId,
  SearchCategoryId,
} from '../types/hub';

export interface PortalDictionary {
  brandTagline: string;
  navPortal: string;
  searchPlaceholder: string;
  searchButton: string;
  searchProviderLabel: string;
  searchDirectOpen: string;
  searchWebAction: string;
  searchCopyResult: string;
  searchCopied: string;
  searchNoLocalMatches: string;
  searchCategories: Record<SearchCategoryId, string>;
  ribbonAllApps: string;
  ribbonAddSite: string;
  ribbonPinned: string;
  customizeBtn: string;
  customizeTitle: string;
  customizeSubtitle: string;
  customizeModulesHeading: string;
  customizeSearchHeading: string;
  customizeLinkBehavior: string;
  customizeOpenNewTab: string;
  customizeOpenSameTab: string;
  customizeTempUnit: string;
  customizeReset: string;
  customizeMoveUp: string;
  customizeMoveDown: string;
  modules: Record<PortalModuleId, string>;
  mobileTabs: {
    launch: string;
    daily: string;
    feeds: string;
    tools: string;
  };
  websites: {
    title: string;
    subtitle: string;
    allCategories: string;
    pinnedOnly: string;
    frequentLabel: string;
    addSite: string;
    editSite: string;
    starterPackBtn: string;
    importBookmarks: string;
    exportBookmarks: string;
    emptyTitle: string;
    emptyBody: string;
    pinAction: string;
    unpinAction: string;
    favAction: string;
    moveLeft: string;
    moveRight: string;
    categoryLabel: string;
    iconLabel: string;
    iconPlaceholder: string;
    openInNewTabLabel: string;
    pinnedOnRibbon: string;
    categories: Record<ExternalSiteCategory, string>;
  };
  apps: {
    title: string;
    subtitle: string;
    allCount: string;
    favoritesOnly: string;
    directoryLink: string;
    inspectBtn: string;
    launchBtn: string;
    ecosystemStatus: string;
  };
  feeds: {
    title: string;
    tabTech: string;
    tabScience: string;
    tabWikipedia: string;
    tabRss: string;
    refresh: string;
    liveLabel: string;
    cachedLabel: string;
    offlineNotice: string;
    unavailableNotice: string;
    loading: string;
    rssEmpty: string;
    rssAddNamePlaceholder: string;
    rssAddUrlPlaceholder: string;
    rssAddBtn: string;
    rssCorsHint: string;
    rssRemove: string;
  };
  utilities: {
    title: string;
    tabCalc: string;
    tabUnits: string;
    tabCurrency: string;
    tabClock: string;
    tabText: string;
    tabDate: string;
    calcPlaceholder: string;
    calcEvaluate: string;
    calcClear: string;
    calcCopy: string;
    calcInvalid: string;
    unitLength: string;
    unitWeight: string;
    unitTemp: string;
    unitData: string;
    unitSpeed: string;
    unitSwap: string;
    currencyBase: string;
    currencyTarget: string;
    currencySourceNote: string;
    currencyUnavailable: string;
    clockTimer: string;
    clockStopwatch: string;
    clockWorld: string;
    clockStart: string;
    clockPause: string;
    clockReset: string;
    clockMinutes: string;
    textPlaceholder: string;
    textWords: string;
    textChars: string;
    textLines: string;
    textUpper: string;
    textLower: string;
    textTitle: string;
    textSlug: string;
    textTrim: string;
    textDedupe: string;
    textCopy: string;
    textLookupDict: string;
    textTranslate: string;
    openTinyTools: string;
    dateStart: string;
    dateEnd: string;
    dateDiffResult: string;
    dateWeeksUnit: string;
    dateDaysUnit: string;
    dateAddLabel: string;
    dateResultLabel: string;
  };
  weather: {
    title: string;
    changeCity: string;
    searchCityPlaceholder: string;
    useMyLocation: string;
    feelsLike: string;
    wind: string;
    unavailable: string;
    offlineFallback: string;
    presetCities: string;
  };
  daily: {
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    guestStatus: string;
    quickCapturePlaceholder: string;
    addTaskBtn: string;
    addNoteBtn: string;
    dueTodayTitle: string;
    noTasksToday: string;
    focusTitle: string;
    focusOpenBtn: string;
    recentContinue: string;
    noRecentActivity: string;
    workspacesTitle: string;
    noWorkspaces: string;
    createDeskBtn: string;
    routinesTitle: string;
    calendarTitle: string;
    calendarTasksOnDay: string;
    calendarNoTasksOnDay: string;
    installAppBtn: string;
    installIosBtn: string;
    installIosTitle: string;
    installIosStep1: string;
    installIosStep2: string;
  };
  lenses: {
    portal: string;
    boards: string;
    desk: string;
    suite: string;
  };
  ultimate: {
    topNewsTab: string;
    omniboxPlaceholder: string;
    omniboxMobilePlaceholder: string;
    omniboxHint: string;
    omniboxBangActive: string;
    omniboxOpenIn: string;
    omniboxInstantAnswer: string;
    omniboxRecentSearches: string;
    dockTitle: string;
    dockStarterLabel: string;
    dockAdoptPreset: string;
    dockDismissStarter: string;
    dockAllSuite: string;
    presetGeneral: string;
    presetStudent: string;
    presetDeveloper: string;
    continueStripTitle: string;
    continueEmptyHint: string;
    todayGlanceTitle: string;
    openMyDesk: string;
    quickToolsLabel: string;
    utilitiesDrawerTitle: string;
    closeDrawer: string;
    prefsPopoverTitle: string;
    themeLabel: string;
    languageLabel: string;
    accountSettingsLink: string;
    portalLayoutLink: string;
    boardsTitle: string;
    boardsSubtitle: string;
    boardAll: string;
    boardPinned: string;
    boardDaily: string;
    boardStudy: string;
    boardBuild: string;
    boardMedia: string;
    boardNewBtn: string;
    boardNewPlaceholder: string;
    boardCreateBtn: string;
    boardDeleteBtn: string;
    boardSearchPlaceholder: string;
    boardLabel: string;
    boardNone: string;
    siteBangLabel: string;
    siteBangPlaceholder: string;
    siteSearchTemplateLabel: string;
    siteSearchTemplatePlaceholder: string;
    siteBangHint: string;
    rssProxyHint: string;
    pinToPortal: string;
    pinnedToPortal: string;
    suiteTitle: string;
    suiteSubtitle: string;
    atmosphereLabel: string;
    atmosphereNordic: string;
    atmospherePaper: string;
    atmosphereScenic: string;
    atmosphereDusk: string;
    omniboxRotate1: string;
    omniboxRotate2: string;
    omniboxRotate3: string;
    omniboxRotate4: string;
    dockDragHint: string;
    dockEditSite: string;
    dockUnpinSite: string;
    dockQuickPin: string;
    dockExternalLabel: string;
    dockSuiteLabel: string;
    savedTab: string;
    saveForLater: string;
    savedForLater: string;
    savedEmpty: string;
    savedClearAll: string;
    savedRemove: string;
    forecastShow: string;
    forecastHide: string;
    scratchpadTitle: string;
    scratchpadPlaceholder: string;
    scratchpadSaved: string;
    scratchpadPromoteDoc: string;
    scratchpadClear: string;
    scratchpadPromotedToast: string;
    miniFocusStart: string;
    miniFocusPause: string;
    miniFocusReset: string;
    miniFocusRunning: string;
  };
}

export const PORTAL_TRANSLATIONS: Record<Locale, PortalDictionary> = {
  en: {
    brandTagline: 'Internet Portal & Personal Gateway',
    navPortal: 'Portal',
    searchPlaceholder: 'Search the web, open a URL, calculate, or find THIEPN apps & notes...',
    searchButton: 'Search',
    searchProviderLabel: 'Search provider',
    searchDirectOpen: 'Open website directly',
    searchWebAction: 'Search the web',
    searchCopyResult: 'Copy result',
    searchCopied: 'Copied to clipboard',
    searchNoLocalMatches: 'No local matches — press Enter to search the web.',
    searchCategories: {
      all: 'All',
      web: 'Web',
      images: 'Images',
      videos: 'Videos',
      news: 'News',
      maps: 'Maps',
      shopping: 'Shopping',
      scholar: 'Scholar',
      dictionary: 'Dictionary',
      translate: 'Translate',
      apps: 'THIEPN Apps',
      personal: 'Personal',
    },
    ribbonAllApps: 'All 14 Apps',
    ribbonAddSite: 'Add Site',
    ribbonPinned: 'Pinned',
    customizeBtn: 'Customize',
    customizeTitle: 'Customize Portal',
    customizeSubtitle: 'Choose visible modules, reorder sections, and set default search and link behavior.',
    customizeModulesHeading: 'Portal modules & order',
    customizeSearchHeading: 'Default web search provider',
    customizeLinkBehavior: 'External link behavior',
    customizeOpenNewTab: 'Open in new tab',
    customizeOpenSameTab: 'Open in current tab',
    customizeTempUnit: 'Weather temperature unit',
    customizeReset: 'Restore defaults',
    customizeMoveUp: 'Move up',
    customizeMoveDown: 'Move down',
    modules: {
      websites: 'My Websites & Bookmarks',
      apps: 'THIEPN V3.1 Apps',
      feeds: 'Live Information & Feeds',
      utilities: 'Everyday Utilities',
      weather: 'Local Weather',
      tasks: 'Today, Capture & Focus',
      workspaces: 'Workspaces & Routines',
      calendar: 'Monthly Calendar',
    },
    mobileTabs: {
      launch: 'Launch',
      daily: 'Daily',
      feeds: 'Feeds',
      tools: 'Tools',
    },
    websites: {
      title: 'Websites & Bookmarks',
      subtitle: 'Your everyday internet destinations alongside THIEPN.',
      allCategories: 'All',
      pinnedOnly: 'Pinned',
      frequentLabel: 'Frequent',
      addSite: 'Add Website',
      editSite: 'Edit Website',
      starterPackBtn: 'Add Starter Web Pack',
      importBookmarks: 'Import',
      exportBookmarks: 'Export HTML',
      emptyTitle: 'Build your personal start page',
      emptyBody: 'Save any website you visit daily, import browser HTML bookmarks, or load an optional starter set.',
      pinAction: 'Pin to ribbon',
      unpinAction: 'Unpin from ribbon',
      favAction: 'Toggle favorite',
      moveLeft: 'Move earlier',
      moveRight: 'Move later',
      categoryLabel: 'Category',
      iconLabel: 'Short badge (1–3 chars)',
      iconPlaceholder: 'GH',
      openInNewTabLabel: 'Open in new tab',
      pinnedOnRibbon: 'Pin to top service ribbon',
      categories: {
        productivity: 'Productivity',
        education: 'Education',
        university: 'University',
        research: 'Research',
        ai: 'AI Tools',
        programming: 'Programming',
        language: 'Language',
        communication: 'Communication',
        entertainment: 'Entertainment',
        shopping: 'Shopping',
        news: 'News',
        personal: 'Personal',
      },
    },
    apps: {
      title: 'THIEPN Applications',
      subtitle: '14 approved V3.1 apps — click any app to launch directly.',
      allCount: 'All 14',
      favoritesOnly: 'Favorites',
      directoryLink: 'Full Directory',
      inspectBtn: 'Details',
      launchBtn: 'Launch',
      ecosystemStatus: 'Catalogue V3.1 · 14 public web apps on *.thiepn.dev',
    },
    feeds: {
      title: 'Information & Discovery',
      tabTech: 'Technology',
      tabScience: 'Science',
      tabWikipedia: 'Wikipedia',
      tabRss: 'RSS Feeds',
      refresh: 'Refresh',
      liveLabel: 'Live',
      cachedLabel: 'Cached',
      offlineNotice: 'Offline — showing previously cached items where available.',
      unavailableNotice: 'Live source currently unreachable. Cached content is shown if available.',
      loading: 'Loading live headlines...',
      rssEmpty: 'Add any CORS-enabled RSS or Atom feed URL to read headlines directly here.',
      rssAddNamePlaceholder: 'Feed name',
      rssAddUrlPlaceholder: 'https://example.org/feed.xml',
      rssAddBtn: 'Add Feed',
      rssCorsHint: 'Note: Browser-direct RSS reading works with CORS-enabled feeds; blocked feeds open directly via link.',
      rssRemove: 'Remove feed',
    },
    utilities: {
      title: 'Everyday Utilities',
      tabCalc: 'Calculator',
      tabUnits: 'Units',
      tabCurrency: 'Currency',
      tabClock: 'Clock & Timer',
      tabText: 'Text & Lookup',
      tabDate: 'Dates',
      calcPlaceholder: 'e.g. (1280 * 0.19) + 45',
      calcEvaluate: 'Equals',
      calcClear: 'Clear',
      calcCopy: 'Copy',
      calcInvalid: 'Enter a valid math expression (+ - * / ^ %)',
      unitLength: 'Length',
      unitWeight: 'Weight',
      unitTemp: 'Temp',
      unitData: 'Data',
      unitSpeed: 'Speed',
      unitSwap: 'Swap',
      currencyBase: 'From',
      currencyTarget: 'To',
      currencySourceNote: 'ECB reference rates via Frankfurter',
      currencyUnavailable: 'Live exchange rates require connectivity.',
      clockTimer: 'Timer',
      clockStopwatch: 'Stopwatch',
      clockWorld: 'World Clocks',
      clockStart: 'Start',
      clockPause: 'Pause',
      clockReset: 'Reset',
      clockMinutes: 'Min',
      textPlaceholder: 'Paste text for instant stats, cleaning, dictionary, or translation...',
      textWords: 'words',
      textChars: 'chars',
      textLines: 'lines',
      textUpper: 'UPPER',
      textLower: 'lower',
      textTitle: 'Title',
      textSlug: 'slug',
      textTrim: 'Trim',
      textDedupe: 'Dedupe',
      textCopy: 'Copy',
      textLookupDict: 'Dictionary',
      textTranslate: 'Translate',
      openTinyTools: 'More in Tiny Tools',
      dateStart: 'Start date',
      dateEnd: 'End date',
      dateDiffResult: 'Difference',
      dateWeeksUnit: 'wks',
      dateDaysUnit: 'days',
      dateAddLabel: 'Add / subtract days',
      dateResultLabel: 'Target date',
    },
    weather: {
      title: 'Weather',
      changeCity: 'Change city',
      searchCityPlaceholder: 'Search city (e.g. Munich, Seoul)...',
      useMyLocation: 'Use my location',
      feelsLike: 'Feels like',
      wind: 'Wind',
      unavailable: 'Weather data is currently unavailable.',
      offlineFallback: 'Offline — showing cached weather.',
      presetCities: 'Quick cities',
    },
    daily: {
      greetingMorning: 'Good morning',
      greetingAfternoon: 'Good afternoon',
      greetingEvening: 'Good evening',
      guestStatus: 'Guest · Local-first',
      quickCapturePlaceholder: 'Quick task or note...',
      addTaskBtn: 'Task',
      addNoteBtn: 'Note',
      dueTodayTitle: "Today's Tasks",
      noTasksToday: 'No open tasks yet. Add one above or plan your week.',
      focusTitle: 'Focus Timer',
      focusOpenBtn: 'Full Focus',
      recentContinue: 'Continue Recent',
      noRecentActivity: 'Recent launches and edited docs appear here as you use THIEPN.',
      workspacesTitle: 'Workspaces & Routines',
      noWorkspaces: 'Optional workspaces group apps, sites, and tasks by project.',
      createDeskBtn: 'Manage Desks',
      routinesTitle: 'Quick Routines',
      calendarTitle: 'Calendar',
      calendarTasksOnDay: 'Tasks on selected day',
      calendarNoTasksOnDay: 'No scheduled tasks for this date.',
      installAppBtn: 'Install App',
      installIosBtn: 'Install on iOS',
      installIosTitle: 'Install THIEPN on iPhone / iPad',
      installIosStep1: '1. Tap the Share button in Safari.',
      installIosStep2: '2. Scroll down and tap Add to Home Screen.',
    },
    lenses: {
      portal: 'Portal',
      boards: 'Boards',
      desk: 'My Desk',
      suite: 'Suite',
    },
    ultimate: {
      topNewsTab: 'Top',
      omniboxPlaceholder: 'Search web, @yt / @gh / @w bangs, 250 eur to krw, time seoul, or apps...',
      omniboxMobilePlaceholder: 'Search web, @bangs, calc, apps...',
      omniboxHint: 'Try @yt, @gh, @w, 250 eur to krw, or press /',
      omniboxBangActive: 'Site search',
      omniboxOpenIn: 'Search on',
      omniboxInstantAnswer: 'Instant answer',
      omniboxRecentSearches: 'Recent searches',
      dockTitle: 'Pinned Dock',
      dockStarterLabel: 'Starter preset',
      dockAdoptPreset: 'Save to my sites',
      dockDismissStarter: 'Start blank',
      dockAllSuite: 'All 14 Suite',
      presetGeneral: 'General',
      presetStudent: 'Student',
      presetDeveloper: 'Developer',
      continueStripTitle: 'Continue',
      continueEmptyHint: 'Your recent sites, apps, and edited documents appear here automatically.',
      todayGlanceTitle: 'Today',
      openMyDesk: 'Open My Desk',
      quickToolsLabel: 'Quick tools',
      utilitiesDrawerTitle: 'Everyday Utilities',
      closeDrawer: 'Close',
      prefsPopoverTitle: 'Preferences & Account',
      themeLabel: 'Appearance',
      languageLabel: 'Language',
      accountSettingsLink: 'Settings & Backups',
      portalLayoutLink: 'Customize Portal',
      boardsTitle: 'Boards & Sites',
      boardsSubtitle: 'Organize your websites, bookmarks, study links, and @search shortcuts into focused collections.',
      boardAll: 'All Sites',
      boardPinned: 'Pinned on Portal',
      boardDaily: 'Daily',
      boardStudy: 'Study & Research',
      boardBuild: 'Build & Code',
      boardMedia: 'Reading & Media',
      boardNewBtn: 'New Board',
      boardNewPlaceholder: 'Board name (e.g. Finance)',
      boardCreateBtn: 'Create',
      boardDeleteBtn: 'Delete board',
      boardSearchPlaceholder: 'Filter sites, tags, or @bangs...',
      boardLabel: 'Collection board',
      boardNone: 'Auto by category',
      siteBangLabel: 'Omnibox @shortcut (optional)',
      siteBangPlaceholder: 'e.g. yt or docs',
      siteSearchTemplateLabel: 'Site search URL template (optional)',
      siteSearchTemplatePlaceholder: 'https://example.com/search?q={query}',
      siteBangHint: 'Type @shortcut + query in the Omnibox to search directly on this site.',
      rssProxyHint: 'Custom feeds require HTTPS and browser access (CORS). Cached stories remain available offline.',
      pinToPortal: 'Pin to Portal',
      pinnedToPortal: 'Pinned',
      suiteTitle: 'THIEPN Suite',
      suiteSubtitle: 'All 14 canonical V3.1 web applications — launch immediately or pin favorites to your Portal Dock.',
      atmosphereLabel: 'Atmosphere',
      atmosphereNordic: 'Nordic',
      atmospherePaper: 'Paper',
      atmosphereScenic: 'Scenic',
      atmosphereDusk: 'Dusk',
      omniboxRotate1: 'Search web or try @yt lo-fi, @gh react, @w quantum...',
      omniboxRotate2: 'Convert instantly: 250 eur to krw or 100 km to mi...',
      omniboxRotate3: 'Check world time or translate: time seoul · tr hello to de...',
      omniboxRotate4: 'Jump to any THIEPN app, saved site, task, or note...',
      dockDragHint: 'Drag tiles to reorder',
      dockEditSite: 'Edit site',
      dockUnpinSite: 'Unpin from dock',
      dockQuickPin: 'Pin to my dock',
      dockExternalLabel: 'Web',
      dockSuiteLabel: 'Suite',
      savedTab: 'Saved',
      saveForLater: 'Save for later',
      savedForLater: 'Saved to reading list',
      savedEmpty: 'No saved articles yet. Bookmark any headline to read later.',
      savedClearAll: 'Clear all',
      savedRemove: 'Remove from saved',
      forecastShow: '4-day forecast',
      forecastHide: 'Hide forecast',
      scratchpadTitle: 'Scratchpad',
      scratchpadPlaceholder: 'Jot a quick note, link, or draft — auto-saved locally...',
      scratchpadSaved: 'Auto-saved',
      scratchpadPromoteDoc: 'Save as Doc',
      scratchpadClear: 'Clear',
      scratchpadPromotedToast: 'Saved scratchpad to My Desk Documents',
      miniFocusStart: 'Start',
      miniFocusPause: 'Pause',
      miniFocusReset: 'Reset',
      miniFocusRunning: 'Focusing',
    },
  },
  de: {
    brandTagline: 'Internet-Portal & Persönliche Startseite',
    navPortal: 'Portal',
    searchPlaceholder: 'Im Web suchen, URL öffnen, rechnen oder THIEPN-Apps & Notizen finden...',
    searchButton: 'Suchen',
    searchProviderLabel: 'Suchmaschine',
    searchDirectOpen: 'Website direkt öffnen',
    searchWebAction: 'Im Web suchen',
    searchCopyResult: 'Ergebnis kopieren',
    searchCopied: 'In Zwischenablage kopiert',
    searchNoLocalMatches: 'Keine lokalen Treffer — Enter drücken für Websuche.',
    searchCategories: {
      all: 'Alle',
      web: 'Web',
      images: 'Bilder',
      videos: 'Videos',
      news: 'Nachrichten',
      maps: 'Karten',
      shopping: 'Shopping',
      scholar: 'Forschung',
      dictionary: 'Wörterbuch',
      translate: 'Übersetzen',
      apps: 'THIEPN-Apps',
      personal: 'Persönlich',
    },
    ribbonAllApps: 'Alle 14 Apps',
    ribbonAddSite: 'Website +',
    ribbonPinned: 'Angepinnt',
    customizeBtn: 'Anpassen',
    customizeTitle: 'Portal anpassen',
    customizeSubtitle: 'Module ein-/ausblenden, Reihenfolge ändern sowie Suchmaschine und Link-Verhalten wählen.',
    customizeModulesHeading: 'Portal-Module & Reihenfolge',
    customizeSearchHeading: 'Standard-Suchmaschine',
    customizeLinkBehavior: 'Verhalten externer Links',
    customizeOpenNewTab: 'In neuem Tab öffnen',
    customizeOpenSameTab: 'Im aktuellen Tab öffnen',
    customizeTempUnit: 'Temperatureinheit',
    customizeReset: 'Standard wiederherstellen',
    customizeMoveUp: 'Nach oben',
    customizeMoveDown: 'Nach unten',
    modules: {
      websites: 'Meine Websites & Lesezeichen',
      apps: 'THIEPN V3.1-Apps',
      feeds: 'Live-Informationen & Feeds',
      utilities: 'Alltagswerkzeuge',
      weather: 'Lokales Wetter',
      tasks: 'Heute, Erfassung & Fokus',
      workspaces: 'Workspaces & Routinen',
      calendar: 'Monatskalender',
    },
    mobileTabs: {
      launch: 'Start',
      daily: 'Heute',
      feeds: 'Feeds',
      tools: 'Tools',
    },
    websites: {
      title: 'Websites & Lesezeichen',
      subtitle: 'Deine täglichen Internet-Ziele direkt neben THIEPN.',
      allCategories: 'Alle',
      pinnedOnly: 'Angepinnt',
      frequentLabel: 'Häufig',
      addSite: 'Website hinzufügen',
      editSite: 'Website bearbeiten',
      starterPackBtn: 'Starter-Webpaket laden',
      importBookmarks: 'Importieren',
      exportBookmarks: 'HTML exportieren',
      emptyTitle: 'Gestalte deine persönliche Startseite',
      emptyBody: 'Speichere häufig genutzte Websites, importiere Browser-Lesezeichen (HTML) oder lade das optionale Starter-Paket.',
      pinAction: 'Oben anpinnen',
      unpinAction: 'Nicht mehr anpinnen',
      favAction: 'Favorit umschalten',
      moveLeft: 'Nach vorne',
      moveRight: 'Nach hinten',
      categoryLabel: 'Kategorie',
      iconLabel: 'Kurzzeichen (1–3 Zeichen)',
      iconPlaceholder: 'GH',
      openInNewTabLabel: 'In neuem Tab öffnen',
      pinnedOnRibbon: 'In der oberen Schnellleiste anpinnen',
      categories: {
        productivity: 'Produktivität',
        education: 'Bildung',
        university: 'Universität',
        research: 'Forschung',
        ai: 'KI-Tools',
        programming: 'Programmieren',
        language: 'Sprachen',
        communication: 'Kommunikation',
        entertainment: 'Unterhaltung',
        shopping: 'Shopping',
        news: 'Nachrichten',
        personal: 'Persönlich',
      },
    },
    apps: {
      title: 'THIEPN-Anwendungen',
      subtitle: '14 freigegebene V3.1-Apps — ein Klick zum direkten Start.',
      allCount: 'Alle 14',
      favoritesOnly: 'Favoriten',
      directoryLink: 'Gesamtverzeichnis',
      inspectBtn: 'Details',
      launchBtn: 'Starten',
      ecosystemStatus: 'Katalog V3.1 · 14 öffentliche Web-Apps auf *.thiepn.dev',
    },
    feeds: {
      title: 'Information & Entdeckung',
      tabTech: 'Technologie',
      tabScience: 'Wissenschaft',
      tabWikipedia: 'Wikipedia',
      tabRss: 'RSS-Feeds',
      refresh: 'Aktualisieren',
      liveLabel: 'Live',
      cachedLabel: 'Zwischengespeichert',
      offlineNotice: 'Offline — zuletzt zwischengespeicherte Einträge werden angezeigt.',
      unavailableNotice: 'Live-Quelle derzeit nicht erreichbar. Falls vorhanden, wird der Cache angezeigt.',
      loading: 'Lade aktuelle Meldungen...',
      rssEmpty: 'Füge eine CORS-fähige RSS- oder Atom-Feed-URL hinzu, um Beiträge direkt hier zu lesen.',
      rssAddNamePlaceholder: 'Feed-Name',
      rssAddUrlPlaceholder: 'https://example.org/feed.xml',
      rssAddBtn: 'Feed hinzufügen',
      rssCorsHint: 'Hinweis: Direkter Browser-Abruf funktioniert bei CORS-fähigen Feeds; gesperrte Feeds lassen sich per Link öffnen.',
      rssRemove: 'Feed entfernen',
    },
    utilities: {
      title: 'Alltagswerkzeuge',
      tabCalc: 'Rechner',
      tabUnits: 'Einheiten',
      tabCurrency: 'Währung',
      tabClock: 'Uhr & Timer',
      tabText: 'Text & Sprache',
      tabDate: 'Datum',
      calcPlaceholder: 'z. B. (1280 * 0.19) + 45',
      calcEvaluate: 'Ergebnis',
      calcClear: 'Leeren',
      calcCopy: 'Kopieren',
      calcInvalid: 'Gültigen Ausdruck eingeben (+ - * / ^ %)',
      unitLength: 'Länge',
      unitWeight: 'Gewicht',
      unitTemp: 'Temp.',
      unitData: 'Daten',
      unitSpeed: 'Tempo',
      unitSwap: 'Tauschen',
      currencyBase: 'Von',
      currencyTarget: 'Nach',
      currencySourceNote: 'EZB-Referenzkurse über Frankfurter',
      currencyUnavailable: 'Aktuelle Wechselkurse benötigen eine Internetverbindung.',
      clockTimer: 'Timer',
      clockStopwatch: 'Stoppuhr',
      clockWorld: 'Weltuhren',
      clockStart: 'Start',
      clockPause: 'Pause',
      clockReset: 'Reset',
      clockMinutes: 'Min',
      textPlaceholder: 'Text einfügen für Statistik, Bereinigung, Wörterbuch oder Übersetzung...',
      textWords: 'Wörter',
      textChars: 'Zeichen',
      textLines: 'Zeilen',
      textUpper: 'GROSS',
      textLower: 'klein',
      textTitle: 'Titel',
      textSlug: 'Slug',
      textTrim: 'Bereinigen',
      textDedupe: 'Duplikate',
      textCopy: 'Kopieren',
      textLookupDict: 'Wörterbuch',
      textTranslate: 'Übersetzen',
      openTinyTools: 'Mehr in Tiny Tools',
      dateStart: 'Startdatum',
      dateEnd: 'Enddatum',
      dateDiffResult: 'Abstand',
      dateWeeksUnit: 'Wo.',
      dateDaysUnit: 'Tage',
      dateAddLabel: 'Tage addieren / abziehen',
      dateResultLabel: 'Zieldatum',
    },
    weather: {
      title: 'Wetter',
      changeCity: 'Ort ändern',
      searchCityPlaceholder: 'Stadt suchen (z. B. München, Seoul)...',
      useMyLocation: 'Meinen Standort nutzen',
      feelsLike: 'Gefühlt',
      wind: 'Wind',
      unavailable: 'Wetterdaten derzeit nicht verfügbar.',
      offlineFallback: 'Offline — gespeicherte Wetterdaten.',
      presetCities: 'Schnellauswahl',
    },
    daily: {
      greetingMorning: 'Guten Morgen',
      greetingAfternoon: 'Guten Tag',
      greetingEvening: 'Guten Abend',
      guestStatus: 'Gast · Lokal gespeichert',
      quickCapturePlaceholder: 'Schnelle Aufgabe oder Notiz...',
      addTaskBtn: 'Aufgabe',
      addNoteBtn: 'Notiz',
      dueTodayTitle: 'Heutige Aufgaben',
      noTasksToday: 'Noch keine offenen Aufgaben. Oben erfassen oder Woche planen.',
      focusTitle: 'Fokus-Timer',
      focusOpenBtn: 'Fokus öffnen',
      recentContinue: 'Zuletzt genutzt',
      noRecentActivity: 'Kürzlich geöffnete Apps, Websites und Dokumente erscheinen hier.',
      workspacesTitle: 'Workspaces & Routinen',
      noWorkspaces: 'Optionale Workspaces bündeln Apps, Websites und Aufgaben pro Thema.',
      createDeskBtn: 'Desks verwalten',
      routinesTitle: 'Schnell-Routinen',
      calendarTitle: 'Kalender',
      calendarTasksOnDay: 'Aufgaben am gewählten Tag',
      calendarNoTasksOnDay: 'Keine geplanten Aufgaben für dieses Datum.',
      installAppBtn: 'App installieren',
      installIosBtn: 'Auf iOS installieren',
      installIosTitle: 'THIEPN auf iPhone / iPad installieren',
      installIosStep1: '1. Tippe in Safari auf das Teilen-Symbol.',
      installIosStep2: '2. Wähle „Zum Home-Bildschirm“.',
    },
    lenses: {
      portal: 'Portal',
      boards: 'Boards',
      desk: 'Mein Desk',
      suite: 'Suite',
    },
    ultimate: {
      topNewsTab: 'Top',
      omniboxPlaceholder: 'Websuche, @yt / @gh / @w Kürzel, 250 eur in krw, Zeit Seoul oder Apps...',
      omniboxMobilePlaceholder: 'Websuche, @Kürzel, Rechner, Apps...',
      omniboxHint: 'Probiere @yt, @gh, @w, 250 eur to krw oder drücke /',
      omniboxBangActive: 'Direktsuche',
      omniboxOpenIn: 'Suchen auf',
      omniboxInstantAnswer: 'Sofort-Antwort',
      omniboxRecentSearches: 'Letzte Suchen',
      dockTitle: 'Schnellzugriff',
      dockStarterLabel: 'Starter-Vorlage',
      dockAdoptPreset: 'Als meine Sites speichern',
      dockDismissStarter: 'Leer starten',
      dockAllSuite: 'Alle 14 Apps',
      presetGeneral: 'Allgemein',
      presetStudent: 'Studium',
      presetDeveloper: 'Entwicklung',
      continueStripTitle: 'Weiterarbeiten',
      continueEmptyHint: 'Zuletzt besuchte Websites, Apps und bearbeitete Dokumente erscheinen hier automatisch.',
      todayGlanceTitle: 'Heute',
      openMyDesk: 'Mein Desk öffnen',
      quickToolsLabel: 'Schnell-Tools',
      utilitiesDrawerTitle: 'Alltagswerkzeuge',
      closeDrawer: 'Schließen',
      prefsPopoverTitle: 'Einstellungen & Konto',
      themeLabel: 'Darstellung',
      languageLabel: 'Sprache',
      accountSettingsLink: 'Einstellungen & Backup',
      portalLayoutLink: 'Portal anpassen',
      boardsTitle: 'Boards & Websites',
      boardsSubtitle: 'Ordne deine Websites, Lesezeichen, Studienlinks und @Suchkürzel in klaren Sammlungen.',
      boardAll: 'Alle Websites',
      boardPinned: 'Im Portal angepinnt',
      boardDaily: 'Alltag',
      boardStudy: 'Studium & Forschung',
      boardBuild: 'Entwicklung',
      boardMedia: 'Lesen & Medien',
      boardNewBtn: 'Neues Board',
      boardNewPlaceholder: 'Board-Name (z. B. Finanzen)',
      boardCreateBtn: 'Erstellen',
      boardDeleteBtn: 'Board löschen',
      boardSearchPlaceholder: 'Websites, Kategorien oder @Kürzel filtern...',
      boardLabel: 'Sammlungs-Board',
      boardNone: 'Automatisch nach Kategorie',
      siteBangLabel: 'Omnibox @Kürzel (optional)',
      siteBangPlaceholder: 'z. B. yt oder docs',
      siteSearchTemplateLabel: 'Such-URL-Vorlage (optional)',
      siteSearchTemplatePlaceholder: 'https://example.com/search?q={query}',
      siteBangHint: 'Tippe @Kürzel + Suchbegriff in der Omnibox für direkte Seitensuche.',
      rssProxyHint: 'Eigene Feeds benötigen HTTPS und Browserzugriff (CORS). Gespeicherte Meldungen bleiben offline verfügbar.',
      pinToPortal: 'Im Portal anpinnen',
      pinnedToPortal: 'Angepinnt',
      suiteTitle: 'THIEPN Suite',
      suiteSubtitle: 'Alle 14 V3.1-Webanwendungen — sofort starten oder Favoriten im Portal-Dock anpinnen.',
      atmosphereLabel: 'Atmosphäre',
      atmosphereNordic: 'Nordic',
      atmospherePaper: 'Papier',
      atmosphereScenic: 'Küste',
      atmosphereDusk: 'Dämmerung',
      omniboxRotate1: 'Web durchsuchen oder @yt, @gh, @w direkt nutzen...',
      omniboxRotate2: 'Sofort umrechnen: 250 eur to krw oder 100 km to mi...',
      omniboxRotate3: 'Weltzeit & Übersetzung: time seoul · tr hallo to en...',
      omniboxRotate4: 'Direkt zu THIEPN-Apps, Websites, Aufgaben oder Notizen...',
      dockDragHint: 'Kacheln per Drag & Drop sortieren',
      dockEditSite: 'Website bearbeiten',
      dockUnpinSite: 'Vom Dock lösen',
      dockQuickPin: 'Im Dock speichern',
      dockExternalLabel: 'Web',
      dockSuiteLabel: 'Suite',
      savedTab: 'Gespeichert',
      saveForLater: 'Für später merken',
      savedForLater: 'In Leseliste gespeichert',
      savedEmpty: 'Noch keine gespeicherten Artikel. Merke dir Meldungen per Lesezeichen.',
      savedClearAll: 'Alle entfernen',
      savedRemove: 'Aus Leseliste entfernen',
      forecastShow: '4-Tage-Vorschau',
      forecastHide: 'Vorschau ausblenden',
      scratchpadTitle: 'Notizblock',
      scratchpadPlaceholder: 'Schnelle Notiz, Link oder Entwurf — wird lokal automatisch gespeichert...',
      scratchpadSaved: 'Gespeichert',
      scratchpadPromoteDoc: 'Als Dokument',
      scratchpadClear: 'Leeren',
      scratchpadPromotedToast: 'Notizblock in Mein Desk als Dokument gespeichert',
      miniFocusStart: 'Start',
      miniFocusPause: 'Pause',
      miniFocusReset: 'Reset',
      miniFocusRunning: 'Fokus aktiv',
    },
  },
  ko: {
    brandTagline: '인터넷 포털 & 개인 시작 페이지',
    navPortal: '포털',
    searchPlaceholder: '웹 검색, URL 이동, 수식 계산, THIEPN 앱 및 내 메모 통합 검색...',
    searchButton: '검색',
    searchProviderLabel: '검색 엔진',
    searchDirectOpen: '웹사이트 바로 열기',
    searchWebAction: '웹에서 검색',
    searchCopyResult: '결과 복사',
    searchCopied: '클립보드에 복사됨',
    searchNoLocalMatches: '로컬 일치 항목 없음 — Enter 키로 바로 웹 검색하세요.',
    searchCategories: {
      all: '통합',
      web: '웹',
      images: '이미지',
      videos: '동영상',
      news: '뉴스',
      maps: '지도',
      shopping: '쇼핑',
      scholar: '학술',
      dictionary: '사전',
      translate: '번역',
      apps: 'THIEPN 앱',
      personal: '내 항목',
    },
    ribbonAllApps: '14개 앱 전체',
    ribbonAddSite: '사이트 추가',
    ribbonPinned: '고정됨',
    customizeBtn: '포털 설정',
    customizeTitle: '포털 맞춤 설정',
    customizeSubtitle: '표시할 모듈과 순서, 기본 검색 엔진 및 링크 열기 방식을 설정합니다.',
    customizeModulesHeading: '포털 모듈 및 순서',
    customizeSearchHeading: '기본 웹 검색 엔진',
    customizeLinkBehavior: '외부 링크 열기 방식',
    customizeOpenNewTab: '새 탭에서 열기',
    customizeOpenSameTab: '현재 탭에서 열기',
    customizeTempUnit: '날씨 온도 단위',
    customizeReset: '기본값 복원',
    customizeMoveUp: '위로 이동',
    customizeMoveDown: '아래로 이동',
    modules: {
      websites: '내 웹사이트 & 북마크',
      apps: 'THIEPN V3.1 앱',
      feeds: '실시간 정보 & 피드',
      utilities: '일상 유틸리티',
      weather: '지역 날씨',
      tasks: '오늘 할 일, 캡처 & 집중',
      workspaces: '워크스페이스 & 루틴',
      calendar: '월간 캘린더',
    },
    mobileTabs: {
      launch: '바로가기',
      daily: '오늘',
      feeds: '피드',
      tools: '도구',
    },
    websites: {
      title: '웹사이트 & 북마크',
      subtitle: 'THIEPN 앱과 함께 매일 방문하는 웹사이트를 한곳에서 실행하세요.',
      allCategories: '전체',
      pinnedOnly: '고정됨',
      frequentLabel: '자주 방문',
      addSite: '웹사이트 추가',
      editSite: '웹사이트 수정',
      starterPackBtn: '기본 웹 추천팩 추가',
      importBookmarks: '가져오기',
      exportBookmarks: 'HTML 내보내기',
      emptyTitle: '나만의 브라우저 시작 페이지 구성',
      emptyBody: '자주 쓰는 웹사이트를 추가하거나 브라우저 HTML 북마크를 가져오고, 원한다면 추천 시작 팩을 불러올 수 있습니다.',
      pinAction: '상단 리본에 고정',
      unpinAction: '상단 고정 해제',
      favAction: '즐겨찾기 전환',
      moveLeft: '앞으로 이동',
      moveRight: '뒤로 이동',
      categoryLabel: '카테고리',
      iconLabel: '짧은 배지 (1–3자)',
      iconPlaceholder: 'GH',
      openInNewTabLabel: '새 탭에서 열기',
      pinnedOnRibbon: '상단 바로가기 리본에 고정',
      categories: {
        productivity: '생산성',
        education: '교육',
        university: '대학',
        research: '연구',
        ai: 'AI 도구',
        programming: '프로그래밍',
        language: '언어 학습',
        communication: '커뮤니케이션',
        entertainment: '엔터테인먼트',
        shopping: '쇼핑',
        news: '뉴스',
        personal: '개인',
      },
    },
    apps: {
      title: 'THIEPN 애플리케이션',
      subtitle: '승인된 14개 V3.1 앱 — 클릭 즉시 실행됩니다.',
      allCount: '전체 14',
      favoritesOnly: '즐겨찾기',
      directoryLink: '전체 디렉터리',
      inspectBtn: '상세',
      launchBtn: '실행',
      ecosystemStatus: '카탈로그 V3.1 · *.thiepn.dev 공개 웹 앱 14종',
    },
    feeds: {
      title: '정보 & 탐색',
      tabTech: '기술',
      tabScience: '과학',
      tabWikipedia: '위키백과',
      tabRss: 'RSS 피드',
      refresh: '새로고침',
      liveLabel: '실시간',
      cachedLabel: '캐시됨',
      offlineNotice: '오프라인 상태입니다 — 저장된 캐시 항목이 있으면 표시합니다.',
      unavailableNotice: '실시간 소스에 연결할 수 없습니다. 캐시된 항목이 있으면 표시됩니다.',
      loading: '실시간 소식을 불러오는 중...',
      rssEmpty: 'CORS가 허용된 RSS 또는 Atom 피드 URL을 추가해 여기서 바로 읽어보세요.',
      rssAddNamePlaceholder: '피드 이름',
      rssAddUrlPlaceholder: 'https://example.org/feed.xml',
      rssAddBtn: '피드 추가',
      rssCorsHint: '참고: 브라우저 직접 RSS 읽기는 CORS 허용 피드에서 작동하며, 제한된 피드는 링크로 바로 열 수 있습니다.',
      rssRemove: '피드 삭제',
    },
    utilities: {
      title: '일상 유틸리티',
      tabCalc: '계산기',
      tabUnits: '단위 변환',
      tabCurrency: '환율',
      tabClock: '시계 & 타이머',
      tabText: '텍스트 & 사전',
      tabDate: '날짜 계산',
      calcPlaceholder: '예: (1280 * 0.19) + 45',
      calcEvaluate: '계산',
      calcClear: '지우기',
      calcCopy: '복사',
      calcInvalid: '올바른 수식을 입력하세요 (+ - * / ^ %)',
      unitLength: '길이',
      unitWeight: '무게',
      unitTemp: '온도',
      unitData: '데이터',
      unitSpeed: '속도',
      unitSwap: '바꾸기',
      currencyBase: '기준',
      currencyTarget: '변환',
      currencySourceNote: 'Frankfurter(ECB) 실시간 기준 환율',
      currencyUnavailable: '실시간 환율 조회에는 인터넷 연결이 필요합니다.',
      clockTimer: '타이머',
      clockStopwatch: '스톱워치',
      clockWorld: '세계 시계',
      clockStart: '시작',
      clockPause: '일시정지',
      clockReset: '초기화',
      clockMinutes: '분',
      textPlaceholder: '텍스트를 붙여넣어 글자 수 확인, 정리, 사전 검색, 번역을 바로 실행하세요...',
      textWords: '단어',
      textChars: '글자',
      textLines: '줄',
      textUpper: '대문자',
      textLower: '소문자',
      textTitle: '첫글자',
      textSlug: '슬러그',
      textTrim: '공백정리',
      textDedupe: '중복제거',
      textCopy: '복사',
      textLookupDict: '사전 검색',
      textTranslate: '번역하기',
      openTinyTools: 'Tiny Tools 더 보기',
      dateStart: '시작일',
      dateEnd: '종료일',
      dateDiffResult: '일수 차이',
      dateWeeksUnit: '주',
      dateDaysUnit: '일',
      dateAddLabel: '일수 더하기 / 빼기',
      dateResultLabel: '결과 날짜',
    },
    weather: {
      title: '날씨',
      changeCity: '도시 변경',
      searchCityPlaceholder: '도시 검색 (예: 서울, 베를린)...',
      useMyLocation: '현재 위치 사용',
      feelsLike: '체감',
      wind: '바람',
      unavailable: '현재 날씨 정보를 불러올 수 없습니다.',
      offlineFallback: '오프라인 — 캐시된 날씨 표시 중.',
      presetCities: '빠른 도시 선택',
    },
    daily: {
      greetingMorning: '좋은 아침입니다',
      greetingAfternoon: '좋은 오후입니다',
      greetingEvening: '편안한 저녁입니다',
      guestStatus: '게스트 · 로컬 저장',
      quickCapturePlaceholder: '빠른 할 일 또는 메모...',
      addTaskBtn: '할 일',
      addNoteBtn: '메모',
      dueTodayTitle: '오늘의 할 일',
      noTasksToday: '열린 할 일이 없습니다. 위에서 바로 추가하거나 주간 계획을 세워보세요.',
      focusTitle: '집중 타이머',
      focusOpenBtn: '집중 모드',
      recentContinue: '최근 작업 이어하기',
      noRecentActivity: '최근 실행한 앱, 웹사이트, 편집 문서가 여기에 표시됩니다.',
      workspacesTitle: '워크스페이스 & 루틴',
      noWorkspaces: '필요할 때만 워크스페이스로 프로젝트별 앱과 사이트를 묶어보세요.',
      createDeskBtn: '데스크 관리',
      routinesTitle: '빠른 루틴',
      calendarTitle: '캘린더',
      calendarTasksOnDay: '선택한 날짜의 할 일',
      calendarNoTasksOnDay: '해당 날짜에 예정된 할 일이 없습니다.',
      installAppBtn: '앱 설치',
      installIosBtn: 'iOS에 설치',
      installIosTitle: 'iPhone / iPad에 THIEPN 설치',
      installIosStep1: '1. Safari 하단의 공유 버튼을 탭하세요.',
      installIosStep2: '2. 아래로 내려 ‘홈 화면에 추가’를 선택하세요.',
    },
    lenses: {
      portal: '포털',
      boards: '보드',
      desk: '내 데스크',
      suite: '앱 스위트',
    },
    ultimate: {
      topNewsTab: '주요',
      omniboxPlaceholder: '웹 검색, @yt / @n / @gh 단축키, 250 eur to krw, 서울 시간, 앱 검색...',
      omniboxMobilePlaceholder: '웹 검색, @단축키, 계산, 앱...',
      omniboxHint: '@yt, @n, @gh, 250 eur to krw 입력 또는 / 키',
      omniboxBangActive: '사이트 직접 검색',
      omniboxOpenIn: '바로 검색:',
      omniboxInstantAnswer: '즉시 결과',
      omniboxRecentSearches: '최근 검색어',
      dockTitle: '고정 독',
      dockStarterLabel: '시작 프리셋',
      dockAdoptPreset: '내 사이트로 저장',
      dockDismissStarter: '비워두고 시작',
      dockAllSuite: '14개 앱 전체',
      presetGeneral: '일반',
      presetStudent: '학생·연구',
      presetDeveloper: '개발자',
      continueStripTitle: '이어하기',
      continueEmptyHint: '최근 방문한 사이트, 실행한 앱, 편집 문서가 여기에 자동으로 표시됩니다.',
      todayGlanceTitle: '오늘 요약',
      openMyDesk: '내 데스크 열기',
      quickToolsLabel: '빠른 도구',
      utilitiesDrawerTitle: '일상 유틸리티',
      closeDrawer: '닫기',
      prefsPopoverTitle: '환경설정 & 계정',
      themeLabel: '화면 테마',
      languageLabel: '언어',
      accountSettingsLink: '설정 및 백업',
      portalLayoutLink: '포털 구성',
      boardsTitle: '보드 & 사이트',
      boardsSubtitle: '자주 가는 웹사이트, 북마크, 학습 자료, @검색 단축키를 나만의 보드로 정리하세요.',
      boardAll: '전체 사이트',
      boardPinned: '포털 고정됨',
      boardDaily: '일상',
      boardStudy: '학습 & 연구',
      boardBuild: '개발 & 제작',
      boardMedia: '읽기 & 미디어',
      boardNewBtn: '새 보드',
      boardNewPlaceholder: '보드 이름 (예: 금융, 여행)',
      boardCreateBtn: '만들기',
      boardDeleteBtn: '보드 삭제',
      boardSearchPlaceholder: '사이트, 태그, @단축키 필터링...',
      boardLabel: '보드 분류',
      boardNone: '카테고리 자동 분류',
      siteBangLabel: '옴니박스 @단축키 (선택)',
      siteBangPlaceholder: '예: yt 또는 docs',
      siteSearchTemplateLabel: '사이트 검색 URL 템플릿 (선택)',
      siteSearchTemplatePlaceholder: 'https://example.com/search?q={query}',
      siteBangHint: '옴니박스에서 @단축키 + 검색어를 입력하면 이 사이트에서 바로 검색합니다.',
      rssProxyHint: '사용자 피드에는 HTTPS 및 브라우저 접근 허용(CORS)이 필요합니다. 캐시한 기사는 오프라인에서도 볼 수 있습니다.',
      pinToPortal: '포털에 고정',
      pinnedToPortal: '고정됨',
      suiteTitle: 'THIEPN 스위트',
      suiteSubtitle: '승인된 14개 V3.1 웹 앱 — 즉시 실행하거나 포털 독에 고정해 빠르게 여세요.',
      atmosphereLabel: '배경 분위기',
      atmosphereNordic: '노르딕',
      atmospherePaper: '페이퍼',
      atmosphereScenic: '수평선',
      atmosphereDusk: '황혼',
      omniboxRotate1: '웹 검색 또는 @yt, @n, @gh, @w 단축키 바로 실행...',
      omniboxRotate2: '즉시 환산: 250 eur to krw 또는 100 km to mi...',
      omniboxRotate3: '세계 시간 & 번역: time seoul · tr 안녕하세요 to en...',
      omniboxRotate4: 'THIEPN 앱, 저장한 사이트, 할 일, 문서 빠른 이동...',
      dockDragHint: '타일을 드래그해 순서를 변경하세요',
      dockEditSite: '사이트 수정',
      dockUnpinSite: '독에서 해제',
      dockQuickPin: '내 독에 고정',
      dockExternalLabel: '웹',
      dockSuiteLabel: '앱',
      savedTab: '저장함',
      saveForLater: '나중에 읽기 저장',
      savedForLater: '읽기 목록에 저장됨',
      savedEmpty: '저장된 기사가 없습니다. 뉴스의 북마크 아이콘을 눌러 모아보세요.',
      savedClearAll: '전체 비우기',
      savedRemove: '읽기 목록에서 제거',
      forecastShow: '4일 예보',
      forecastHide: '예보 접기',
      scratchpadTitle: '빠른 메모장',
      scratchpadPlaceholder: '간단한 메모, 링크, 아이디어를 적으세요 — 자동 저장됩니다...',
      scratchpadSaved: '자동 저장됨',
      scratchpadPromoteDoc: '문서로 저장',
      scratchpadClear: '지우기',
      scratchpadPromotedToast: '메모장을 내 데스크 문서로 저장했습니다',
      miniFocusStart: '시작',
      miniFocusPause: '일시정지',
      miniFocusReset: '초기화',
      miniFocusRunning: '집중 중',
    },
  },
};
