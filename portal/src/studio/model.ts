import type { PortalModuleId, SearchProviderId } from '../types/hub';

export const widgets: PortalModuleId[] = ['weather', 'tasks', 'calendar', 'workspaces', 'utilities', 'feeds'];
export const themes = {
  classic: '#2563eb',
  graphite: '#475569',
  midnight: '#6366f1',
  forest: '#047857',
  lavender: '#8951ce',
  nordic: '#067992',
  paper: '#9a511c',
  oled: '#22aaff',
  glass: '#0e7490',
  mono: '#525252',
};
export const fonts = [
  'default',
  'system',
  'inter',
  'geist',
  'manrope',
  'nunito-sans',
  'ibm-plex-sans',
  'jetbrains-mono',
  'source-serif-4',
];
export const choices = {
  theme: Object.keys(themes),
  mode: ['inherit', 'light', 'dark', 'system', 'schedule'],
  font: fonts,
  size: ['90', '100', '110', '120'],
  weight: ['default', '500', '650', '800'],
  spacing: ['normal', 'airy', 'reading'],
  corners: ['default', 'square', 'soft', 'round'],
  cards: ['default', 'flat', 'outline', 'raised'],
  density: ['compact', 'normal', 'spacious'],
  icons: ['color', 'mono'],
  motion: ['normal', 'subtle', 'off'],
  contrast: ['normal', 'high'],
  touch: ['normal', 'large'],
  nav: ['top', 'side', 'auto'],
  hints: ['normal', 'hide'],
  backdrop: [
    'none',
    'solid',
    'gradient',
    'dots',
    'lines',
    'landscape',
    'dusk',
    'abstract',
    'daily',
    'upload',
  ],
  launcher: ['inherit', 'grid', 'tiles', 'list', 'icons'],
  iconSize: ['small', 'medium', 'large', 'adaptive'],
  columns: ['auto', '3', '4', '5', '6', '8'],
  clock: ['24', '12'],
  date: ['local', 'iso', 'long'],
  recommendations: ['auto', 'favorites', 'recent', 'frequent', 'off'],
  search: ['inherit', 'google', 'duckduckgo', 'bing', 'brave', 'ecosia', 'naver', 'perplexity', 'wikipedia'],
  start: ['inherit', '/', '/today', '/planner', '/focus', '/boards', '/workspaces', '/documents', '/apps'],
  lock: ['no', 'yes'],
  badges: ['no', 'yes'],
  simple: ['no', 'yes'],
};
export const layouts = [
  'classic',
  'minimal',
  'dashboard',
  'productivity',
  'launcher',
  'research',
  'command',
  'custom',
];
export const ranges = { blur: [0, 24], dim: [0, 85], opacity: [75, 100], focus: [5, 180], scale: [90, 120] };
export type Layout = {
  preset?: string;
  width?: number;
  cols?: number;
  position?: string;
  order?: PortalModuleId[];
  wide?: PortalModuleId[];
  hidden?: PortalModuleId[];
  closed?: PortalModuleId[];
};
export type Profile = Partial<Record<keyof typeof choices, string> & Record<keyof typeof ranges, number>> & {
  accent?: string;
  color?: string;
  image?: string;
  avatar?: string;
  greeting?: string;
  title?: string;
  message?: string;
  goal?: string;
  initials?: string;
  night?: string;
  day?: string;
  desktop?: Layout;
  mobile?: Layout;
};
export type Studio = {
  base: Profile;
  spaces: [string, Profile][];
  saved: [string, Profile][];
  home?: string;
};
export const blank = (): Studio => ({ base: {}, spaces: [], saved: [] });
const hex = /^#[0-9a-f]{6}$/i;
const validNumber = (n: unknown, min: number, max: number) =>
  Number.isInteger(n) && Number(n) >= min && Number(n) <= max;
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
function validLayout(value: unknown) {
  return (
    object(value) &&
    Object.entries(value).every(([k, v]) => {
      if (k === 'preset') return typeof v === 'string' && layouts.includes(v);
      if (k === 'width') return validNumber(v, 960, 1800);
      if (k === 'cols') return validNumber(v, 1, 3);
      if (k === 'position') return v === 'top' || v === 'below';
      return (
        ['order', 'hidden', 'closed', 'wide'].includes(k) &&
        Array.isArray(v) &&
        new Set(v).size === v.length &&
        v.every((id) => widgets.includes(id)) &&
        (k !== 'order' || v.length === widgets.length)
      );
    })
  );
}
export function validProfile(value: unknown): value is Profile {
  return (
    object(value) &&
    Object.entries(value).every(([k, v]) => {
      if (Object.hasOwn(choices, k))
        return typeof v === 'string' && choices[k as keyof typeof choices].includes(v);
      if (Object.hasOwn(ranges, k)) {
        const [a, b] = ranges[k as keyof typeof ranges];
        return validNumber(v, a, b);
      }
      if (k === 'desktop' || k === 'mobile') return validLayout(v);
      if (typeof v !== 'string') return false;
      if (k === 'accent' || k === 'color') return hex.test(v);
      if (k === 'day' || k === 'night') return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
      if (k === 'image' || k === 'avatar')
        return (
          v.length <= (k === 'avatar' ? 40000 : 260000) &&
          /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(v)
        );
      return (
        ['initials', 'title', 'message', 'goal', 'greeting'].includes(k) &&
        v.length <= (k === 'initials' ? 6 : 140)
      );
    })
  );
}
export function validStudio(value: unknown): value is Studio {
  if (
    !object(value) ||
    !validProfile(value.base) ||
    Object.keys(value).some((k) => !['base', 'spaces', 'saved', 'home'].includes(k))
  )
    return false;
  if (value.home !== undefined && typeof value.home !== 'string') return false;
  return (
    [value.spaces, value.saved].every(
      (list) =>
        Array.isArray(list) &&
        list.length <= 100 &&
        list.every(
          (pair) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            typeof pair[0] === 'string' &&
            pair[0].length <= 160 &&
            validProfile(pair[1]),
        ) &&
        new Set(list.map((pair) => pair[0])).size === list.length,
    ) && JSON.stringify(value).length <= 950000
  );
}
export function profileFor(studio?: Studio, id?: string | null) {
  return studio?.spaces.find(([key]) => key === id)?.[1] ?? studio?.base ?? {};
}
export function nightTime(time: string, day: string, night: string) {
  return night > day ? time >= night || time < day : time >= night && time < day;
}
export function luminance(color: string) {
  return color
    .slice(1)
    .match(/../g)!
    .reduce((sum, part, j) => {
      const c = parseInt(part, 16);
      return sum + [0.2126, 0.7152, 0.0722][j] * (c <= 10 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4);
    }, 0);
}
// Preserve hue as far as possible while meeting the requested contrast ratio.
export function ink(hex: string, dark: boolean) {
  const values = hex
    .slice(1)
    .match(/../g)!
    .map((part) => parseInt(part, 16));
  for (let i = 0; i <= 100; i++) {
    const rgb = values.map((v) => Math.round(v + ((dark ? 255 - v : -v) * i) / 100));
    const color = '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');
    const lum = luminance(color);
    if (dark ? lum >= 0.48 : lum <= 0.126) return color;
  }
  return dark ? '#ffffff' : '#000000';
}
export const provider = (p: Profile) =>
  p.search && p.search !== 'inherit' ? (p.search as SearchProviderId) : undefined;

// A direct change in the launcher should affect the same layer as its visible setting.
export function manualChange(studio: Studio | undefined, id: string | null, change: Profile) {
  if (!studio) return studio;
  const current = profileFor(studio, id);
  const next = { ...current };
  let changed = false;
  for (const key of ['mode', 'search', 'launcher', 'start'] as const) {
    if (change[key] && current[key] && current[key] !== 'inherit') {
      next[key] = change[key];
      changed = true;
    }
  }
  if (!changed) return studio;
  if (current === studio.base) return { ...studio, base: next };
  return { ...studio, spaces: studio.spaces.map(([k, v]): [string, Profile] => [k, k === id ? next : v]) };
}
