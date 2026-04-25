import { useEffect } from 'react';

type KeyHandler = (event: KeyboardEvent) => void;

export function useKeyboard(key: string | string[], handler: KeyHandler, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const keys = Array.isArray(key) ? key : [key];

    const onKeyDown = (e: KeyboardEvent) => {
      for (const k of keys) {
        const parts = k.split('+');
        const mainKey = parts[parts.length - 1];
        const needsMeta = parts.includes('Meta');
        const needsCtrl = parts.includes('Control');
        const needsShift = parts.includes('Shift');
        const needsAlt = parts.includes('Alt');

        if (
          (e.key === mainKey || e.code === mainKey) &&
          (!needsMeta || e.metaKey) &&
          (!needsCtrl || e.ctrlKey) &&
          (!needsShift || e.shiftKey) &&
          (!needsAlt || e.altKey)
        ) {
          handler(e);
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [key, handler, enabled]);
}
