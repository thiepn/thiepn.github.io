import { validProfile, widgets, type Layout, type Profile } from './model';
import type { PortalModuleId } from '../types/hub';

export function preset(name: string, mobile = false): Layout {
  if (name === 'classic') return {};
  const sequence: Record<string, PortalModuleId[]> = {
    dashboard: ['weather', 'feeds', 'tasks'],
    productivity: ['tasks', 'calendar', 'workspaces'],
    research: ['feeds', 'workspaces', 'utilities'],
    command: ['utilities', 'tasks', 'weather'],
    minimal: [],
    launcher: [],
  };
  const main = sequence[name] ?? [];
  const order = [...new Set([...main, ...widgets])];
  return {
    preset: name,
    order,
    hidden: ['minimal', 'launcher'].includes(name) ? [...widgets] : [],
    wide: ['dashboard', 'research'].includes(name) ? ['feeds'] : [],
    cols: mobile ? 1 : ['command', 'dashboard'].includes(name) ? 3 : 2,
    width: name === 'minimal' ? 980 : name === 'command' ? 1560 : 1280,
    position: name === 'launcher' ? 'below' : 'top',
  };
}
export function readProfile(text: string): Profile {
  if (text.length > 310000) throw Error();
  const data = JSON.parse(text);
  if (data?.format !== 'thiepn-appearance-v1' || !validProfile(data.profile)) throw Error();
  return data.profile;
}
export function exportProfile(profile: Profile) {
  const blob = new Blob([JSON.stringify({ format: 'thiepn-appearance-v1', profile })], {
    type: 'application/json',
  });
  const el = document.createElement('a');
  const url = URL.createObjectURL(blob);
  el.href = url;
  el.download = 'thiepn-appearance.json';
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Re-encode supported raster images locally, discarding metadata and limiting storage use.
export async function thumbnail(file: File, avatar: boolean) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw Error();
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    for (const max of avatar ? [128, 80] : [1600, 1200, 900, 640]) {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.76);
      if (data.length <= (avatar ? 40000 : 260000)) return data;
    }
    throw Error();
  } finally {
    img.close();
  }
}
