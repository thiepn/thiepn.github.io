import { useLayoutEffect, useState } from 'react';
import { choices, ink, nightTime, themes, type Profile } from './model';
import scenic from '../assets/images/masthead_horizon_scenic_1796907372715.jpg';
import dusk from '../assets/images/masthead_dusk_horizon_1796907372973.jpg';

export function useStudio(p: Profile, fallback: string) {
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 767px)').matches);
  useLayoutEffect(() => {
    const mq = matchMedia('(max-width: 767px)');
    const resize = () => setMobile(mq.matches);
    mq.addEventListener('change', resize);
    return () => mq.removeEventListener('change', resize);
  }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const properties: Record<string, string> = {};
    const theme = p.theme as keyof typeof themes;
    const accent = p.accent || themes[theme];
    if (accent) {
      properties['--light-ink'] = ink(accent, false);
      properties['--dark-ink'] = ink(accent, true);
      properties['--tint'] = accent;
    }
    const attrs = Object.keys(choices) as (keyof typeof choices)[];
    for (const key of attrs) if (p[key]) root.dataset[key] = p[key];
    if (p.font && p.font !== 'default') {
      const face = p.font === 'system' ? 'system-ui' : p.font;
      properties['--font-sans'] = properties['--font-display'] = face + ', system-ui, sans-serif';
    }
    if (p.scale || p.size) properties['font-size'] = (Number(p.size || 100) * (p.scale || 100)) / 100 + '%';
    properties['--wall-color'] = p.color || '#9db8d9';
    properties['--wall-blur'] = (p.blur ?? 0) + 'px';
    properties['--veil'] = (p.dim ?? 25) + '%';
    properties['--panel-alpha'] = (p.opacity ?? (theme === 'glass' ? 84 : 100)) + '%';
    if (p.columns && p.columns !== 'auto') properties['--tiles'] = p.columns;
    const refresh = () => {
      const now = new Date();
      const mode =
        p.mode && p.mode !== 'inherit'
          ? p.mode
          : theme === 'oled' || theme === 'midnight'
            ? 'dark'
            : fallback;
      const t = now.toTimeString().slice(0, 5);
      const dark =
        mode === 'schedule'
          ? nightTime(t, p.day || '07:00', p.night || '19:00')
          : mode === 'system'
            ? mq.matches
            : mode === 'dark';
      root.classList.toggle('dark', dark);
      const bg =
        p.backdrop === 'daily'
          ? ['landscape', 'abstract', 'dusk', 'gradient', 'dots'][
              Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000) % 5
            ]
          : p.backdrop;
      if (bg) root.dataset.backdrop = bg;
      const image =
        bg === 'upload' ? p.image : bg === 'landscape' ? scenic : bg === 'dusk' ? dusk : undefined;
      root.style.setProperty('--wall-image', image ? 'url("' + image + '")' : 'none');
    };
    for (const [k, v] of Object.entries(properties)) root.style.setProperty(k, v);
    refresh();
    mq.addEventListener('change', refresh);
    const timer = p.mode === 'schedule' || p.backdrop === 'daily' ? setInterval(refresh, 30000) : undefined;
    return () => {
      clearInterval(timer);
      mq.removeEventListener('change', refresh);
      for (const key of attrs) delete root.dataset[key];
      for (const k of Object.keys(properties)) root.style.removeProperty(k);
      root.style.removeProperty('--wall-image');
    };
  }, [p, fallback]);
  const layout = mobile ? p.mobile : p.desktop;
  useLayoutEffect(() => {
    if (layout?.preset) document.documentElement.dataset.layout = layout.preset;
    return () => {
      delete document.documentElement.dataset.layout;
    };
  }, [layout?.preset]);
  return layout;
}
