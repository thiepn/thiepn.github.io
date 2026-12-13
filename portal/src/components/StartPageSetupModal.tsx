import {
  ArrowRightLeft,
  BookmarkPlus,
  Check,
  Compass,
  Copy,
  Download,
  Globe,
  Link2,
  Search,
  Share,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useHub } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import {
  buildPortableTransferPayload,
  decodeAndValidateTransferCode,
  encodeTransferCode,
  estimateTransferByteSize,
  MAX_TRANSFER_DECODED_BYTES,
} from '../utils/transfer';
import { useModalFocus } from '../utils/useModalFocus';
import { usePWAInstall } from '../utils/usePWAInstall';

interface StartPageSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function StartPageSetupModal({ open, onClose }: StartPageSetupModalProps) {
  const {
    state,
    locale,
    dict,
    portalPrefs,
    updatePortalPrefs,
    exportBackupJson,
    importBackupJson,
    markBackupTimestamp,
    setPendingTransfer,
    showToast,
  } = useHub();
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const pt = PORTAL_TRANSLATIONS[locale];
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [copiedField, setCopiedField] = useState<
    'url' | 'search' | 'bookmarklet' | 'transferCode' | 'transferLink' | null
  >(null);
  const [transferInput, setTransferInput] = useState('');
  const [transferError, setTransferError] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const importBackupRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useModalFocus(open, onClose, closeBtnRef);

  if (!open) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://thiepn.dev';
  const startUrl = `${origin}/`;
  const searchTemplateUrl = `${origin}/?q=%s`;
  const bookmarkletSnippet = `javascript:(function(){var u=encodeURIComponent(location.href),t=encodeURIComponent(document.title);location.href=${JSON.stringify(
    `${origin}/?clip_url=`
  )}+u+'&clip_title='+t;})();`;
  const transferPayload = buildPortableTransferPayload(state);
  const tooLarge = estimateTransferByteSize(transferPayload) > MAX_TRANSFER_DECODED_BYTES;
  const transferKb = (estimateTransferByteSize(transferPayload) / 1024).toFixed(1);
  const maxTransferKb = Math.round(MAX_TRANSFER_DECODED_BYTES / 1024);

  const localeTag = locale === 'de' ? 'de-DE' : locale === 'ko' ? 'ko-KR' : 'en-US';
  const formattedLastBackup = portalPrefs.lastBackupAt
    ? new Intl.DateTimeFormat(localeTag, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(portalPrefs.lastBackupAt))
    : ct.transfer.neverBackedUp;

