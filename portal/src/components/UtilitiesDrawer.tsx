import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useHub } from '../context/HubContext';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { PortalUtilitiesModule } from './portal/PortalUtilitiesModule';

export function UtilitiesDrawer() {
  const { locale, utilitiesDrawerTab, closeUtilitiesDrawer } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];

  useEffect(() => {
    if (!utilitiesDrawerTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeUtilitiesDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [utilitiesDrawerTab, closeUtilitiesDrawer]);

  if (!utilitiesDrawerTab) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40 dark:bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="utilities-drawer-title"
      onClick={closeUtilitiesDrawer}
    >
      <div
        className="w-full max-w-lg h-full bg-white dark:bg-[#161B22] border-l border-[#E2E6ED] dark:border-[#262F3D] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E6ED] dark:border-[#262F3D] flex items-center justify-between gap-3">
          <h2
            id="utilities-drawer-title"
            className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {pt.ultimate.utilitiesDrawerTitle}
          </h2>
          <button
            type="button"
            onClick={closeUtilitiesDrawer}
            aria-label={pt.ultimate.closeDrawer}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <PortalUtilitiesModule initialTab={utilitiesDrawerTab} embedded />
        </div>
      </div>
    </div>
  );
}
