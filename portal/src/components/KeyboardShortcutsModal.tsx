import { Keyboard, X } from 'lucide-react';
import { useRef } from 'react';
import { useHub } from '../context/HubContext';
import { CONVERGENCE_TRANSLATIONS } from '../i18n/convergenceTranslations';
import { useModalFocus } from '../utils/useModalFocus';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  const { locale, dict } = useHub();
  const ct = CONVERGENCE_TRANSLATIONS[locale];
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useModalFocus(open, onClose, closeBtnRef);

  if (!open) return null;

  const shortcutRows: Array<{ keys: string[]; label: string }> = [
    { keys: ['/', 'Ctrl+K'], label: ct.shortcuts.searchFocus },
    { keys: ['1–9'], label: ct.shortcuts.launchTopItems },
    { keys: ['Shift', 'Enter'], label: ct.shortcuts.forceWebSearch },
    { keys: ['g', 'p'], label: ct.shortcuts.goPortal },
    { keys: ['g', 'b'], label: ct.shortcuts.goBoards },
    { keys: ['g', 'd'], label: ct.shortcuts.goDesk },
    { keys: ['g', 's'], label: ct.shortcuts.goSuite },
    { keys: ['n'], label: ct.shortcuts.addSite },
    { keys: ['?'], label: ct.shortcuts.toggleHelp },
    { keys: ['Esc'], label: ct.shortcuts.closeOverlays },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <div>
              <h2
                id="keyboard-shortcuts-title"
                className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {ct.shortcuts.modalTitle}
              </h2>
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {ct.shortcuts.modalSubtitle}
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

        <ul className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-[#E2E6ED] dark:divide-[#242C3D]">
          {shortcutRows.map((row) => (
            <li
              key={row.label}
              className="py-2.5 flex items-center justify-between gap-4 text-xs"
            >
              <span className="text-[#111827] dark:text-[#F1F5F9]">{row.label}</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {row.keys.map((k, idx) => (
                  <span key={k} className="inline-flex items-center gap-1">
                    {idx > 0 && (
                      <span className="text-[10px] text-[#64748B]" aria-hidden="true">
                        {row.keys[0] === '/' ? '/' : '+'}
                      </span>
                    )}
                    <kbd className="px-2 py-0.5 rounded-md border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#181E2B] font-mono text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {k}
                    </kbd>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>

        <div className="px-5 py-3 border-t border-[#E2E6ED] dark:border-[#242C3D] bg-[#F8F9FB] dark:bg-[#181E2B] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
          >
            {dict.nav.close}
          </button>
        </div>
      </div>
    </div>
  );
}
