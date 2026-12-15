/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WifiOff, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef } from 'react';
const AddSiteModal = lazy(() => import('./components/AddSiteModal').then(module => ({default: module.AddSiteModal})));
const AppDetailDrawer = lazy(() => import('./components/AppDetailDrawer').then(module => ({default: module.AppDetailDrawer})));
const BoardsView = lazy(() => import('./components/BoardsView').then(module => ({default: module.BoardsView})));
const DirectoryView = lazy(() => import('./components/DirectoryView').then(module => ({default: module.DirectoryView})));
import { GatewayView } from './components/GatewayView';
const KeyboardShortcutsModal = lazy(() => import('./components/KeyboardShortcutsModal').then(module => ({default: module.KeyboardShortcutsModal})));
import { MobileBottomNav } from './components/MobileBottomNav';
const PortalCustomizeModal = lazy(() => import('./components/portal/PortalCustomizeModal').then(module => ({default: module.PortalCustomizeModal})));
const StartPageSetupModal = lazy(() => import('./components/StartPageSetupModal').then(module => ({default: module.StartPageSetupModal})));
const SystemView = lazy(() => import('./components/SystemView').then(module => ({default: module.SystemView})));
import { TopBar } from './components/TopBar';
const TransferConfirmModal = lazy(() => import('./components/TransferConfirmModal').then(module => ({default: module.TransferConfirmModal})));
import { UnifiedOmnibox } from './components/UnifiedOmnibox';
const UtilitiesDrawer = lazy(() => import('./components/UtilitiesDrawer').then(module => ({default: module.UtilitiesDrawer})));
const WorkbenchView = lazy(() => import('./components/WorkbenchView').then(module => ({default: module.WorkbenchView})));
import { HubProvider, useHub } from './context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from './i18n/convergenceTranslations';
import { parseStartPageParams } from './utils/rssProxyGuard';


function isEditableElement(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName?.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    el.isContentEditable
  );
}

