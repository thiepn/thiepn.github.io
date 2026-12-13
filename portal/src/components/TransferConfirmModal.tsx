import {applyTransferPayload} from '../utils/transfer';
import { ArrowRightLeft, CheckCircle2, X } from 'lucide-react';
import { useRef } from 'react';
import { useHub } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { useModalFocus } from '../utils/useModalFocus';

export function TransferConfirmModal() {
  const {
    locale,
    dict,
    pendingTransfer,
    setPendingTransfer,
    applyDeviceTransfer,
  } = useHub();
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const open = Boolean(pendingTransfer);
  const handleClose = () => setPendingTransfer(null);
  const dialogRef = useModalFocus(open, handleClose, closeBtnRef);

  if (!pendingTransfer) return null;

  const stats = [
    {label: {en:'Muted keywords',de:'Stummgeschaltete Wörter',ko:'숨긴 키워드'}[locale],count:pendingTransfer.mutedNewsKeywords.length},
    { label: ct.transfer.summarySites, count: pendingTransfer.externalSites.length },
    { label: ct.transfer.summaryCollections, count: pendingTransfer.customBoards.length },
    { label: ct.transfer.summaryApps, count: pendingTransfer.pinnedAppIds.length },
    { label: ct.transfer.summaryFeeds, count: pendingTransfer.customFeeds.length },
    { label: ct.transfer.summarySaved, count: pendingTransfer.readLater.length },
  ];

  const sampleSites = pendingTransfer.externalSites.slice(0, 6);

  const handleApply = (mode: 'merge' | 'replace') => {
    if (mode === 'replace' && !window.confirm(ct.transfer.confirmSubtitle)) return;
    applyDeviceTransfer(pendingTransfer, mode, applyTransferPayload);
    setPendingTransfer(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 dark:bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-confirm-title"
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <div>
              <h2
                id="transfer-confirm-title"
                className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {ct.transfer.confirmTitle}
              </h2>
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {ct.transfer.confirmSubtitle}
                {!pendingTransfer.counts && {en:' Legacy code may omit records. Merge only.',de:' Alter Code eventuell unvollständig. Nur zusammenführen.',ko:' 이전 코드는 누락 가능성이 있어 병합만 가능합니다.'}[locale]}
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            aria-label={dict.nav.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {stats.map((item) => (
              <div
                key={item.label}
                className="px-3 py-2.5 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B]"
              >
                <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {item.count}
                </div>
                <div className="text-[11px] text-[#526071] dark:text-[#94A3B8] truncate">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          {sampleSites.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                {ct.transfer.summarySites}
              </div>
              <ul className="divide-y divide-[#E2E6ED] dark:divide-[#242C3D] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] px-3">
                {sampleSites.map((site) => (
                  <li key={site.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {site.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[200px]">
                      {site.url.replace(/^https?:\/\//, '')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-3.5 py-2 rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            {ct.transfer.confirmCancelBtn}
          </button>
          <button
            type="button"
            disabled={!pendingTransfer.counts} onClick={() => handleApply('replace')}
            className="px-3.5 py-2 rounded-lg border border-[#2563EB]/40 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            {ct.transfer.confirmReplaceBtn}
          </button>
          <button
            type="button"
            onClick={() => handleApply('merge')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ct.transfer.confirmMergeBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
