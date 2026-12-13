import type { Locale, PomodoroPhase, TaskStatus, TimeBlockCategory } from '../types/hub';

export interface ProductivityDictionary {
  tabs: {
    weeklyReview: string;
  };
  habits: {
    title: string;
    subtitle: string;
    portalTitle: string;
    addPlaceholder: string;
    addBtn: string;
    cadenceDaily: string;
    cadenceWeekdays: string;
    streakLabel: string;
    bestLabel: string;
    emptyState: string;
    emptyPortal: string;
    archiveLabel: string;
    archivedToast: string;
    checkedToast: string;
    manageLink: string;
    sevenDayLabel: string;
  };
  timeBlocks: {
    title: string;
    subtitle: string;
    nextBlockLabel: string;
    noNextBlock: string;
    addBlockBtn: string;
    titlePlaceholder: string;
    startLabel: string;
    durationLabel: string;
    categoryLabel: string;
    categories: Record<TimeBlockCategory, string>;
    scheduleTaskBtn: string;
    emptyDay: string;
    todayBtn: string;
    prevDay: string;
    nextDay: string;
    removeBlock: string;
    removedToast: string;
    addedToast: string;
    unscheduledTasks: string;
  };
  pomodoro: {
    phases: Record<PomodoroPhase, string>;
    cycleLabel: string;
    autoAdvance: string;
    soundChime: string;
    soundOn: string;
    soundOff: string;
    testChime: string;
    skipPhase: string;
    completeNow: string;
    logTitle: string;
    logEmpty: string;
    todayFocused: string;
    sessionCompletedToast: string;
    focusDuration: string;
    shortBreakDuration: string;
    longBreakDuration: string;
  };
  kanban: {
    viewList: string;
    viewBoard: string;
    columns: Record<TaskStatus, string>;
    moveLeft: string;
    moveRight: string;
    subtasksLabel: string;
    addSubtaskPlaceholder: string;
    addSubtaskBtn: string;
    tagsLabel: string;
    addTagPlaceholder: string;
    allTags: string;
    emptyColumn: string;
  };
  markdown: {
    modeWrite: string;
    modeSplit: string;
    modePreview: string;
    templatesBtn: string;
    templatesTitle: string;
    saveAsTemplate: string;
    templateSavedToast: string;
    deleteTemplate: string;
    useTemplate: string;
    customTemplates: string;
    builtInTemplates: string;
    toolbarH2: string;
    toolbarBold: string;
    toolbarItalic: string;
    toolbarChecklist: string;
    toolbarCode: string;
    toolbarQuote: string;
    previewEmpty: string;
  };
  smartCapture: {
    sectionTitle: string;
    createTaskAction: string;
    createBlockAction: string;
    toggleHabitAction: string;
    createHabitAction: string;
    startFocusAction: string;
    hintExample: string;
    capturedTaskToast: string;
    capturedBlockToast: string;
    capturedHabitToast: string;
    startedFocusToast: string;
  };
  review: {
    title: string;
    subtitle: string;
    prevWeek: string;
    thisWeek: string;
    nextWeek: string;
    metricFocusTime: string;
    metricTasksDone: string;
    metricHabitRate: string;
    metricTimeBlocked: string;
    dailyFocusTitle: string;
    habitBreakdownTitle: string;
    tasksBreakdownTitle: string;
    noFocusData: string;
    noHabitData: string;
    noTasksData: string;
    openFocusCta: string;
    openPlannerCta: string;
    openTodayCta: string;
    sessionsCount: string;
    minutesUnit: string;
    hoursUnit: string;
    generalWorkspace: string;
  };
}

