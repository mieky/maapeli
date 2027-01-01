import { useEffect, useRef } from 'react';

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
