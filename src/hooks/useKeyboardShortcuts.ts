import { useEffect, useRef } from 'react';

interface ShortcutHandlers {
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  enabled?: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

function isNativeActivatable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'BUTTON' || tag === 'A' || target.getAttribute('role') === 'button';
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers): void {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const current = ref.current;
      if (current.enabled === false) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      if (e.code === 'Space') {
        if (isNativeActivatable(e.target)) return;
        e.preventDefault();
        current.onTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        current.onStepForward();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        current.onStepBack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
