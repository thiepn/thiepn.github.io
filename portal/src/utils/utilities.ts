import type { Locale } from '../types/hub';

/**
 * Safe recursive-descent mathematical expression evaluator (zero eval / Function).
 * Supports +, -, *, /, %, ^, parentheses, decimals, unary signs, pi, and e.
 */
type MathToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeMath(raw: string): MathToken[] | null {
  const input = raw.trim().replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  if (!input || input.length > 120) return null;

  const tokens: MathToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dots = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dots++;
        if (dots > 1) return null;
        numStr += input[i++];
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: 'num', value });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (input.slice(i, i + 2).toLowerCase() === 'pi') {
      tokens.push({ type: 'num', value: Math.PI });
      i += 2;
      continue;
    }
    if (ch.toLowerCase() === 'e') {
      tokens.push({ type: 'num', value: Math.E });
      i++;
      continue;
    }
    return null;
  }

  return tokens.length > 0 ? tokens : null;
}

export function evaluateMathExpression(expr: string): { ok: true; value: number; formatted: string } | { ok: false } {
  const tokens = tokenizeMath(expr);
  if (!tokens) return { ok: false };

  // Require at least one operator or constant/parenthesis when used for search preview,
  // while still supporting full expression evaluation cleanly.
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parsePower();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        consume();
        const right = parsePower();
        if (right === null) return null;
        if ((tok.value === '/' || tok.value === '%') && right === 0) return null;
        left = tok.value === '*' ? left * right : tok.value === '/' ? left / right : left % right;
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number | null {
    const base = parseUnary();
    if (base === null) return null;
    const tok = peek();
    if (tok?.type === 'op' && tok.value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number | null {
    const tok = peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const val = parseUnary();
      if (val === null) return null;
      return tok.value === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number | null {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (val === null) return null;
      const closing = consume();
      if (closing?.type !== 'rparen') return null;
      return val;
    }
    return null;
  }

  const value = parseExpression();
  if (value === null || pos !== tokens.length || !Number.isFinite(value)) {
    return { ok: false };
  }

  const rounded = Math.abs(value - Math.round(value)) < 1e-10 ? Math.round(value) : Number(value.toPrecision(10));
  const formatted = Number.isInteger(rounded)
    ? rounded.toLocaleString('en-US')
    : String(rounded);

  return { ok: true, value: rounded, formatted };
}

/**
 * Checks if a search string looks like an intentional calculation (has an operator).
 */
export function tryInlineCalculation(query: string): { expression: string; formatted: string; value: number } | null {
  const trimmed = query.trim();
  if (!/[+\-*/%^×÷]/.test(trimmed)) return null;
  if (!/\d/.test(trimmed)) return null;
  const res = evaluateMathExpression(trimmed);
  if (!res.ok) return null;
  return { expression: trimmed, formatted: res.formatted, value: res.value };
}

// --- Offline Exact Unit Conversions ---

export type UnitGroup = 'length' | 'weight' | 'temperature' | 'data' | 'speed';

export interface UnitDefinition {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

export const UNIT_GROUPS: Record<UnitGroup, readonly UnitDefinition[]> = {
  length: [
    { id: 'm', label: 'm', toBase: (v) => v, fromBase: (v) => v },
    { id: 'km', label: 'km', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    { id: 'cm', label: 'cm', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
    { id: 'mm', label: 'mm', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
    { id: 'mi', label: 'mi', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
    { id: 'ft', label: 'ft', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
    { id: 'in', label: 'in', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
  ],
  weight: [
    { id: 'kg', label: 'kg', toBase: (v) => v, fromBase: (v) => v },
    { id: 'g', label: 'g', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
    { id: 'lb', label: 'lb', toBase: (v) => v * 0.45359237, fromBase: (v) => v / 0.45359237 },
    { id: 'oz', label: 'oz', toBase: (v) => v * 0.028349523125, fromBase: (v) => v / 0.028349523125 },
  ],
  temperature: [
    { id: 'c', label: '°C', toBase: (v) => v, fromBase: (v) => v },
    { id: 'f', label: '°F', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
    { id: 'k', label: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
  ],
  data: [
    { id: 'b', label: 'B', toBase: (v) => v, fromBase: (v) => v },
    { id: 'kb', label: 'KB', toBase: (v) => v * 1024, fromBase: (v) => v / 1024 },
    { id: 'mb', label: 'MB', toBase: (v) => v * 1024 ** 2, fromBase: (v) => v / 1024 ** 2 },
    { id: 'gb', label: 'GB', toBase: (v) => v * 1024 ** 3, fromBase: (v) => v / 1024 ** 3 },
    { id: 'tb', label: 'TB', toBase: (v) => v * 1024 ** 4, fromBase: (v) => v / 1024 ** 4 },
  ],
  speed: [
    { id: 'kmh', label: 'km/h', toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
    { id: 'mph', label: 'mph', toBase: (v) => v * 0.44704, fromBase: (v) => v / 0.44704 },
    { id: 'ms', label: 'm/s', toBase: (v) => v, fromBase: (v) => v },
  ],
};

export function convertUnit(value: number, fromId: string, toId: string, group: UnitGroup): number | null {
  if (!Number.isFinite(value)) return null;
  const defs = UNIT_GROUPS[group];
  const from = defs.find((d) => d.id === fromId);
  const to = defs.find((d) => d.id === toId);
  if (!from || !to) return null;
  const base = from.toBase(value);
  const out = to.fromBase(base);
  return Number.isFinite(out) ? Number(out.toFixed(4)) : null;
}

// --- Date Calculations ---

export function calculateDateDifference(startIso: string, endIso: string): {
  days: number;
  weeks: number;
  remainingDays: number;
} | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(endIso)) {
    return null;
  }
  const s = new Date(`${startIso}T00:00:00Z`).getTime();
  const e = new Date(`${endIso}T00:00:00Z`).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e)) return null;
  const days = Math.round((e - s) / (24 * 60 * 60 * 1000));
  const absDays = Math.abs(days);
  return {
    days,
    weeks: Math.floor(absDays / 7),
    remainingDays: absDays % 7,
  };
}

export function addDaysToDate(startIso: string, offsetDays: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !Number.isFinite(offsetDays)) return null;
  const d = new Date(`${startIso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + Math.trunc(offsetDays));
  return d.toISOString().slice(0, 10);
}

// --- Text Utilities ---

export type TextTransformMode = 'upper' | 'lower' | 'title' | 'slug' | 'trim' | 'dedupe';

export function transformText(text: string, mode: TextTransformMode): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return text.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
    case 'slug':
      return text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
    case 'trim':
      return text
        .split('\n')
        .map((line) => line.trim().replace(/\s+/g, ' '))
        .filter((line, idx, arr) => line.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
        .join('\n')
        .trim();
    case 'dedupe': {
      const seen = new Set<string>();
      return text
        .split('\n')
        .filter((line) => {
          const key = line.trim();
          if (!key) return false;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .join('\n');
    }
  }
}

export function getTextStats(text: string): { words: number; chars: number; lines: number } {
  const trimmed = text.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    chars: text.length,
    lines: text ? text.split('\n').length : 0,
  };
}

// --- World Clocks ---

export const PRESET_WORLD_CLOCKS: ReadonlyArray<{ id: string; label: string; timeZone: string }> = [
  { id: 'clk-berlin', label: 'Berlin', timeZone: 'Europe/Berlin' },
  { id: 'clk-seoul', label: 'Seoul', timeZone: 'Asia/Seoul' },
  { id: 'clk-ny', label: 'New York', timeZone: 'America/New_York' },
  { id: 'clk-london', label: 'London', timeZone: 'Europe/London' },
  { id: 'clk-tokyo', label: 'Tokyo', timeZone: 'Asia/Tokyo' },
  { id: 'clk-sf', label: 'San Francisco', timeZone: 'America/Los_Angeles' },
  { id: 'clk-utc', label: 'UTC', timeZone: 'UTC' },
];

export function formatWorldClockTime(timeZone: string, now: Date, locale: Locale): { time: string; day: string } {
  const tag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';
  try {
    const time = new Intl.DateTimeFormat(tag, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(now);
    const day = new Intl.DateTimeFormat(tag, {
      weekday: 'short',
      timeZone,
    }).format(now);
    return { time, day };
  } catch {
    return { time: '--:--', day: '' };
  }
}
