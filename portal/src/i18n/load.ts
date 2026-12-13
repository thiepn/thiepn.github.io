import { PORTAL_TRANSLATIONS } from './portalTranslations';
import { TRANSLATIONS } from './translations';
import { PRODUCTIVITY_TRANSLATIONS } from './productivityTranslations';
import { CONVERGENCE_TRANSLATIONS } from './convergenceTranslations';
import type { Locale } from '../types/hub';

const loaders = {en:()=>import('./en'), de:()=>import('./de'), ko:()=>import('./ko')};
export async function loadLocale(locale: Locale) {
  if (TRANSLATIONS[locale]) return;
  const pack = await loaders[locale]();
  PORTAL_TRANSLATIONS[locale] = pack.PORTAL_TRANSLATIONS;
  TRANSLATIONS[locale] = pack.TRANSLATIONS;
  PRODUCTIVITY_TRANSLATIONS[locale] = pack.PRODUCTIVITY_TRANSLATIONS;
  CONVERGENCE_TRANSLATIONS[locale] = pack.CONVERGENCE_TRANSLATIONS;
}