  const handleCopy = async (
    field: 'url' | 'search' | 'bookmarklet' | 'transferCode' | 'transferLink',
    text: string,
    toastMsg = ct.startPage.copied
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      showToast(toastMsg);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Clipboard restricted
    }
  };

  const handleCopyTransferCode = () => {
    try {
      const code = encodeTransferCode(buildPortableTransferPayload(state));
      void handleCopy('transferCode', code, ct.transfer.codeCopiedToast);
    } catch {
      setTransferError(ct.transfer.invalidCodeError);
    }
  };

  const handleCopyTransferLink = () => {
    try {
      const code = encodeTransferCode(buildPortableTransferPayload(state));
      const url = `${origin}/#transfer=${encodeURIComponent(code)}`;
      void handleCopy('transferLink', url, ct.transfer.linkCopiedToast);
    } catch {
      setTransferError(ct.transfer.invalidCodeError);
    }
  };

  const handlePreviewTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = decodeAndValidateTransferCode(transferInput);
    if (!res.ok) {
      setTransferError(ct.transfer.invalidCodeError);
      return;
    }
    setTransferError('');
    setTransferInput('');
    onClose();
    setPendingTransfer(res.payload);
  };

  const handleExportJson = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thiepn-portal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    markBackupTimestamp();
    setBackupNotice('');
    showToast(ct.transfer.backupExportedToast);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''));
      if (res.ok) {
        markBackupTimestamp();
        setBackupNotice('');
        showToast(ct.transfer.appliedToast);
      } else {
        setBackupNotice(res.error ?? ct.transfer.invalidCodeError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-page-kit-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <div>
              <h2
                id="start-page-kit-title"
                className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {ct.startPage.modalTitle}
              </h2>
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {ct.startPage.modalSubtitle}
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
          {/* 1. Zero-Server Device Transfer */}
          <div className="space-y-2.5 rounded-xl border border-[#DCE6F7] dark:border-[#24324A] bg-[#F8FAFF] dark:bg-[#141B29] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>{ct.transfer.sectionTitle}</span>
              </div>
              <span className="text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] tabular-nums">
                {ct.transfer.payloadSizeLabel}: {transferKb} KB / {maxTransferKb} KB
              </span>
            </div>
            <p className="text-xs text-[#526071] dark:text-[#94A3B8] leading-relaxed">
              {ct.transfer.sectionDesc}
              {tooLarge && <strong role="alert"> {{en:'Over 64 KiB. Use JSON backup.',de:'Über 64 KiB. JSON-Sicherung verwenden.',ko:'64 KiB 초과. JSON 백업을 사용하세요.'}[locale]}</strong>}
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {ct.transfer.privacyNote}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={tooLarge} onClick={handleCopyTransferCode}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
              >
                {copiedField === 'transferCode' ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'transferCode' ? ct.startPage.copied : ct.transfer.generateCopyCode}
                </span>
              </button>
              <button
                type="button"
                disabled={tooLarge} onClick={handleCopyTransferLink}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
              >
                {copiedField === 'transferLink' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'transferLink' ? ct.startPage.copied : ct.transfer.copyLocalLink}
                </span>
              </button>
            </div>
            <form onSubmit={handlePreviewTransfer} className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text"
                value={transferInput}
                onChange={(e) => {
                  setTransferInput(e.target.value);
                  if (transferError) setTransferError('');
                }}
                placeholder={ct.transfer.pastePlaceholder}
                aria-label={ct.transfer.pastePlaceholder}
                className={`flex-1 min-w-0 px-3 h-9 rounded-lg border bg-white dark:bg-[#121620] text-xs font-mono text-[#111827] dark:text-[#F1F5F9] ${
                  transferError ? 'border-[#DC2626]' : 'border-[#E2E6ED] dark:border-[#242C3D]'
                }`}
              />
              <button
                type="submit"
                className="px-3.5 h-9 rounded-lg border border-[#2563EB] text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
              >
                {ct.transfer.previewBtn}
              </button>
            </form>
            {transferError && (
              <p className="text-xs text-[#DC2626] dark:text-[#F87171]">{transferError}</p>
            )}
          </div>

          {/* 2. Backup Health & Tab Return */}
          <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>{ct.transfer.backupHealthTitle}</span>
              </div>
              <span className="text-[11px] font-mono text-[#526071] dark:text-[#94A3B8] tabular-nums">
                {ct.transfer.lastBackupLabel}: {formattedLastBackup}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={importBackupRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJsonFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ct.transfer.quickExportBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => importBackupRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#2563EB] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ct.transfer.quickImportBtn}</span>
              </button>
            </div>
            {backupNotice && (
              <p className="text-xs text-[#DC2626] dark:text-[#F87171]">{backupNotice}</p>
            )}

            <label className="pt-1 flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                  {ct.transfer.openInNewTabLabel}
                </div>
                <div className="text-[11px] text-[#526071] dark:text-[#94A3B8]">
                  {ct.transfer.openInNewTabHint}
                </div>
              </div>
              <input
                type="checkbox"
                checked={portalPrefs.openLinksInNewTab !== false}
                onChange={(e) => updatePortalPrefs({ openLinksInNewTab: e.target.checked })}
                className="mt-0.5 w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
              />
            </label>
          </div>

          {/* 3. Browser Home / New Tab */}
          <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              <Globe className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{ct.startPage.browserHomeTitle}</span>
            </div>
            <p className="text-xs text-[#526071] dark:text-[#94A3B8] leading-relaxed">
              {ct.startPage.browserHomeDesc}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={startUrl}
                aria-label={ct.startPage.browserHomeTitle}
                className="flex-1 min-w-0 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              />
              <button
                type="button"
                onClick={() => void handleCopy('url', startUrl)}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#2563EB] shrink-0 cursor-pointer"
              >
                {copiedField === 'url' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedField === 'url' ? ct.startPage.copied : ct.startPage.copyUrl}</span>
              </button>
            </div>
            <label className="pt-1 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#111827] dark:text-[#F1F5F9]">
                {ct.customize.autoFocusLabel}
              </span>
              <input
                type="checkbox"
                checked={Boolean(portalPrefs.autoFocusOmnibox)}
                onChange={(e) => updatePortalPrefs({ autoFocusOmnibox: e.target.checked })}
                className="w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
              />
            </label>
          </div>

          {/* 4. Browser Address Bar Search (OpenSearch) */}
          <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              <Search className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{ct.startPage.openSearchTitle}</span>
            </div>
            <p className="text-xs text-[#526071] dark:text-[#94A3B8] leading-relaxed">
              {ct.startPage.openSearchDesc}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={searchTemplateUrl}
                aria-label={ct.startPage.openSearchTemplateLabel}
                className="flex-1 min-w-0 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-xs font-mono text-[#111827] dark:text-[#F1F5F9]"
              />
              <button
                type="button"
                onClick={() => void handleCopy('search', searchTemplateUrl)}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#2563EB] shrink-0 cursor-pointer"
              >
                {copiedField === 'search' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedField === 'search' ? ct.startPage.copied : ct.startPage.copyUrl}</span>
              </button>
            </div>
          </div>

          {/* 5. 1-Click Save Bookmarklet */}
          <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              <BookmarkPlus className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{ct.startPage.bookmarkletTitle}</span>
            </div>
            <p className="text-xs text-[#526071] dark:text-[#94A3B8] leading-relaxed">
              {ct.startPage.bookmarkletDesc}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={bookmarkletSnippet}
                aria-label={ct.startPage.bookmarkletLinkLabel}
                className="flex-1 min-w-0 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] text-[11px] font-mono text-[#526071] dark:text-[#94A3B8]"
              />
              <button
                type="button"
                onClick={() => void handleCopy('bookmarklet', bookmarkletSnippet)}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#111827] dark:text-[#F1F5F9] hover:border-[#2563EB] shrink-0 cursor-pointer"
              >
                {copiedField === 'bookmarklet' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'bookmarklet'
                    ? ct.startPage.copied
                    : ct.startPage.bookmarkletCopyBtn}
                </span>
              </button>
            </div>
          </div>

          {/* 6. Install as App (PWA) */}
          <div className="pt-4 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
              <Download className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{ct.startPage.pwaSectionTitle}</span>
            </div>
            {isInstalled ? (
              <p className="text-xs font-medium text-[#16A34A] dark:text-[#4ADE80]">
                {ct.startPage.pwaInstalledStatus}
              </p>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ct.startPage.pwaInstallCta}</span>
              </button>
            ) : isIOS ? (
              <div className="p-3 rounded-lg bg-[#F8F9FB] dark:bg-[#181E2B] text-xs text-[#526071] dark:text-[#94A3B8] space-y-1">
                <div className="inline-flex items-center gap-1.5 font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  <Share className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pt.daily.installIosTitle}</span>
                </div>
                <div>{pt.daily.installIosStep1}</div>
                <div>{pt.daily.installIosStep2}</div>
              </div>
            ) : (
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {ct.startPage.pwaGenericHint}
              </p>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
          >
            {dict.nav.close}
          </button>
        </div>
      </div>
    </div>
  );
}
