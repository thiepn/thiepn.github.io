import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  GripVertical,
  RotateCcw,
  Undo2, Redo2,
  X,
  Palette,
  LayoutGrid,
  SlidersHorizontal,
  User,
  Folder,
  Type,
  Image,
  Eye,
  EyeOff,
  Columns2,
} from 'lucide-react';
import { useHub } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import {
  blank,
  choices,
  layouts,
  profileFor,
  ranges,
  themes,
  validProfile,
  validStudio,
  widgets,
  type Profile,
  type Layout,
  type Studio as Collection,
} from './model';
import { preset, readProfile, exportProfile, thumbnail } from './profiles';
import './studio.css';

const accents = [
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0d9488',
  '#0891b2',
  '#475569',
  '#171717',
];
const samples = [
  '#eef4ff',
  '#e1e4ea',
  '#142647',
  '#dbeee0',
  '#ede4ff',
  '#ddf1f5',
  '#f7edda',
  '#000',
  '#e4eeff',
  '#eeeff1',
];
const sections = [Palette, Type, Image, LayoutGrid, SlidersHorizontal, User, Folder];
const empty = blank();
type Text = (en: string, de: string, ko: string) => string;
function options(t: Text): Record<string, string> {
  return {
    inherit: t('Use Hub setting', 'Hub-Einstellung', '허브 설정'),
    default: t('Default', 'Standard', '기본'),
    light: t('Light', 'Hell', '라이트'),
    dark: t('Dark', 'Dunkel', '다크'),
    system: t('System', 'System', '시스템'),
    schedule: t('Scheduled', 'Zeitplan', '시간 지정'),
    no: t('Off', 'Aus', '끄기'),
    yes: t('On', 'An', '켜기'),
    normal: t('Normal', 'Normal', '보통'),
    auto: t('Automatic', 'Automatisch', '자동'),
    none: t('None', 'Keine', '없음'),
    top: t('Top', 'Oben', '위'),
    below: t('After launcher', 'Unter dem Launcher', '런처 아래'),
    side: t('Sidebar', 'Seitenleiste', '사이드바'),
    hide: t('Hide', 'Ausblenden', '숨기기'),
    off: t('Off', 'Aus', '끄기'),
    solid: t('Solid', 'Einfarbig', '단색'),
    gradient: t('Gradient', 'Verlauf', '그라데이션'),
    dots: t('Dots', 'Punkte', '점'),
    lines: t('Lines', 'Linien', '선'),
    landscape: t('Landscape', 'Landschaft', '풍경'),
    dusk: t('Dusk', 'Abend', '황혼'),
    abstract: t('Abstract', 'Abstrakt', '추상'),
    daily: t('Daily rotation', 'Täglicher Wechsel', '매일 변경'),
    upload: t('My image', 'Mein Bild', '내 사진'),
    icons: t('Icons only', 'Nur Symbole', '아이콘만'),
    compact: t('Compact', 'Kompakt', '좁게'),
    spacious: t('Spacious', 'Großzügig', '넓게'),
    small: t('Small', 'Klein', '작게'),
    large: t('Large', 'Groß', '크게'),
    medium: t('Medium', 'Mittel', '중간'),
    grid: t('Grid', 'Raster', '격자'),
    tiles: t('Tiles', 'Kacheln', '타일'),
    list: t('List', 'Liste', '목록'),
    recent: t('Recent', 'Zuletzt', '최근'),
    frequent: t('Frequent', 'Häufig', '자주 사용'),
    favorites: t('Favorites', 'Favoriten', '즐겨찾기'),
    high: t('High', 'Hoch', '높음'),
    color: t('Color', 'Farbe', '컬러'),
    mono: t('Monochrome', 'Monochrom', '단색'),
    subtle: t('Subtle', 'Dezent', '약하게'),
    reading: t('Reading', 'Lesemodus', '읽기'),
    airy: t('Airy', 'Locker', '넓게'),
    round: t('Rounded', 'Rund', '둥글게'),
    square: t('Square', 'Eckig', '각지게'),
    soft: t('Soft', 'Weich', '부드럽게'),
    raised: t('Raised', 'Erhöht', '그림자'),
    outline: t('Outline', 'Umrandet', '테두리'),
    flat: t('Flat', 'Flach', '평면'),
    local: t('Local', 'Lokal', '현지'),
    long: t('Full date', 'Volles Datum', '전체 날짜'),
    iso: 'ISO',
  };
}

