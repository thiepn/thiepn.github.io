import {
  ArrowUpRight,
  Check,
  FolderOpen,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { useHub } from '../../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../../i18n/convergenceTranslations';
import type { ExternalSite } from '../../types/hub';
import { SiteFavicon } from '../SiteFavicon';

interface MobileSiteActionSheetProps {
  site: ExternalSite | null;
  onClose: () => void;
}

export function MobileSiteActionSheet({ site, onClose }: MobileSiteActionSheetProps) {
  const {
    locale,
    portalPrefs,
    recordSiteVisit,
    toggleSitePinned,
    updateExternalSite,
    removeExternalSite,
    openSiteModal,
  } = useHub();

  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const customBoards = portalPrefs.customBoards ?? [];

  useEffect(() => {
    if (!site) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [site, onClose]);

  if (!site) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${ct.launchpad.moreActions}: ${site.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border-t border-x border-[var(--hub-border)] bg-[var(--hub-surface)] shadow-2xl pb-[calc(1rem+env(safe-area-inset-bottom))] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155]" aria-hidden="true" />
        </div>

        {/* Site identity header */}
        <div className="px-5 py-3 border-b border-[var(--hub-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SiteFavicon url={site.url} name={site.name} badge={site.icon} size="md" />
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {site.name}
              </div>
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] truncate">
                {site.url.replace(/^https?:\/\//, '')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-11 h-11 -mr-2 inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Thumb-friendly action rows (all >= 48px height) */}
        <div className="p-3 space-y-1 max-h-[70vh] overflow-y-auto">
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              recordSiteVisit(site);
              onClose();
            }}
            className="flex items-center justify-between gap-3 px-4 min-h-[48px] rounded-xl text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[var(--hub-bg)] transition-colors"
          >
            <span className="inline-flex items-center gap-3">
              <ArrowUpRight className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>{ct.launchpad.openNewTab}</span>
            </span>
          </a>

          <button
            type="button"
            onClick={() => {
              toggleSitePinned(site.id);
              onClose();
            }}
            className="w-full flex items-center gap-3 px-4 min-h-[48px] rounded-xl text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[var(--hub-bg)] transition-colors cursor-pointer text-left"
          >
            {site.pinned ? (
              <PinOff className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
            ) : (
              <Pin className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            )}
            <span>{site.pinned ? ct.launchpad.unpinApp.replace('app', '').trim() : ct.launchpad.pinApp.replace('app', '').trim()}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              openSiteModal({ editingSite: site });
            }}
            className="w-full flex items-center gap-3 px-4 min-h-[48px] rounded-xl text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[var(--hub-bg)] transition-colors cursor-pointer text-left"
          >
            <Pencil className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>{ct.launchpad.editSite}</span>
          </button>

          {/* Move to Collection section */}
          {customBoards.length > 0 && (
            <div className="pt-2 mt-1 border-t border-[var(--hub-border)] space-y-1">
              <div className="px-4 py-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ct.launchpad.moveToCollection}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateExternalSite(site.id, { boardId: undefined });
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-4 min-h-[44px] rounded-xl text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[var(--hub-bg)] cursor-pointer text-left"
              >
                <span>{ct.launchpad.noCollection}</span>
                {!site.boardId && <Check className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />}
              </button>
              {customBoards.map((board) => {
                const active = site.boardId === board.id;
                return (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => {
                      updateExternalSite(site.id, { boardId: board.id });
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-4 min-h-[44px] rounded-xl text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[var(--hub-bg)] cursor-pointer text-left"
                  >
                    <span className="truncate">{board.name}</span>
                    {active && <Check className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Destructive remove row */}
          <div className="pt-2 mt-1 border-t border-[var(--hub-border)]">
            <button
              type="button"
              onClick={() => {
                removeExternalSite(site.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-4 min-h-[48px] rounded-xl text-sm font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20 transition-colors cursor-pointer text-left"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>{ct.launchpad.removeSite}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
