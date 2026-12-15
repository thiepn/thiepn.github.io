import { Cue } from './Cue';
import {
  Check,
  Compass,
  Download,
  Keyboard,
  Monitor,
  Moon,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useHub } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import type { Locale, PortalAtmosphereId, PrimarySection, ThemeMode } from '../types/hub';
import { AppSwitcherPopover } from './AppSwitcherPopover';

export function TopBar() {
  const {
    state,
    route,
    locale,
    dict,
    portalPrefs,
    setAtmosphere,
    navigate,
    setCommandOpen,
    setCustomizeDrawerOpen,
    setStartPageModalOpen,
    setShortcutsModalOpen,
    exportBackupJson,
    markBackupTimestamp,
    showToast,
    updatePreferences,
  } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const [popoverOpen, setPopoverOpen] = useState(false);
  const desktopPopoverRef = useRef<HTMLDivElement>(null);
  const mobilePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!popoverOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopPopoverRef.current?.contains(target);
      const inMobile = mobilePopoverRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setPopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [popoverOpen]);

  const lensItems: Array<{
    key: string;
    label: string;
    path: string;
    matches: (section: PrimarySection) => boolean;
  }> = [
    {
      key: 'portal',
      label: pt.lenses.portal,
      path: '/',
      matches: (s) => s === 'gateway',
    },
    {
      key: 'boards',
      label: pt.lenses.boards,
      path: '/boards',
      matches: (s) => s === 'boards',
    },
    {
      key: 'desk',
      label: pt.lenses.desk,
      path: '/today',
      matches: (s) => s === 'workspace' || s === 'organize',
    },
    {
      key: 'suite',
      label: pt.lenses.suite,
      path: '/apps',
      matches: (s) => s === 'directory',
    },
  ];

  const renderPopover = () => {
    if (!popoverOpen) return null;
    const themes: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
      { id: 'light', label: dict.system.themeLight, icon: <Sun className="w-3.5 h-3.5" aria-hidden="true" /> },
      { id: 'dark', label: dict.system.themeDark, icon: <Moon className="w-3.5 h-3.5" aria-hidden="true" /> },
      { id: 'system', label: dict.system.themeSystem, icon: <Monitor className="w-3.5 h-3.5" aria-hidden="true" /> },
    ];
    const locales: Array<{ id: Locale; label: string }> = [
      { id: 'en', label: 'EN' },
      { id: 'de', label: 'DE' },
      { id: 'ko', label: '한국어' },
    ];

    return (
      <div
        role="menu"
        aria-label={pt.ultimate.prefsPopoverTitle}
        className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] shadow-xl p-3.5 space-y-3.5"
      >
        <button type="button" className="w-full text-left px-2.5 py-2 rounded-lg text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] cursor-pointer" onClick={() => {
          setPopoverOpen(false);
          navigate('/account');
        }}>{dict.system.account} →</button>
        {/* Theme selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
            {pt.ultimate.themeLabel}
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F9FC] dark:bg-[#0D1117] border border-[#E2E6ED] dark:border-[#262F3D]">
            {themes.map((t) => {
              const active = state.preferences.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updatePreferences({ theme: t.id })}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#161B22] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {t.icon}
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Atmosphere selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
            {pt.ultimate.atmosphereLabel}
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F7F9FC] dark:bg-[#0D1117] border border-[#E2E6ED] dark:border-[#262F3D]">
            {(
              [
                ['nordic', pt.ultimate.atmosphereNordic],
                ['paper', pt.ultimate.atmospherePaper],
                ['scenic', pt.ultimate.atmosphereScenic],
                ['dusk', pt.ultimate.atmosphereDusk],
              ] as Array<[PortalAtmosphereId, string]>
            ).map(([id, label]) => {
              const active = (portalPrefs.atmosphere ?? 'nordic') === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAtmosphere(id)}
                  className={`py-1.5 px-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-white dark:bg-[#161B22] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Language selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
            {pt.ultimate.languageLabel}
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F7F9FC] dark:bg-[#0D1117] border border-[#E2E6ED] dark:border-[#262F3D]">
            {locales.map((l) => {
              const active = locale === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => updatePreferences({ locale: l.id })}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#161B22] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {active && <Check className="w-3 h-3" aria-hidden="true" />}
                  <span>{l.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Links */}
        <div className="pt-2.5 border-t border-[#E2E6ED] dark:border-[#262F3D] space-y-1">
          <button
            type="button"
            onClick={() => {
              setPopoverOpen(false);
              setCustomizeDrawerOpen(true);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>{pt.ultimate.portalLayoutLink}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPopoverOpen(false);
              setStartPageModalOpen(true);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330] cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>{ct.startPage.modalTitle}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const json = exportBackupJson();
              const blob = new Blob([json], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `thiepn-portal-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              markBackupTimestamp();
              setPopoverOpen(false);
              showToast(ct.transfer.backupExportedToast);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>{ct.transfer.quickExportBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPopoverOpen(false);
              setShortcutsModalOpen(true);
            }}
            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <Keyboard className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
              <span>{ct.shortcuts.buttonLabel}</span>
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#E2E6ED] dark:border-[#262F3D] text-[#64748B]">
              ?
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => {
              setPopoverOpen(false);
              navigate('/settings');
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F7F9FC] dark:hover:bg-[#1C2330] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>{pt.ultimate.accountSettingsLink}</span>
          </button>
          <a href="/?desk" className="block px-2.5 py-2 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:underline">
            {{en:'Account workspace',de:'Konto-Arbeitsbereich',ko:'계정 작업 공간'}[locale]} →
          </a>
        </div>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 bg-[var(--hub-bg)]/95 backdrop-blur-sm border-b border-[var(--hub-border)]">
      {/* Desktop 3-zone minimal header */}
      <div className="hidden md:flex max-w-[1280px] mx-auto px-3 lg:px-6 h-14 items-center justify-between gap-2">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          THIEPN
        </a>

        {/* Zone 2: 4 Focused Lenses */}
        <nav
          aria-label={ct.launchpad.navPrimaryLabel}
          className="hub-lenses flex items-center gap-2 text-sm font-medium"
        >
          {lensItems.map((item) => {
            const active = item.matches(route.section);
            return (
              <a
                key={item.key}
                href={item.path === '/apps' ? '/portal/apps/' : item.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Cue name={item.key} />{item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[10px] h-[2px] bg-[#2563EB] dark:bg-[#3B82F6]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Compact Omnibox trigger (on non-portal lenses) + 9-dot App Switcher + Preferences popover */}
        <div className="flex items-center gap-2 shrink-0" ref={desktopPopoverRef}>
          {route.section !== 'gateway' && (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label={`${dict.nav.command} (Ctrl+K)`}
              className="inline-flex items-center gap-2 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#2563EB]/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <kbd className="font-mono text-[11px]">/</kbd>
            </button>
          )}

          <AppSwitcherPopover />

          <div className="relative">
            <button
              type="button"
              onClick={() => setPopoverOpen((prev) => !prev)}
              aria-expanded={popoverOpen}
              aria-haspopup="menu"
              aria-label={pt.ultimate.prefsPopoverTitle}
              className="inline-flex items-center gap-2 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#2563EB]/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
              <span className="font-mono uppercase text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {locale}
              </span>
            </button>
            {renderPopover()}
          </div>
        </div>
      </div>

      {/* Mobile 56px Sticky Omnibox Bar */}
      <div className="md:hidden h-14 px-3 flex items-center gap-2" ref={mobilePopoverRef}>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-display text-base font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap shrink-0 px-1"
        >
          THIEPN
        </a>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label={pt.ultimate.omniboxMobilePlaceholder}
          className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] flex items-center gap-2 text-left text-xs text-[#64748B] dark:text-[#94A3B8] cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
          <span className="truncate">{pt.ultimate.omniboxMobilePlaceholder}</span>
        </button>

        <AppSwitcherPopover compact />

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setPopoverOpen((prev) => !prev)}
            aria-expanded={popoverOpen}
            aria-haspopup="menu"
            aria-label={pt.ultimate.prefsPopoverTitle}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#E2E6ED] dark:border-[#262F3D] bg-white dark:bg-[#161B22] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
          {renderPopover()}
        </div>
      </div>
    </header>
  );
}