export function Studio({ close, back }: { close: () => void; back: () => void }) {
  const { state, locale, dict, updatePreferences, previewProfile, portalPrefs } = useHub();
  const t: Text = (a, b, c) => (locale === 'ko' ? c : locale === 'de' ? b : a);
  const labels = options(t);
  const names = [
    t('Appearance', 'Design', '모양'),
    t('Type', 'Schrift', '글꼴'),
    t('Wallpaper', 'Hintergrund', '배경'),
    t('Layout', 'Layout', '배치'),
    t('Controls', 'Bedienung', '조작'),
    t('Personal', 'Persönlich', '개인 설정'),
    t('Profiles', 'Profile', '프로필'),
  ];
  const spaces = state.workspaces.filter((w) => !w.archived);
  const original = useRef(state.preferences.studio ?? empty).current;
  const [book, setBook] = useState<Collection>(original);
  type Snapshot = { book: Collection; scope: string; device: 'desktop' | 'mobile'; tab: number };
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [scope, setScope] = useState(spaces.find((w) => w.id === state.activeWorkspaceId)?.id ?? '');
  const [tab, setTab] = useState(0);
  const [device, setDevice] = useState<'desktop' | 'mobile'>(window.innerWidth < 768 ? 'mobile' : 'desktop');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [peek, setPeek] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  const drag = useRef<number>(-1);
  const draft = profileFor(book, scope);
  const layout = draft[device] || {};
  const inherited = scope && !book.spaces.some(([id]) => id === scope);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    previewProfile(draft);
    return () => previewProfile(null);
  }, [draft, previewProfile]);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [tab]);
  const snapshot = () => ({ book, scope, device, tab });
  function travel(redo: boolean) {
    const stack = redo ? future : history;
    const entry = stack.at(-1);
    if (!entry || busy) return;
    (redo ? setFuture : setHistory)(stack.slice(0, -1));
    (redo ? setHistory : setFuture)((items) => [...items, { ...entry, book }]);
    setBook(entry.book);
    setScope(entry.scope);
    setDevice(entry.device);
    setTab(entry.tab);
    setError('');
  }
  function commit(next: Collection) {
    if (!validStudio(next)) {
      setError(
        t(
          'Profile is invalid or too large.',
          'Profil ungültig oder zu groß.',
          '프로필이 잘못되었거나 너무 큽니다.',
        ),
      );
      return;
    }
    setError('');
    setHistory((h) => [...h.slice(-29), snapshot()]);
    setFuture([]);
    setBook(next);
  }
  function apply(next: Profile) {
    const value = JSON.parse(JSON.stringify(next));
    if (!validProfile(value)) return;
    if (scope) commit({ ...book, spaces: [...book.spaces.filter(([id]) => id !== scope), [scope, value]] });
    else commit({ ...book, base: value });
  }
  const patch = (changes: Profile) => apply({ ...draft, ...changes });
  const arrange = (changes: Layout) =>
    patch({
      [device]: { ...preset('custom', device === 'mobile'), order, ...layout, ...changes, preset: 'custom' },
    });
  const select = (key: keyof typeof choices, title: string, initial = 'inherit') => (
    <label>
      {title}
      <select value={draft[key] ?? initial} onChange={(e) => patch({ [key]: e.target.value })}>
        {choices[key].map((v) => (
          <option key={v} value={v}>
            {labels[v] || v.replace(/^\//, '').replaceAll('-', ' ') || dict.nav.gateway}
          </option>
        ))}
      </select>
    </label>
  );
  const slider = (key: keyof typeof ranges, title: string, initial: number) => (
    <label>
      {title} · {draft[key] ?? initial}
      <input
        type="range"
        min={ranges[key][0]}
        max={ranges[key][1]}
        value={draft[key] ?? initial}
        onChange={(e) => patch({ [key]: Number(e.target.value) })}
      />
    </label>
  );
  const text = (key: 'title' | 'goal' | 'greeting' | 'message' | 'initials', title: string) => (
    <label>
      {title}
      <input
        value={draft[key] || ''}
        maxLength={key === 'initials' ? 6 : 140}
        onChange={(e) => patch({ [key]: e.target.value })}
      />
    </label>
  );
  const workspaceOptions = spaces.map((w) => (
    <option key={w.id} value={w.id}>
      {w.name}
    </option>
  ));
  const file = (key: 'avatar' | 'image' | 'profile', title: string) => (
    <label>
      {title}
      <input
        type="file"
        accept={key === 'profile' ? '.json' : 'image/png,image/jpeg,image/webp'}
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setBusy(true);
          try {
            if (key === 'profile') {
              if (f.size > 400000) throw Error();
              apply(readProfile(await f.text()));
            } else
              patch({
                [key]: await thumbnail(f, key === 'avatar'),
                ...(key === 'image' ? { backdrop: 'upload' } : {}),
              });
          } catch {
            setError(
              t(
                'Unsupported or oversized file.',
                'Datei ungültig oder zu groß.',
                '지원되지 않거나 너무 큰 파일입니다.',
              ),
            );
          } finally {
            setBusy(false);
          }
        }}
      />
    </label>
  );
  const order = layout.order ?? [
    ...new Set([...portalPrefs.moduleOrder.filter((id) => widgets.includes(id)), ...widgets]),
  ];
  function move(i: number, j: number) {
    if (i < 0 || j < 0 || j >= order.length || i === j) return;
    const list = [...order];
    list.splice(j, 0, ...list.splice(i, 1));
    arrange({ order: list });
  }
  const action =
    tab === 6
      ? t('Reset profile', 'Profil zurücksetzen', '프로필 초기화')
      : t('Reset section', 'Bereich zurücksetzen', '섹션 초기화');
  const save = () => {
    if (
      (state.preferences.studio ?? empty) !== original &&
      JSON.stringify(state.preferences.studio ?? empty) !== JSON.stringify(original)
    ) {
      setError(
        t(
          'Settings changed in another tab. Reopen Studio.',
          'Einstellungen geändert. Studio erneut öffnen.',
          '다른 탭에서 변경되었습니다. 다시 열어 주세요.',
        ),
      );
      return;
    }
    updatePreferences({ studio: book });
    close();
  };
  return (
    <div className={'studio-editor' + (peek ? ' peeking' : '')}>
      <header>
        <button onClick={back} aria-label={t('Back', 'Zurück', '뒤로')}>
          <ChevronLeft size={18} />
        </button>
        <strong id="portal-customize-title">THIEPN Studio</strong>
        <button onClick={() => setPeek(!peek)} aria-pressed={peek}>
          <Eye size={16} />
          {t('Preview', 'Vorschau', '미리보기')}
        </button>
        <button ref={closeRef} onClick={close} aria-label={dict.nav.close}>
          <X size={18} />
        </button>
      </header>
      {!peek && (
        <>
          <div className="studio-scope">
            <select
              aria-label={dict.modes.workspace}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              disabled={busy}
            >
              <option value="">{t('Global defaults', 'Globale Vorgaben', '전체 기본값')}</option>
              {workspaceOptions}
            </select>
            {scope && (
              <button
                disabled={!!inherited}
                onClick={() => commit({ ...book, spaces: book.spaces.filter(([id]) => id !== scope) })}
              >
                {t('Use global', 'Global nutzen', '전체 설정 사용')}
              </button>
            )}
          </div>
          <nav>
            {names.map((label, i) => {
              const Icon = sections[i];
              return (
                <button key={i} aria-pressed={tab === i} onClick={() => setTab(i)}>
                  <Icon aria-hidden="true" size={16} />
                  {label}
                </button>
              );
            })}
          </nav>
          <div className="studio-body" ref={body}>
            <fieldset disabled={busy}>
              {inherited && (
                <p>
                  {t(
                    'Changes will apply only to this workspace.',
                    'Änderungen gelten nur für diesen Arbeitsbereich.',
                    '이 작업 공간에만 적용됩니다.',
                  )}
                </p>
              )}
              {tab === 0 && (
                <>
                  <h3>{t('Theme', 'Design', '테마')}</h3>
                  <div className="studio-themes">
                    {Object.keys(themes).map((theme, i) => (
                      <button
                        key={theme}
                        aria-pressed={(draft.theme || 'classic') === theme}
                        onClick={() => patch({ theme, accent: undefined })}
                      >
                        <span style={{ background: samples[i], color: themes[theme as keyof typeof themes] }}>
                          <i />
                          <i />
                        </span>
                        {theme}
                      </button>
                    ))}
                  </div>
                  {select('mode', dict.system.themeLabel)}
                  {draft.mode === 'schedule' && (
                    <div className="studio-pair">
                      {(['day', 'night'] as const).map((key) => (
                        <label key={key}>
                          {key === 'day' ? dict.system.themeLight : dict.system.themeDark}
                          <input
                            type="time"
                            value={draft[key] ?? (key === 'day' ? '07:00' : '19:00')}
                            onChange={(e) => patch({ [key]: e.target.value })}
                          />
                        </label>
                      ))}
                    </div>
                  )}
                  <h3>{t('Accent', 'Akzentfarbe', '강조색')}</h3>
                  <div className="studio-colors">
                    {accents.map((color) => (
                      <button
                        key={color}
                        style={{ background: color }}
                        aria-label={color}
                        aria-pressed={draft.accent === color}
                        onClick={() => patch({ accent: color })}
                      >
                        {draft.accent === color && <Check size={18} />}
                      </button>
                    ))}
                  </div>
                  <label>
                    {t('Custom color', 'Eigene Farbe', '사용자 색상')}
                    <input
                      type="color"
                      value={draft.accent || themes[draft.theme as keyof typeof themes] || themes.classic}
                      onChange={(e) => patch({ accent: e.target.value })}
                    />
                  </label>
                  <label>
                    HEX
                    <input
                      key={draft.accent}
                      placeholder="#2563eb"
                      defaultValue={draft.accent || ''}
                      pattern="#[a-fA-F0-9]{6}"
                      maxLength={7}
                      onChange={(e) => {
                        if (e.target.validity.valid) patch({ accent: e.target.value || undefined });
                      }}
                    />
                  </label>
                  {select('corners', t('Corners', 'Ecken', '모서리'), 'default')}
                  {select('cards', t('Cards', 'Karten', '카드'), 'default')}
                  {slider(
                    'opacity',
                    t('Opacity', 'Deckkraft', '불투명도'),
                    draft.theme === 'glass' ? 84 : 100,
                  )}
                </>
              )}
              {tab === 1 && (
                <>
                  <h3>{t('Typography', 'Typografie', '글꼴')}</h3>
                  <div className="studio-sample">
                    Aa 123 · {dict.modes.today}
                    <p>{draft.message || dict.command.placeholder}</p>
                  </div>
                  {select('font', t('Typeface', 'Schriftart', '글꼴'), 'default')}
                  {select('size', t('Text size (%)', 'Textgröße (%)', '글자 크기 (%)'), '100')}
                  {select('weight', t('Heading weight', 'Titelstärke', '제목 굵기'), 'default')}
                  {select('spacing', t('Spacing', 'Abstand', '간격'), 'normal')}
                  {slider('scale', t('Interface scale (%)', 'Skalierung (%)', '화면 배율 (%)'), 100)}
                </>
              )}
              {tab === 2 && (
                <>
                  {select('backdrop', names[2], 'none')}
                  <label>
                    {t('Background color', 'Hintergrundfarbe', '배경색')}
                    <input
                      type="color"
                      value={draft.color || '#9db8d9'}
                      onChange={(e) => patch({ color: e.target.value, backdrop: 'solid' })}
                    />
                  </label>
                  {file('image', t('Local wallpaper · 10 MB', 'Lokales Bild · 10 MB', '배경 사진 · 10 MB'))}
                  {draft.image && (
                    <button onClick={() => patch({ image: undefined, backdrop: 'none' })}>
                      {dict.common.delete}
                    </button>
                  )}
                  {slider('blur', t('Blur', 'Unschärfe', '흐림'), 0)}
                  {slider('dim', t('Dim', 'Abdunkeln', '어둡게'), 25)}
                  {slider('opacity', t('Card opacity', 'Deckkraft der Karten', '카드 불투명도'), 100)}
                </>
              )}
              {tab === 3 && (
                <>
                  <div className="studio-pair">
                    {(['desktop', 'mobile'] as const).map((d) => (
                      <button key={d} aria-pressed={device === d} onClick={() => setDevice(d)}>
                        {d === 'desktop'
                          ? t('Desktop', 'Desktop', '데스크톱')
                          : t('Mobile', 'Mobil', '모바일')}
                      </button>
                    ))}
                  </div>
                  <label>
                    {names[3]}
                    <select
                      value={layout.preset || 'classic'}
                      onChange={(e) => patch({ [device]: preset(e.target.value, device === 'mobile') })}
                    >
                      {layouts.map((key, i) => (
                        <option key={key} value={key}>
                          {t(
                            key,
                            [
                              'Klassisch',
                              'Minimal',
                              'Dashboard',
                              'Produktivität',
                              'Launcher',
                              'Recherche',
                              'Kommando',
                              'Eigene',
                            ][i],
                            ['클래식', '간단', '대시보드', '생산성', '런처', '연구', '명령', '사용자 지정'][
                              i
                            ],
                          )}
                        </option>
                      ))}
                    </select>
                  </label>
                  {device === 'desktop' && (
                    <>
                      <label>
                        {t('Columns', 'Spalten', '열')}
                        <select
                          value={layout.cols || 2}
                          onChange={(e) => arrange({ cols: Number(e.target.value) })}
                        >
                          {[1, 2, 3].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {t('Width', 'Breite', '너비')} · {layout.width || 1280}
                        <input
                          type="range"
                          min="960"
                          max="1800"
                          step="20"
                          value={layout.width || 1280}
                          onChange={(e) => arrange({ width: Number(e.target.value) })}
                        />
                      </label>
                      <label>
                        Omnibox
                        <select
                          value={layout.position || 'top'}
                          onChange={(e) => arrange({ position: e.target.value })}
                        >
                          <option value="top">{labels.top}</option>
                          <option value="below">{labels.below}</option>
                        </select>
                      </label>
                    </>
                  )}
                  <h3>{t('Widgets', 'Module', '위젯')}</h3>
                  <p>
                    {t(
                      'Drag to arrange. Disabled Hub modules stay off.',
                      'Zum Sortieren ziehen. Deaktivierte Module bleiben aus.',
                      '드래그하여 정렬하세요. 비활성 모듈은 계속 꺼져 있습니다.',
                    )}
                  </p>
                  {order.map((id, i) => {
                    const title = CONVERGENCE_TRANSLATIONS[locale].customize.moduleLabels[id];
                    const toggle = (key: 'wide' | 'hidden' | 'closed', text: string, Icon: typeof Eye) => {
                      const list = layout[key] || [];
                      const active = list.includes(id);
                      return (
                        <button
                          aria-pressed={active}
                          title={text}
                          aria-label={title + ' ' + text}
                          onClick={() =>
                            arrange({ [key]: active ? list.filter((x) => x !== id) : [...list, id] })
                          }
                        >
                          <Icon size={15} />
                        </button>
                      );
                    };
                    return (
                      <div
                        key={id}
                        className="studio-widget"
                        draggable
                        onDragStart={() => {
                          drag.current = i;
                        }}
                        onDragEnd={() => {
                          drag.current = -1;
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          move(drag.current, i);
                        }}
                      >
                        <GripVertical size={16} />
                        <span>
                          {title}
                          {portalPrefs.enabledModules[id] === false ? ' · ' + labels.off : ''}
                        </span>
                        {device === 'desktop' &&
                          toggle('wide', t('Full width', 'Volle Breite', '전체 너비'), Columns2)}
                        {toggle('closed', t('Collapse', 'Einklappen', '접기'), ChevronLeft)}
                        {toggle('hidden', labels.hide, EyeOff)}
                        <button disabled={!i} aria-label={title + ' ↑'} onClick={() => move(i, i - 1)}>
                          <ArrowUp size={14} />
                        </button>
                        <button
                          disabled={i === order.length - 1}
                          aria-label={title + ' ↓'}
                          onClick={() => move(i, i + 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
              {tab === 4 && (
                <>
                  <h3>Launchpad</h3>
                  {select('launcher', t('Style', 'Ansicht', '보기'))}
                  {select('iconSize', t('Icon size', 'Symbolgröße', '아이콘 크기'), 'medium')}
                  {select('columns', t('Columns', 'Spalten', '열'), 'auto')}
                  {select('recommendations', t('Suggestions', 'Vorschläge', '추천'), 'auto')}
                  {select('lock', t('Lock position', 'Position sperren', '위치 잠금'), 'no')}
                  {select('badges', t('Activity badges', 'Aktivitätsanzeige', '활동 배지'), 'no')}
                  {select('search', t('Search provider', 'Suchmaschine', '검색 엔진'))}
                  <h3>{t('Navigation and access', 'Navigation und Bedienung', '탐색 및 접근성')}</h3>
                  {select('nav', t('Navigation · desktop', 'Navigation · Desktop', '탐색 · 데스크톱'), 'top')}
                  {select('density', t('Density', 'Dichte', '밀도'), 'normal')}
                  {select('icons', t('Icon palette', 'Symbolfarben', '아이콘 색상'), 'color')}
                  {select('touch', t('Touch targets', 'Touch-Flächen', '터치 영역'), 'normal')}
                  {select('contrast', t('Contrast', 'Kontrast', '대비'), 'normal')}
                  {select('motion', t('Motion', 'Bewegung', '애니메이션'), 'normal')}
                  {select('hints', t('Shortcut hints', 'Tastaturhinweise', '단축키 안내'), 'normal')}
                  {select('simple', t('Simplified view', 'Vereinfachte Ansicht', '간단히 보기'), 'no')}
                </>
              )}
              {tab === 5 && (
                <>
                  {text('title', t('Page title', 'Seitentitel', '페이지 제목'))}
                  {text('greeting', t('Greeting', 'Begrüßung', '인사말'))}
                  {text('initials', t('Initials', 'Initialen', '이니셜'))}
                  {file('avatar', t('Profile picture · 10 MB', 'Profilbild · 10 MB', '프로필 사진 · 10 MB'))}
                  {draft.avatar && (
                    <button onClick={() => patch({ avatar: undefined })}>{dict.common.delete}</button>
                  )}
                  {text('message', t('Quote or message', 'Zitat oder Nachricht', '명언 또는 메시지'))}
                  {text('goal', t('Daily goal', 'Tagesziel', '오늘 목표'))}
                  {select('clock', t('Clock', 'Uhr', '시계'), '24')}
                  {select('date', t('Date', 'Datum', '날짜'), 'local')}
                  {slider('focus', t('Focus preset (min)', 'Fokusvorgabe (Min.)', '집중 시간 (분)'), 25)}
                  {select('start', dict.system.startSurfaceLabel)}
                  <label>
                    {t('Startup workspace', 'Start-Arbeitsbereich', '시작 작업 공간')}
                    <select
                      value={book.home || ''}
                      onChange={(e) => commit({ ...book, home: e.target.value })}
                    >
                      <option value="">{t('Last used', 'Zuletzt genutzt', '마지막 사용')}</option>
                      {workspaceOptions}
                    </select>
                  </label>
                </>
              )}
              {tab === 6 && (
                <>
                  <h3>{names[6]}</h3>
                  <label>
                    {t('Profile name', 'Profilname', '프로필 이름')}
                    <input maxLength={54} value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                  <button
                    disabled={!name.trim() || book.saved.some(([n]) => n === name.trim())}
                    onClick={() => {
                      commit({ ...book, saved: [...book.saved, [name.trim(), draft]] });
                      setName('');
                    }}
                  >
                    {t('Save a copy', 'Kopie speichern', '복사본 저장')}
                  </button>
                  {book.saved.map(([n, p]) => (
                    <div key={n} className="studio-pair">
                      <button onClick={() => apply(p)}>{n}</button>
                      <button
                        onClick={() => commit({ ...book, saved: book.saved.filter(([key]) => key !== n) })}
                      >
                        {dict.common.delete}
                      </button>
                    </div>
                  ))}
                  <p>
                    {t(
                      'Export includes your selected profile’s text and images.',
                      'Export enthält Texte und Bilder des Profils.',
                      '내보내기에 프로필 텍스트와 이미지가 포함됩니다.',
                    )}
                  </p>
                  <button onClick={() => exportProfile(draft)}>
                    {t('Export profile', 'Profil exportieren', '프로필 내보내기')}
                  </button>
                  {file('profile', t('Import profile', 'Profil importieren', '프로필 가져오기'))}
                </>
              )}
            </fieldset>
          </div>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button
              disabled={!history.length || busy}
              onClick={() => travel(false)}
            >
              <Undo2 size={15} />
              {t('Undo', 'Rückgängig', '실행 취소')}
            </button>
            <button disabled={!future.length || busy} onClick={() => travel(true)}>
              <Redo2 size={15} />
              {t('Redo', 'Wiederholen', '다시 실행')}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                const keys = [
                  'theme mode accent corners cards opacity day night',
                  'font size weight spacing scale',
                  'backdrop color image blur dim opacity',
                  device,
                  'launcher iconSize columns recommendations lock badges search nav density icons touch contrast motion hints simple',
                  'title greeting initials avatar message goal clock date focus start',
                  '',
                ][tab];
                const copy = { ...draft };
                if (tab === 6) apply({});
                else {
                  for (const key of keys.split(' ')) delete copy[key as keyof Profile];
                  apply(copy);
                }
              }}
            >
              <RotateCcw size={15} />
              {action}
            </button>
            <button className="studio-save" disabled={busy} onClick={save}>
              <Check size={16} />
              {t('Save', 'Speichern', '저장')}
            </button>
          </footer>
        </>
      )}
    </div>
  );
}