export const PRODUCTIVITY_TRANSLATIONS: Record<Locale, ProductivityDictionary> = {
  en: {
    tabs: {
      weeklyReview: 'Weekly Review',
    },
    habits: {
      title: 'Daily Habits & Streaks',
      subtitle: 'Build repeatable daily routines and track honest streaks locally.',
      portalTitle: 'Daily Habits',
      addPlaceholder: 'New habit (e.g., Read 20 pages, Walk 30m)...',
      addBtn: 'Add habit',
      cadenceDaily: 'Daily',
      cadenceWeekdays: 'Weekdays',
      streakLabel: 'streak',
      bestLabel: 'best',
      emptyState: 'No habits tracked yet. Add a daily routine above to start building consistency.',
      emptyPortal: 'No habits yet — add one in My Desk or type "habit ..." in search.',
      archiveLabel: 'Archive habit',
      archivedToast: 'Habit archived',
      checkedToast: 'Habit logged for today',
      manageLink: 'Manage',
      sevenDayLabel: 'Last 7 days',
    },
    timeBlocks: {
      title: 'Daily Time-Blocking',
      subtitle: 'Map out focused blocks from 06:00 to 22:00 and link open tasks.',
      nextBlockLabel: 'Up next',
      noNextBlock: 'No time blocks scheduled today',
      addBlockBtn: 'Schedule block',
      titlePlaceholder: 'Block title (e.g., Deep writing, Team sync)...',
      startLabel: 'Start',
      durationLabel: 'Duration',
      categoryLabel: 'Type',
      categories: {
        focus: 'Deep Focus',
        meeting: 'Meeting',
        study: 'Study',
        personal: 'Personal',
      },
      scheduleTaskBtn: 'Schedule',
      emptyDay: 'No blocks scheduled for this day. Click any hour slot or add a block above.',
      todayBtn: 'Today',
      prevDay: 'Previous day',
      nextDay: 'Next day',
      removeBlock: 'Remove time block',
      removedToast: 'Time block removed',
      addedToast: 'Time block scheduled',
      unscheduledTasks: 'Quick-schedule open tasks',
    },
    pomodoro: {
      phases: {
        focus: 'Focus',
        short_break: 'Short Break',
        long_break: 'Long Break',
      },
      cycleLabel: 'Cycle',
      autoAdvance: 'Auto-advance',
      soundChime: 'Sound chime',
      soundOn: 'Sound on',
      soundOff: 'Muted',
      testChime: 'Test chime',
      skipPhase: 'Next phase',
      completeNow: 'Log & finish',
      logTitle: 'Recent Focus Sessions',
      logEmpty: 'Completed focus sessions will appear here with timestamps and totals.',
      todayFocused: 'Focused today',
      sessionCompletedToast: 'Focus cycle complete — logged to your weekly history',
      focusDuration: 'Focus (min)',
      shortBreakDuration: 'Short break',
      longBreakDuration: 'Long break',
    },
    kanban: {
      viewList: 'List',
      viewBoard: 'Board',
      columns: {
        todo: 'To Do',
        in_progress: 'In Progress',
        done: 'Done',
      },
      moveLeft: 'Move to previous column',
      moveRight: 'Move to next column',
      subtasksLabel: 'Subtasks',
      addSubtaskPlaceholder: 'Add a subtask...',
      addSubtaskBtn: 'Add',
      tagsLabel: 'Tags',
      addTagPlaceholder: 'Add tag (e.g., work)...',
      allTags: 'All tags',
      emptyColumn: 'No tasks in this column.',
    },
    markdown: {
      modeWrite: 'Write',
      modeSplit: 'Split',
      modePreview: 'Preview',
      templatesBtn: 'Templates',
      templatesTitle: 'Start from a reusable template',
      saveAsTemplate: 'Save as Template',
      templateSavedToast: 'Saved document as reusable template',
      deleteTemplate: 'Delete template',
      useTemplate: 'Use template',
      customTemplates: 'Your templates',
      builtInTemplates: 'Starter templates',
      toolbarH2: 'Heading',
      toolbarBold: 'Bold',
      toolbarItalic: 'Italic',
      toolbarChecklist: 'Checklist',
      toolbarCode: 'Code',
      toolbarQuote: 'Quote',
      previewEmpty: 'Start typing Markdown to see live formatted preview.',
    },
    smartCapture: {
      sectionTitle: 'Smart Capture',
      createTaskAction: 'Create task',
      createBlockAction: 'Schedule time block',
      toggleHabitAction: 'Check off habit today',
      createHabitAction: 'Create & log daily habit',
      startFocusAction: 'Start Pomodoro focus',
      hintExample: 'task Review deck tomorrow 14:30 !high #work',
      capturedTaskToast: 'Smart task added',
      capturedBlockToast: 'Time block added for today',
      capturedHabitToast: 'Habit updated for today',
      startedFocusToast: 'Pomodoro focus started',
    },
    review: {
      title: 'Weekly Productivity Review',
      subtitle: 'Honest 7-day summary of your focus time, completed tasks, habits, and scheduled blocks.',
      prevWeek: 'Previous week',
      thisWeek: 'This week',
      nextWeek: 'Next week',
      metricFocusTime: 'Focus Time',
      metricTasksDone: 'Tasks Completed',
      metricHabitRate: 'Habit Consistency',
      metricTimeBlocked: 'Time Blocked',
      dailyFocusTitle: 'Daily Focus Minutes',
      habitBreakdownTitle: 'Habit Consistency & Streaks',
      tasksBreakdownTitle: 'Completed Tasks by Workspace',
      noFocusData: 'No focus sessions logged this week yet.',
      noHabitData: 'No active habits tracked yet.',
      noTasksData: 'No tasks completed in this 7-day window.',
      openFocusCta: 'Start Focus Session',
      openPlannerCta: 'Open Planner',
      openTodayCta: 'Manage Habits & Schedule',
      sessionsCount: 'sessions',
      minutesUnit: 'm',
      hoursUnit: 'h',
      generalWorkspace: 'General',
    },
  },
  de: {
    tabs: {
      weeklyReview: 'Wochenrückblick',
    },
    habits: {
      title: 'Tägliche Gewohnheiten & Serien',
      subtitle: 'Pflege tägliche Routinen und verfolge deine Serien lokal.',
      portalTitle: 'Gewohnheiten',
      addPlaceholder: 'Neue Gewohnheit (z. B. 20 Seiten lesen, 30m gehen)...',
      addBtn: 'Hinzufügen',
      cadenceDaily: 'Täglich',
      cadenceWeekdays: 'Werktags',
      streakLabel: 'Serie',
      bestLabel: 'Rekord',
      emptyState: 'Noch keine Gewohnheiten angelegt. Füge oben eine Routine hinzu.',
      emptyPortal: 'Noch keine Gewohnheiten — füge sie in Mein Desk oder per "habit ..." hinzu.',
      archiveLabel: 'Gewohnheit archivieren',
      archivedToast: 'Gewohnheit archiviert',
      checkedToast: 'Gewohnheit für heute abgehakt',
      manageLink: 'Verwalten',
      sevenDayLabel: 'Letzte 7 Tage',
    },
    timeBlocks: {
      title: 'Tages-Zeitblöcke',
      subtitle: 'Plane Fokusblöcke von 06:00 bis 22:00 Uhr und verknüpfe offene Aufgaben.',
      nextBlockLabel: 'Als Nächstes',
      noNextBlock: 'Heute keine Zeitblöcke geplant',
      addBlockBtn: 'Block planen',
      titlePlaceholder: 'Titel (z. B. Deep Work, Abstimmung)...',
      startLabel: 'Beginn',
      durationLabel: 'Dauer',
      categoryLabel: 'Typ',
      categories: {
        focus: 'Fokus',
        meeting: 'Termin',
        study: 'Lernen',
        personal: 'Persönlich',
      },
      scheduleTaskBtn: 'Einplanen',
      emptyDay: 'Für diesen Tag sind noch keine Zeitblöcke geplant. Klicke auf eine Stunde oder plane oben.',
      todayBtn: 'Heute',
      prevDay: 'Vorheriger Tag',
      nextDay: 'Nächster Tag',
      removeBlock: 'Zeitblock entfernen',
      removedToast: 'Zeitblock entfernt',
      addedToast: 'Zeitblock geplant',
      unscheduledTasks: 'Offene Aufgaben schnell einplanen',
    },
    pomodoro: {
      phases: {
        focus: 'Fokus',
        short_break: 'Kurze Pause',
        long_break: 'Lange Pause',
      },
      cycleLabel: 'Zyklus',
      autoAdvance: 'Automatisch weiter',
      soundChime: 'Klangsignal',
      soundOn: 'Ton an',
      soundOff: 'Stumm',
      testChime: 'Ton testen',
      skipPhase: 'Nächste Phase',
      completeNow: 'Abschließen',
      logTitle: 'Letzte Fokus-Sitzungen',
      logEmpty: 'Abgeschlossene Fokus-Sitzungen erscheinen hier mit Zeitstempel.',
      todayFocused: 'Heute fokussiert',
      sessionCompletedToast: 'Fokus-Zyklus abgeschlossen und protokolliert',
      focusDuration: 'Fokus (Min.)',
      shortBreakDuration: 'Kurze Pause',
      longBreakDuration: 'Lange Pause',
    },
    kanban: {
      viewList: 'Liste',
      viewBoard: 'Board',
      columns: {
        todo: 'Offen',
        in_progress: 'In Arbeit',
        done: 'Erledigt',
      },
      moveLeft: 'In vorherige Spalte verschieben',
      moveRight: 'In nächste Spalte verschieben',
      subtasksLabel: 'Teilaufgaben',
      addSubtaskPlaceholder: 'Teilaufgabe hinzufügen...',
      addSubtaskBtn: 'Hinzufügen',
      tagsLabel: 'Tags',
      addTagPlaceholder: 'Tag hinzufügen (z. B. arbeit)...',
      allTags: 'Alle Tags',
      emptyColumn: 'Keine Aufgaben in dieser Spalte.',
    },
    markdown: {
      modeWrite: 'Schreiben',
      modeSplit: 'Geteilt',
      modePreview: 'Vorschau',
      templatesBtn: 'Vorlagen',
      templatesTitle: 'Mit wiederverwendbarer Vorlage starten',
      saveAsTemplate: 'Als Vorlage speichern',
      templateSavedToast: 'Dokument als Vorlage gespeichert',
      deleteTemplate: 'Vorlage löschen',
      useTemplate: 'Vorlage nutzen',
      customTemplates: 'Eigene Vorlagen',
      builtInTemplates: 'Standardvorlagen',
      toolbarH2: 'Überschrift',
      toolbarBold: 'Fett',
      toolbarItalic: 'Kursiv',
      toolbarChecklist: 'Checkliste',
      toolbarCode: 'Code',
      toolbarQuote: 'Zitat',
      previewEmpty: 'Schreibe Markdown, um eine Live-Vorschau zu sehen.',
    },
    smartCapture: {
      sectionTitle: 'Intelligente Erfassung',
      createTaskAction: 'Aufgabe anlegen',
      createBlockAction: 'Zeitblock planen',
      toggleHabitAction: 'Gewohnheit heute abhaken',
      createHabitAction: 'Gewohnheit anlegen & abhaken',
      startFocusAction: 'Pomodoro-Fokus starten',
      hintExample: 'task Folien prüfen morgen 14:30 !high #arbeit',
      capturedTaskToast: 'Aufgabe erstellt',
      capturedBlockToast: 'Zeitblock für heute geplant',
      capturedHabitToast: 'Gewohnheit für heute aktualisiert',
      startedFocusToast: 'Pomodoro-Fokus gestartet',
    },
    review: {
      title: 'Wochenrückblick',
      subtitle: '7-Tage-Übersicht über Fokuszeit, erledigte Aufgaben, Gewohnheiten und Zeitblöcke.',
      prevWeek: 'Vorherige Woche',
      thisWeek: 'Diese Woche',
      nextWeek: 'Nächste Woche',
      metricFocusTime: 'Fokuszeit',
      metricTasksDone: 'Erledigte Aufgaben',
      metricHabitRate: 'Gewohnheitsquote',
      metricTimeBlocked: 'Geplante Zeit',
      dailyFocusTitle: 'Fokusminuten pro Tag',
      habitBreakdownTitle: 'Gewohnheiten & Serien',
      tasksBreakdownTitle: 'Erledigte Aufgaben nach Bereich',
      noFocusData: 'In dieser Woche noch keine Fokus-Sitzungen erfasst.',
      noHabitData: 'Noch keine aktiven Gewohnheiten vorhanden.',
      noTasksData: 'In diesem Zeitraum keine Aufgaben abgeschlossen.',
      openFocusCta: 'Fokus starten',
      openPlannerCta: 'Planer öffnen',
      openTodayCta: 'Gewohnheiten & Zeitplan',
      sessionsCount: 'Sitzungen',
      minutesUnit: 'm',
      hoursUnit: 'h',
      generalWorkspace: 'Allgemein',
    },
  },
  ko: {
    tabs: {
      weeklyReview: '주간 리포트',
    },
    habits: {
      title: '데일리 습관 & 스트릭',
      subtitle: '매일 반복하는 루틴을 체크하고 연속 기록을 로컬에 저장합니다.',
      portalTitle: '데일리 습관',
      addPlaceholder: '새 습관 (예: 책 20페이지 읽기, 30분 걷기)...',
      addBtn: '습관 추가',
      cadenceDaily: '매일',
      cadenceWeekdays: '평일',
      streakLabel: '연속',
      bestLabel: '최고',
      emptyState: '등록된 습관이 없습니다. 위에서 데일리 루틴을 추가해 보세요.',
      emptyPortal: '등록된 습관 없음 — 내 데스크나 검색창 "habit ..."으로 추가하세요.',
      archiveLabel: '습관 보관',
      archivedToast: '습관을 보관했습니다',
      checkedToast: '오늘 습관을 완료했습니다',
      manageLink: '관리',
      sevenDayLabel: '최근 7일',
    },
    timeBlocks: {
      title: '일간 타임블록 일정',
      subtitle: '06:00~22:00 시간대에 집중 블록을 배치하고 할 일을 바로 일정에 넣으세요.',
      nextBlockLabel: '다음 일정',
      noNextBlock: '오늘 예정된 타임블록 없음',
      addBlockBtn: '블록 추가',
      titlePlaceholder: '일정 제목 (예: 핵심 문서 작성, 미팅)...',
      startLabel: '시작',
      durationLabel: '시간',
      categoryLabel: '분류',
      categories: {
        focus: '집중',
        meeting: '미팅',
        study: '학습',
        personal: '개인',
      },
      scheduleTaskBtn: '일정 배치',
      emptyDay: '이 날짜에 등록된 타임블록이 없습니다. 시간 슬롯을 클릭하거나 위에서 추가하세요.',
      todayBtn: '오늘',
      prevDay: '이전 날',
      nextDay: '다음 날',
      removeBlock: '타임블록 삭제',
      removedToast: '타임블록을 삭제했습니다',
      addedToast: '타임블록이 등록되었습니다',
      unscheduledTasks: '할 일 바로 배치하기',
    },
    pomodoro: {
      phases: {
        focus: '집중',
        short_break: '짧은 휴식',
        long_break: '긴 휴식',
      },
      cycleLabel: '사이클',
      autoAdvance: '자동 전환',
      soundChime: '알림음',
      soundOn: '소리 켜짐',
      soundOff: '음소거',
      testChime: '소리 테스트',
      skipPhase: '다음 단계',
      completeNow: '기록 후 완료',
      logTitle: '최근 집중 기록',
      logEmpty: '완료된 집중 세션이 시간과 함께 여기에 기록됩니다.',
      todayFocused: '오늘 집중',
      sessionCompletedToast: '집중 사이클 완료 — 주간 기록에 저장되었습니다',
      focusDuration: '집중 (분)',
      shortBreakDuration: '짧은 휴식',
      longBreakDuration: '긴 휴식',
    },
    kanban: {
      viewList: '목록',
      viewBoard: '보드',
      columns: {
        todo: '할 일',
        in_progress: '진행 중',
        done: '완료',
      },
      moveLeft: '이전 열로 이동',
      moveRight: '다음 열로 이동',
      subtasksLabel: '하위 작업',
      addSubtaskPlaceholder: '하위 작업 추가...',
      addSubtaskBtn: '추가',
      tagsLabel: '태그',
      addTagPlaceholder: '태그 추가 (예: 업무)...',
      allTags: '전체 태그',
      emptyColumn: '이 열에 항목이 없습니다.',
    },
    markdown: {
      modeWrite: '작성',
      modeSplit: '분할',
      modePreview: '미리보기',
      templatesBtn: '템플릿',
      templatesTitle: '재사용 가능한 템플릿으로 시작',
      saveAsTemplate: '템플릿으로 저장',
      templateSavedToast: '문서를 재사용 템플릿으로 저장했습니다',
      deleteTemplate: '템플릿 삭제',
      useTemplate: '템플릿 적용',
      customTemplates: '내 템플릿',
      builtInTemplates: '기본 템플릿',
      toolbarH2: '제목',
      toolbarBold: '굵게',
      toolbarItalic: '기울임',
      toolbarChecklist: '체크리스트',
      toolbarCode: '코드',
      toolbarQuote: '인용',
      previewEmpty: '마크다운을 입력하면 실시간 미리보기가 표시됩니다.',
    },
    smartCapture: {
      sectionTitle: '스마트 캡처',
      createTaskAction: '할 일 추가',
      createBlockAction: '타임블록 추가',
      toggleHabitAction: '오늘 습관 체크',
      createHabitAction: '새 습관 추가 및 체크',
      startFocusAction: '포모도로 집중 시작',
      hintExample: 'task 발표 자료 검토 내일 14:30 !high #업무',
      capturedTaskToast: '스마트 할 일이 추가되었습니다',
      capturedBlockToast: '오늘 타임블록이 등록되었습니다',
      capturedHabitToast: '오늘 습관이 업데이트되었습니다',
      startedFocusToast: '포모도로 집중을 시작했습니다',
    },
    review: {
      title: '주간 생산성 리포트',
      subtitle: '7일간의 집중 시간, 완료한 할 일, 습관 달성률, 타임블록을 한눈에 확인하세요.',
      prevWeek: '지난 주',
      thisWeek: '이번 주',
      nextWeek: '다음 주',
      metricFocusTime: '집중 시간',
      metricTasksDone: '완료한 할 일',
      metricHabitRate: '습관 달성률',
      metricTimeBlocked: '타임블록 시간',
      dailyFocusTitle: '일별 집중 시간 (분)',
      habitBreakdownTitle: '습관 달성률 & 스트릭',
      tasksBreakdownTitle: '워크스페이스별 완료 작업',
      noFocusData: '이번 주에 기록된 집중 세션이 아직 없습니다.',
      noHabitData: '추적 중인 습관이 아직 없습니다.',
      noTasksData: '이 7일간 완료된 할 일이 없습니다.',
      openFocusCta: '집중 세션 시작',
      openPlannerCta: '플래너 열기',
      openTodayCta: '습관 & 일정 관리',
      sessionsCount: '세션',
      minutesUnit: '분',
      hoursUnit: '시간',
      generalWorkspace: '일반',
    },
  },
};
