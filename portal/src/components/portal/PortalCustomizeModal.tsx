import { getAppById } from '../../data/registry';
import { STARTER_PRESETS } from '../../utils/presets';
import { Studio } from '../../studio/Studio';
import { Cue } from '../Cue';
import { suggestionLabel } from '../../utils/continuity';
import { ArrowDown, ArrowUp, Grid2x2, LayoutGrid, List, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useHub } from '../../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../../i18n/portalTranslations';
import type {
  OmniboxEnterBehavior,
  PortalDensityPreset,
  PortalLauncherView,
  SearchProviderId,
} from '../../types/hub';
import { SEARCH_PROVIDERS } from '../../utils/portalSearch';
import { useModalFocus } from '../../utils/useModalFocus';

interface PortalCustomizeModalProps {
  open: boolean;
  initialStudio?: boolean;
  onClose: () => void;
}

export function PortalCustomizeModal({ open, initialStudio = false, onClose }: PortalCustomizeModalProps) {
  const {
    locale,
    dict,
    portalPrefs,
    updatePortalPrefs,
    applyDensityPreset,
    togglePortalModule,
    movePortalModule,
    resetPortalPrefs,
  } = useHub();

  const [studio,setStudio] = useState(initialStudio);
  const pdict = PORTAL_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useModalFocus(open, onClose, closeBtnRef);

  if (!open) return null;

  if(studio)return <div role="dialog" aria-modal="true" aria-labelledby="portal-customize-title" className="studio-mask" onClick={onClose}>
    <div ref={dialogRef} tabIndex={-1} onClick={e=>e.stopPropagation()}>
      <Studio close={onClose} back={()=>setStudio(false)} />
    </div>
  </div>;

  const activePreset: PortalDensityPreset = portalPrefs.densityPreset ?? 'balanced';
  const activeLauncherView: PortalLauncherView = portalPrefs.launcherView ?? 'grid';
  const activeEnterBehavior: OmniboxEnterBehavior = portalPrefs.omniboxEnterBehavior ?? 'smart';

  const densityOptions: Array<{ id: PortalDensityPreset; title: string; desc: string }> = [
    {
      id: 'focus',
      title: ct.customize.densityPresets.focus.label,
      desc: ct.customize.densityPresets.focus.hint,
    },
    {
      id: 'balanced',
      title: ct.customize.densityPresets.balanced.label,
      desc: ct.customize.densityPresets.balanced.hint,
    },
    {
      id: 'command',
      title: ct.customize.densityPresets.command.label,
      desc: ct.customize.densityPresets.command.hint,
    },
  ];

  const viewIcons = {grid: Grid2x2, tiles: LayoutGrid, list: List};
  const launcherViewOptions: Array<{ id: PortalLauncherView; label: string }> = [
    { id: 'grid', label: ct.launchpad.viewGrid },
    { id: 'tiles', label: ct.launchpad.viewTiles },
    { id: 'list', label: ct.launchpad.viewList },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-customize-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
            <div>
              <h2
                id="portal-customize-title"
                className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {pdict.customizeTitle}
              </h2>
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {pdict.customizeSubtitle}
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={dict.nav.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <button className="studio-open" onClick={()=>setStudio(true)}>
            <SlidersHorizontal size={19} aria-hidden="true" />
            <span>THIEPN Studio<small>{{en:'Themes, layouts, wallpapers and profiles',de:'Designs, Layouts, Hintergründe und Profile',ko:'테마, 레이아웃, 배경 및 프로필'}[locale]}</small></span>
            <span aria-hidden="true">→</span>
          </button>
          <FavoriteOrder />
          {/* Density Presets (Focus | Balanced | Command) */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {ct.customize.densityHeading}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {densityOptions.map((opt) => {
                const selected = activePreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => applyDensityPreset(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E293B]'
                        : 'border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] hover:border-[#2563EB]/60'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        selected
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-[#111827] dark:text-[#F1F5F9]'
                      }`}
                    >
                      <Cue name={opt.id === 'balanced' ? 'desk' : opt.id} />{opt.title}
                    </div>
                    <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] mt-0.5 leading-snug">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Search Engine & Launchpad View */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="customize-search-provider"
                className="block text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {pdict.customizeSearchHeading}
              </label>
              <select
                id="customize-search-provider"
                value={portalPrefs.searchProvider}
                onChange={(e) =>
                  updatePortalPrefs({ searchProvider: e.target.value as SearchProviderId })
                }
                className="w-full px-3 py-2 min-h-[38px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
              >
                {SEARCH_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {ct.customize.launcherViewHeading}
              </div>
              <div className="flex p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D]">
                {launcherViewOptions.map((opt) => {
                  const Icon = viewIcons[opt.id];
                  return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={activeLauncherView === opt.id}
                    onClick={() => updatePortalPrefs({ launcherView: opt.id })}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      activeLauncherView === opt.id
                        ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                        : 'text-[#526071] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Icon className="inline mr-1" size={15} aria-hidden="true" />{opt.label}
                  </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Omnibox Enter Behavior */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {ct.omnibox.enterBehaviorLabel}
            </div>
            <div className="flex p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D]">
              <button
                type="button"
                aria-pressed={activeEnterBehavior === 'smart'}
                onClick={() => updatePortalPrefs({ omniboxEnterBehavior: 'smart' })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  activeEnterBehavior === 'smart'
                    ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                    : 'text-[#526071] dark:text-[#94A3B8]'
                }`}
              >
                {ct.omnibox.enterModeSmart}
              </button>
              <button
                type="button"
                aria-pressed={activeEnterBehavior === 'web'}
                onClick={() => updatePortalPrefs({ omniboxEnterBehavior: 'web' })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  activeEnterBehavior === 'web'
                    ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                    : 'text-[#526071] dark:text-[#94A3B8]'
                }`}
              >
                {ct.omnibox.enterModeWeb}
              </button>
            </div>
            <p className="text-[11px] text-[#526071] dark:text-[#94A3B8] leading-snug">
              {activeEnterBehavior === 'web'
                ? ct.omnibox.enterModeWebHint
                : ct.omnibox.enterModeSmartHint}
            </p>
          </div>

          {/* Link Open Behavior & Temp Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {pdict.customizeLinkBehavior}
              </div>
              <div className="flex p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D]">
                <button
                  type="button"
                  onClick={() => updatePortalPrefs({ openLinksInNewTab: true })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    portalPrefs.openLinksInNewTab
                      ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8]'
                  }`}
                >
                  {pdict.customizeOpenNewTab}
                </button>
                <button
                  type="button"
                  onClick={() => updatePortalPrefs({ openLinksInNewTab: false })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    !portalPrefs.openLinksInNewTab
                      ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8]'
                  }`}
                >
                  {pdict.customizeOpenSameTab}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {pdict.customizeTempUnit}
              </div>
              <div className="flex p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D]">
                <button
                  type="button"
                  onClick={() => updatePortalPrefs({ temperatureUnit: 'c' })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    portalPrefs.temperatureUnit === 'c'
                      ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8]'
                  }`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => updatePortalPrefs({ temperatureUnit: 'f' })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    portalPrefs.temperatureUnit === 'f'
                      ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-[#526071] dark:text-[#94A3B8]'
                  }`}
                >
                  °F
                </button>
              </div>
            </div>
          </div>

          {/* Start-Page Behavior Toggles */}
          <div className="rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
            <label className="px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {ct.customize.newsCompactLabel}
              </span>
              <input
                type="checkbox"
                checked={portalPrefs.newsCompact !== false}
                onChange={(e) => updatePortalPrefs({ newsCompact: e.target.checked })}
                className="w-4 h-4 rounded accent-[#1D4ED8] cursor-pointer"
              />
            </label>
            <label className="px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {ct.customize.autoFocusLabel}
              </span>
              <input
                type="checkbox"
                checked={Boolean(portalPrefs.autoFocusOmnibox)}
                onChange={(e) => updatePortalPrefs({ autoFocusOmnibox: e.target.checked })}
                className="w-4 h-4 rounded accent-[#1D4ED8] cursor-pointer"
              />
            </label>
            <label className="px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {ct.customize.continueStripLabel}
              </span>
              <input
                type="checkbox"
                checked={portalPrefs.showContinueStrip !== false}
                onChange={(e) => updatePortalPrefs({ showContinueStrip: e.target.checked })}
                className="w-4 h-4 rounded accent-[#1D4ED8] cursor-pointer"
              />
            </label>
            <label className="px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {suggestionLabel(locale)}
              </span>
              <input
                type="checkbox"
                checked={portalPrefs.suggestApps !== false}
                onChange={(e) => updatePortalPrefs({ suggestApps: e.target.checked })}
                className="w-4 h-4 rounded accent-[#1D4ED8] cursor-pointer"
              />
            </label>
          </div>

          {/* Toggle & Reorder Live Homepage Modules */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {pdict.customizeModulesHeading}
            </div>
            <div className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D]">
              {portalPrefs.moduleOrder.map((modId, idx) => {
                const enabled = portalPrefs.enabledModules[modId] ?? true;
                const label = ct.customize.moduleLabels[modId] ?? pdict.modules[modId];
                return (
                  <div
                    key={modId}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#121620]"
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => togglePortalModule(modId)}
                        className="w-4 h-4 rounded accent-[#1D4ED8] cursor-pointer"
                      />
                      <span className="text-sm text-[#111827] dark:text-[#F1F5F9] truncate">
                        <Cue name={modId} />{label}
                      </span>
                    </label>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePortalModule(modId, 'up')}
                        aria-label={`${pdict.customizeMoveUp} ${label}`}
                        className="w-7 h-7 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] inline-flex items-center justify-center text-[#526071] disabled:opacity-30 hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer disabled:cursor-default"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === portalPrefs.moduleOrder.length - 1}
                        onClick={() => movePortalModule(modId, 'down')}
                        aria-label={`${pdict.customizeMoveDown} ${label}`}
                        className="w-7 h-7 rounded-md border border-[#E2E6ED] dark:border-[#242C3D] inline-flex items-center justify-center text-[#526071] disabled:opacity-30 hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer disabled:cursor-default"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetPortalPrefs}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{pdict.customizeReset}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium cursor-pointer"
          >
            {dict.nav.close}
          </button>
        </div>
      </div>
    </div>
  );
}

function FavoriteOrder() {
  const { state, profile, portalPrefs, locale, reorderPinnedAppsById, reorderPinnedSitesById } = useHub();
  const [announcement, announce] = useState('');
  if (portalPrefs.activeContextId || profile.lock === 'yes') return null;
  const t = (en: string, de: string, ko: string) => ({ en, de, ko })[locale];
  const ids = state.pinnedAppIds.length ? state.pinnedAppIds
    : STARTER_PRESETS[portalPrefs.starterPreset ?? 'general'].pinnedAppIds;
  const apps = ids.flatMap(id => getAppById(id) ?? []);
  const favorites = state.externalSites.filter(site => site.pinned || site.favorite);
  const sites = favorites.length ? favorites : state.externalSites;
  if (apps.length < 2 && sites.length < 2) return null;

  function group(title: string, items: { id: string; name: string }[], move: (from: string, to: string) => void) {
    if (items.length < 2) return null;
    return <section className="mt-3">
      <h3 className="font-semibold">{title}</h3>
      <ol>{items.map(({ id, name }, index) => (
        <li key={id} className="flex items-center gap-2">
          <span className="tabular-nums">{index + 1}.</span>
          <span className="flex-1 truncate">{name}</span>
          {[-1, 1].map(delta => {
            const target = items[index + delta];
            const Icon = delta < 0 ? ArrowUp : ArrowDown;
            const label = delta < 0 ? t('Move up', 'Nach oben', '위로') : t('Move down', 'Nach unten', '아래로');
            return <button key={delta} type="button" aria-label={label + ' · ' + name}
              aria-disabled={!target} className="size-11 rounded-lg grid place-items-center aria-disabled:opacity-30 hover:bg-slate-400/15"
              onClick={event => {
                if (!target) return;
                const button = event.currentTarget;
                move(id, target.id);
                announce(name + ' · ' + (index + delta + 1) + ' / ' + items.length);
                requestAnimationFrame(() => button.focus());
              }}><Icon size={17} aria-hidden="true" /></button>;
          })}
        </li>
      ))}</ol>
    </section>;
  }
  return <details className="text-sm">
    <summary className="cursor-pointer font-semibold py-2">{t('Arrange favorites', 'Favoriten sortieren', '즐겨찾기 순서 변경')}</summary>
    <div role="status" className="sr-only">{announcement}</div>
    {group(t('Websites', 'Webseiten', '웹사이트'), sites, reorderPinnedSitesById)}
    {group(t('Apps', 'Apps', '앱'), apps, reorderPinnedAppsById)}
  </details>;
}