function HubShell() {
  const {
    route,
    locale,
    dict,
    isOnline,
    storageWarning,
    hasSyncConflict,
    acceptExternalSync,
    keepLocalSync,
    toast,
    dismissToast,
    showToast,
    navigate,
    siteModal,
    openSiteModal,
    closeSiteModal,
    customizeDrawerOpen,
    setCustomizeDrawerOpen,
    startPageModalOpen,
    setStartPageModalOpen,
    shortcutsModalOpen,
    setShortcutsModalOpen,
    pendingTransfer,
    setPendingTransfer,
    commandOpen,
    utilitiesDrawerTab,
    inspectedAppId,
    setInitialOmniboxQuery,
    setCommandOpen,
  } = useHub();

  // 1. Handle ?q=... (OpenSearch) and ?clip_url=... (Bookmarklet)
  const handledStartParamsRef = useRef(false);
  useEffect(() => {
    if (handledStartParamsRef.current || typeof window === 'undefined') return;
    handledStartParamsRef.current = true;
    if (!window.location.search) return;

    const parsed = parseStartPageParams(window.location.search);
    if (!parsed.query && !parsed.clip) return;

    if (parsed.query) {
      setInitialOmniboxQuery(parsed.query);
      setCommandOpen(true);
    } else if (parsed.clip) {
      openSiteModal({
        prefill: {
          name: parsed.clip.title,
          url: parsed.clip.url,
          notice: CONVERGENCE_TRANSLATIONS[locale].startPage.clipConfirmNotice,
        },
      });
    }

    try {
      window.history.replaceState({}, '', window.location.pathname || '/');
    } catch {
      // Ignore history restriction in sandboxed iframe
    }
  }, [locale, openSiteModal, setCommandOpen, setInitialOmniboxQuery]);

  // 2. Handle #transfer=... local-only portable device transfer links (strict validation + explicit confirmation)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const processTransferHash = async () => {
      const hash = window.location.hash;
      if (!hash || !hash.includes('transfer=')) return;
      const transfer = await import('./utils/transfer').catch(()=>null);
      if (!transfer || location.hash !== hash) return;
      const result = transfer.decodeAndValidateTransferCode(hash);
      try {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname || '/'}${window.location.search || ''}`
        );
      } catch {
        // Ignore history restriction in sandboxed iframe
      }
      if (result.ok) {
        setPendingTransfer(result.payload);
      } else {
        showToast(CONVERGENCE_TRANSLATIONS[locale].transfer.invalidCodeError);
      }
    };

    processTransferHash();
    window.addEventListener('hashchange', processTransferHash);
    return () => window.removeEventListener('hashchange', processTransferHash);
  }, [locale, setPendingTransfer, showToast]);

  // 3. Global Desktop Keyboard Shortcuts (g + p/b/d/s chords, n = Add Site, ? = Cheat Sheet)
  const chordPrefixRef = useRef<{ key: string; ts: number } | null>(null);
  useEffect(() => {
    const anyModalOpen =
      commandOpen ||
      siteModal.open ||
      customizeDrawerOpen ||
      startPageModalOpen ||
      shortcutsModalOpen ||
      Boolean(utilitiesDrawerTab) ||
      Boolean(pendingTransfer) ||
      Boolean(inspectedAppId);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      // '?' toggles Shortcuts Cheat Sheet (even if already open)
      if (e.key === '?') {
        if (!anyModalOpen || shortcutsModalOpen) {
          e.preventDefault();
          setShortcutsModalOpen(!shortcutsModalOpen);
        }
        return;
      }

      if (anyModalOpen) return;

      const lower = e.key.toLowerCase();
      const now = Date.now();
      const prev = chordPrefixRef.current;

      if (prev && prev.key === 'g' && now - prev.ts <= 800) {
        chordPrefixRef.current = null;
        if (lower === 'p') {
          e.preventDefault();
          navigate('/');
          return;
        }
        if (lower === 'b') {
          e.preventDefault();
          navigate('/boards');
          return;
        }
        if (lower === 'd') {
          e.preventDefault();
          navigate('/today');
          return;
        }
        if (lower === 's') {
          e.preventDefault();
          navigate('/apps');
          return;
        }
      }

      if (lower === 'g') {
        chordPrefixRef.current = { key: 'g', ts: now };
        return;
      }

      chordPrefixRef.current = null;

      if (lower === 'n') {
        e.preventDefault();
        openSiteModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commandOpen,
    siteModal.open,
    customizeDrawerOpen,
    startPageModalOpen,
    shortcutsModalOpen,
    utilitiesDrawerTab,
    pendingTransfer,
    inspectedAppId,
    navigate,
    openSiteModal,
    setShortcutsModalOpen,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--hub-bg)] text-[var(--hub-fg)]">
      <a
        href="#hub-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#2563EB] focus:text-white focus:text-xs"
      >
        {dict.hub.skipToMain}
      </a>

      <TopBar />

      {!isOnline && (
        <div
          role="status"
          className="bg-[#FEF3C7] dark:bg-[#451A03] border-b border-[#F59E0B]/30 px-4 py-2 text-xs text-[#92400E] dark:text-[#FDE68A]"
        >
          <div className="max-w-[1280px] mx-auto flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{dict.common.offlineBanner}</span>
          </div>
        </div>
      )}

      {storageWarning && (
        <div
          role="alert"
          className="bg-[#FEE2E2] dark:bg-[#450A0A] border-b border-[#DC2626]/30 px-4 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
        >
          <div className="max-w-[1280px] mx-auto">{storageWarning}</div>
        </div>
      )}

      {hasSyncConflict && (
        <div
          role="alert"
          className="bg-[#FEF3C7] dark:bg-[#451A03] border-b border-[#F59E0B]/40 px-4 py-2.5 text-xs text-[#92400E] dark:text-[#FDE68A]"
        >
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span>{dict.hub.syncConflictBanner}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={acceptExternalSync}
                className="px-3 py-1.5 rounded-md bg-[#2563EB] text-white font-medium hover:bg-[#1D4ED8] cursor-pointer"
              >
                {dict.hub.syncLoadLatest}
              </button>
              <button
                type="button"
                onClick={keepLocalSync}
                className="px-3 py-1.5 rounded-md border border-[#92400E]/40 dark:border-[#FDE68A]/40 font-medium cursor-pointer"
              >
                {dict.hub.syncKeepLocal}
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        id="hub-main"
        tabIndex={-1}
        className="flex-1 min-w-0 flex flex-col overflow-x-clip pb-[68px] md:pb-0 focus:outline-none"
      >
        <Suspense fallback={<div role="status">…</div>}>
        {route.section === 'gateway' && <GatewayView />}
        {route.section === 'boards' && <BoardsView />}
        {route.section === 'directory' && <DirectoryView />}
        {(route.section === 'workspace' || route.section === 'organize') && <WorkbenchView />}
        {route.section === 'system' && <SystemView />}
        </Suspense>
      </main>
      <footer className="flex flex-wrap justify-center gap-4 text-sm py-4 mb-20 md:mb-0">
        <a href="/?desk">{{en:'Account workspace',de:'Konto-Arbeitsbereich',ko:'계정 작업 공간'}[locale]}</a>
        <a href="/home/documents/">{{en:'Workspace documents',de:'Dokumente im Arbeitsbereich',ko:'작업 공간 문서'}[locale]}</a>
        <a href="/apps/">Apps</a><a href="/about/">THIEPN</a>
        <a href="/privacy/">{{en:'Privacy',de:'Datenschutz',ko:'개인정보'}[locale]}</a>
      </footer>

      <MobileBottomNav />
      <Suspense fallback={null}>
      {inspectedAppId && <AppDetailDrawer />}
      <UnifiedOmnibox variant="modal" />
      {utilitiesDrawerTab && <UtilitiesDrawer />}
      {siteModal.open && <AddSiteModal
        open={siteModal.open}
        editingSite={siteModal.editingSite}
        defaultBoardId={siteModal.defaultBoardId}
        prefill={siteModal.prefill}
        onClose={closeSiteModal}
      />}
      {customizeDrawerOpen && <PortalCustomizeModal
        open initialStudio={customizeDrawerOpen === 'studio'}
        onClose={() => setCustomizeDrawerOpen(false)}
      />}
      {startPageModalOpen && <StartPageSetupModal
        open={startPageModalOpen}
        onClose={() => setStartPageModalOpen(false)}
      />}
      {shortcutsModalOpen && <KeyboardShortcutsModal
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
      />}
      {pendingTransfer && <TransferConfirmModal />}

      </Suspense>
      {/* Undo / Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[70px] md:bottom-5 right-5 z-50 max-w-md flex items-center gap-3 px-4 py-3 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#0F172A] dark:bg-[#1C2330] text-white text-xs shadow-lg"
        >
          <span className="truncate">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
              className="font-semibold text-[#93C5FD] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {dict.common.undo}
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label={dict.nav.close}
            className="text-white/70 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App(props: Pick<React.ComponentProps<typeof HubProvider>, 'snapshot' | 'query'>) {
  return (
    <HubProvider {...props}>
      <HubShell />
    </HubProvider>
  );
}
