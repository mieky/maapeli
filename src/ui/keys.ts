import { useEffect, useRef, type RefObject } from 'react';

/** What a key does on a page. An open sheet takes the keys first, and Enter belongs to the button that has the focus, if any. */
export function useKeys(keys: { Escape?: () => void; Enter?: () => void }): void {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.repeat || document.querySelector('dialog[open]')) return;
      const act = e.key === 'Escape' ? latest.current.Escape : e.key === 'Enter' && document.activeElement === document.body ? latest.current.Enter : undefined;
      if (!act) return;
      e.preventDefault();
      act();
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, []);
}

/** Closes what is open in this box on a tap outside it, or on Esc, which leads back to the button that opened it. */
export function useAway(box: RefObject<HTMLElement | null>, open: boolean, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!box.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { close(); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
}
