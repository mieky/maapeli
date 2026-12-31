import { useSyncExternalStore } from 'react';

/** Whether a media query matches now; follows turning the device and resizing the window. */
export const useMedia = (query: string): boolean => useSyncExternalStore(
  (changed) => {
    const m = window.matchMedia(query);
    m.addEventListener('change', changed);
    return () => m.removeEventListener('change', changed);
  },
  () => window.matchMedia(query).matches,
);
