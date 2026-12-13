import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
  );
}

/**
 * Accessible modal/drawer focus manager:
 * - Captures the element that had focus before opening and restores it on close.
 * - Moves initial focus into the dialog (preferring `initialFocusRef` or first focusable child).
 * - Traps Tab / Shift+Tab focus within the dialog container.
 * - Closes on Escape.
 */
export function useModalFocus(
  isOpen: boolean,
  onClose: () => void,
  initialFocusRef?: RefObject<HTMLElement | null>
): RefObject<HTMLDivElement | null> {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      const target = initialFocusRef?.current;
      if (target && typeof target.focus === 'function') {
        target.focus();
        return;
      }
      const container = containerRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const container = containerRef.current;
      if (!container) return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen, initialFocusRef]);

  return containerRef;
}

/**
 * Keyboard handler for WAI-ARIA role="tablist" containers.
 * Supports ArrowRight, ArrowLeft, Home, and End across enabled role="tab" children.
 */
export function handleTabListKeyDown(event: ReactKeyboardEvent<HTMLElement>): void {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
  const tablist = event.currentTarget;
  const tabs = Array.from(
    tablist.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])')
  );
  if (tabs.length === 0) return;

  const currentIdx = tabs.findIndex(
    (tab) => tab === document.activeElement || tab.getAttribute('aria-selected') === 'true'
  );
  let nextIdx = currentIdx >= 0 ? currentIdx : 0;

  if (event.key === 'ArrowRight') {
    nextIdx = (nextIdx + 1) % tabs.length;
  } else if (event.key === 'ArrowLeft') {
    nextIdx = (nextIdx - 1 + tabs.length) % tabs.length;
  } else if (event.key === 'Home') {
    nextIdx = 0;
  } else if (event.key === 'End') {
    nextIdx = tabs.length - 1;
  }

  event.preventDefault();
  const nextTab = tabs[nextIdx];
  nextTab.focus();
  nextTab.click();
}
