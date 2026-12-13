import {
  ArrowUpRight,
  Download,
  ShieldCheck,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  ACCOUNT_STATE_DEFINITIONS,
  getAccountBoundaryInfo,
  getConnectionDescriptors,
} from '../adapters/accountAdapter';
import { useHub } from '../context/HubContext';
import { ACCOUNT_PORTAL_URL, ECOSYSTEM_NOTES, getPublicApps } from '../data/registry';
import { pickText } from '../i18n/translations';
import type { Locale, StartSurface, SystemTab, ThemeMode } from '../types/hub';
import { handleTabListKeyDown } from '../utils/useModalFocus';

export function SystemView() {
  const {
    state,
    route,
    locale,
    dict,
    isOnline,
    navigate,
    updatePreferences,
    updateHomeVisibility,
    clearHistory,
    exportBackupJson,
    importBackupJson,
    resetPreferences,
  } = useHub();

  const tab: SystemTab = route.systemTab;
  const accountInfo = getAccountBoundaryInfo(isOnline);
  const connections = getConnectionDescriptors(isOnline);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thiepn-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''));
      setImportError(res.ok ? null : res.error || 'Import failed.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Sub-navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E6ED] dark:border-[#242C3D]">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
            {tab === 'account'
              ? dict.system.accountTitle
              : tab === 'connections'
                ? dict.system.connectionsTitle
                : tab === 'settings'
                  ? dict.system.settingsTitle
                  : dict.system.aboutTitle}
          </h1>
          <p className="text-sm text-[#526071] dark:text-[#94A3B8]">
            {tab === 'account'
              ? dict.system.accountSubtitle
              : tab === 'connections'
                ? dict.system.connectionsSubtitle
                : tab === 'settings'
                  ? dict.system.settingsSubtitle
                  : dict.system.aboutSubtitle}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#F1F3F6] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] overflow-x-auto self-start"
          role="tablist"
          aria-label={dict.nav.system}
          onKeyDown={handleTabListKeyDown}
        >
          {(
            [
              { id: 'account', label: dict.system.account, path: '/account' },
              { id: 'connections', label: dict.system.connections, path: '/connections' },
              { id: 'settings', label: dict.system.settings, path: '/settings' },
              { id: 'about', label: dict.system.about, path: '/about' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => navigate(item.path)}
                className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#121620] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                    : 'text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= THIEPN ACCOUNT ================= */}
      {tab === 'account' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-[#526071] dark:text-[#94A3B8]">
                <span className="font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {isOnline ? dict.system.guestBadge : dict.system.offlineBadge}
                </span>
                <span aria-hidden="true">·</span>
                <span>{accountInfo.portalUrl}</span>
              </div>
              <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {dict.system.accountLocalSessionTitle}
              </h2>
              <p className="text-sm leading-relaxed text-[#526071] dark:text-[#94A3B8]">
                {dict.system.accountLocalSessionBody}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href="/home/settings/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium"
                >
                  <span>{({en:'Workspace & account sync',de:'Arbeitsbereich & Kontosynchronisierung',ko:'작업 공간 및 계정 동기화'})[locale]}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a className="text-sm underline" href={ACCOUNT_PORTAL_URL} rel="noreferrer">{dict.gateway.accountPortalLink}</a>
                <button
                  type="button"
                  onClick={() => navigate('/connections')}
                  className="px-4 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] cursor-pointer"
                >
                  {dict.system.connections}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 p-4 rounded-lg bg-[#F8F9FB] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3">
              <label
                htmlFor="local-display-name"
                className="block text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {dict.system.accountLocalNameLabel}
              </label>
              <input
                id="local-display-name"
                type="text"
                value={state.preferences.displayName}
                onChange={(e) => updatePreferences({ displayName: e.target.value })}
                placeholder={dict.system.accountLocalNamePlaceholder}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-sm text-[#111827] dark:text-[#F1F5F9]"
              />
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {dict.system.accountLocalNameHint}
              </p>
            </div>
          </div>

          {/* Transparent Account Lifecycle States */}
          <div className="rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.system.accountStateModelTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ACCOUNT_STATE_DEFINITIONS.map((def) => {
                const isCurrent = def.state === accountInfo.status;
                return (
                  <div
                    key={def.state}
                    className={`p-4 rounded-lg border ${
                      isCurrent
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 dark:border-[#60A5FA]'
                        : 'border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      <span>{pickText(def.label, locale)}</span>
                      {isCurrent && (
                        <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
                          {dict.system.accountCurrentTag}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#526071] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
                      {pickText(def.description, locale)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= CONNECTIONS ================= */}
      {tab === 'connections' && (
        <div className="space-y-4">
          {connections.map((conn) => (
            <article
              key={conn.id}
              className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    {conn.name}
                  </h2>
                  <p className="font-mono text-xs text-[#526071] dark:text-[#94A3B8]">
                    {conn.endpoint}
                  </p>
                </div>
                <div className="text-xs font-mono text-[#526071] dark:text-[#94A3B8]">
                  {conn.status === 'offline'
                    ? dict.system.offlineBadge
                    : conn.status === 'guest_boundary'
                      ? dict.system.connectionsGuestStatus
                      : dict.system.connectionsOptInStatus}
                </div>
              </div>

              <p className="text-sm text-[#526071] dark:text-[#94A3B8]">
                {pickText(conn.boundaryNote, locale)}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E6ED] dark:border-[#242C3D] text-xs">
                <div>
                  <div className="font-semibold text-[#111827] dark:text-[#F1F5F9] mb-1.5">
                    {dict.system.connectionsCapabilities}
                  </div>
                  <ul className="space-y-1 text-[#526071] dark:text-[#94A3B8]">
                    {conn.capabilities.map((cap, i) => (
                      <li key={i}>· {pickText(cap, locale)}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#111827] dark:text-[#F1F5F9] mb-1.5">
                    {dict.system.connectionsPermissions}
                  </div>
                  <p className="font-mono text-[#526071] dark:text-[#94A3B8]">
                    {conn.permissionsGranted.length > 0
                      ? conn.permissionsGranted.join(', ')
                      : dict.system.connectionsNoneGranted}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ================= SETTINGS ================= */}
      {tab === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Language & Appearance */}
            <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-5">
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {dict.system.languageLabel}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { code: 'en', label: 'English' },
                      { code: 'de', label: 'Deutsch' },
                      { code: 'ko', label: '한국어' },
                    ] as Array<{ code: Locale; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => updatePreferences({ locale: opt.code })}
                      aria-pressed={locale === opt.code}
                      className={`px-4 py-2 min-h-[40px] rounded-lg border text-xs font-medium cursor-pointer ${
                        locale === opt.code
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {dict.system.themeLabel}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { mode: 'light', label: dict.system.themeLight },
                      { mode: 'dark', label: dict.system.themeDark },
                      { mode: 'system', label: dict.system.themeSystem },
                    ] as Array<{ mode: ThemeMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.mode}
                      type="button"
                      onClick={() => updatePreferences({ theme: opt.mode })}
                      aria-pressed={state.preferences.theme === opt.mode}
                      className={`px-4 py-2 min-h-[40px] rounded-lg border text-xs font-medium cursor-pointer ${
                        state.preferences.theme === opt.mode
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D]">
                <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  {dict.system.startSurfaceLabel}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { value: 'gateway', label: dict.system.startGateway },
                      { value: 'today', label: dict.system.startToday },
                    ] as Array<{ value: StartSurface; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePreferences({ defaultStartSurface: opt.value })}
                      aria-pressed={state.preferences.defaultStartSurface === opt.value}
                      className={`px-4 py-2 min-h-[40px] rounded-lg border text-xs font-medium cursor-pointer ${
                        state.preferences.defaultStartSurface === opt.value
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'border-[#E2E6ED] dark:border-[#242C3D] text-[#111827] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Today Visibility & Accessibility */}
            <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                {dict.system.homeModulesLabel}
              </h2>
              <div className="space-y-2.5 text-sm">
                {(
                  [
                    { key: 'showQuickCapture', label: dict.modes.quickCaptureTitle },
                    { key: 'showPriorities', label: dict.modes.prioritiesTitle },
                    { key: 'showContinue', label: dict.modes.continueTitle },
                    { key: 'showQuickLaunch', label: dict.modes.quickLaunch },
                    { key: 'showWorkspaces', label: dict.modes.activeWorkspacesTitle },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-1.5 cursor-pointer"
                  >
                    <span className="text-[#111827] dark:text-[#E2E8F0]">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={state.preferences.homeVisibility[item.key]}
                      onChange={(e) => updateHomeVisibility({ [item.key]: e.target.checked })}
                      className="w-4 h-4 accent-[#1D4ED8]"
                    />
                  </label>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2.5 text-sm">
                <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                  <span className="text-[#111827] dark:text-[#E2E8F0]">{dict.system.recordHistoryLabel}</span>
                  <input
                    type="checkbox"
                    checked={state.preferences.recordHistory}
                    onChange={(e) => updatePreferences({ recordHistory: e.target.checked })}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                  <span className="text-[#111827] dark:text-[#E2E8F0]">{dict.system.reducedMotionLabel}</span>
                  <input
                    type="checkbox"
                    checked={state.preferences.reducedMotion}
                    onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                </label>
              </div>
            </section>
          </div>

          {/* Data Backup & Reset */}
          <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.system.privacyDataLabel}
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.system.exportBackup}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#1D4ED8]/50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.system.importBackup}</span>
              </button>

              <button
                type="button"
                onClick={clearHistory}
                className="px-4 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                {dict.modes.clearHistory}
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-4 py-2.5 rounded-lg border border-[#B91C1C]/40 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] cursor-pointer"
                >
                  {dict.system.resetPrefs}
                </button>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetPreferences();
                      setConfirmReset(false);
                    }}
                    className="px-4 py-2.5 rounded-lg bg-[#B91C1C] text-white text-xs font-medium cursor-pointer"
                  >
                    {dict.system.resetConfirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 text-xs text-[#526071] cursor-pointer"
                  >
                    {dict.common.cancel}
                  </button>
                </div>
              )}
            </div>
            {importError && (
              <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{importError}</p>
            )}
          </section>
        </div>
      )}

      {/* ================= ABOUT & STATUS ================= */}
      {tab === 'about' && (
        <div className="space-y-6">
          <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
                THIEPN Hub · V3.1 ({getPublicApps().length})
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#526071] dark:text-[#94A3B8]">
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>{dict.system.onlineBadge}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                    <span>{dict.system.offlineBadge}</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#526071] dark:text-[#94A3B8]">
              {dict.system.aboutArchitectureBody}
            </p>
            <div className="flex items-center gap-2 text-xs text-[#526071] dark:text-[#94A3B8]">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{dict.gateway.footerPrivacyNote}</span>
            </div>
          </section>

          {/* Honest Offline Truth Table */}
          <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.system.offlineTruthTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[#F8F9FB] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
                <div className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  {dict.system.offlineAvailableTitle}
                </div>
                <ul className="space-y-1 text-[#526071] dark:text-[#94A3B8]">
                  {dict.system.offlineAvailableItems.map((line, i) => (
                    <li key={i}>· {line}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-[#F8F9FB] dark:bg-[#181E2B] border border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
                <div className="font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  {dict.system.offlineRequiresNetTitle}
                </div>
                <ul className="space-y-1 text-[#526071] dark:text-[#94A3B8]">
                  {dict.system.offlineRequiresNetItems.map((line, i) => (
                    <li key={i}>· {line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Release Notes */}
          <section className="p-6 rounded-xl bg-white dark:bg-[#121620] border border-[#E2E6ED] dark:border-[#242C3D] space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {dict.gateway.updatesTitle}
            </h2>
            <div className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
              {ECOSYSTEM_NOTES.map((note) => (
                <div key={note.id} className="py-3 space-y-1">
                  <div className="font-mono text-xs text-[#526071] dark:text-[#94A3B8]">
                    {note.version} · {note.date}
                  </div>
                  <div className="text-sm font-medium text-[#111827] dark:text-[#F1F5F9]">
                    {pickText(note.title, locale)}
                  </div>
                  <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                    {pickText(note.summary, locale)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
