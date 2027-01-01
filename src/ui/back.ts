import { useEffect, useRef } from 'react';

/*
 * On a page with a back arrow the browser's way back (a swipe from the edge, the back button) does the same as the
 * arrow. Such a page has an entry of its own in the history, which leaves with it.
 */
const onEntry = () => (history.state as { page?: boolean } | null)?.page === true;

/** While `active`, going back in the browser calls `back`. For one use only, as there is one history. */
export function useBack(active: boolean, back: () => void): void {
  const latest = useRef({ active, back });
  latest.current = { active, back };
  const leaving = useRef(false);  // going back in the history takes a moment
  const sync = useRef(() => {
    if (leaving.current || latest.current.active === onEntry()) return;
    if (latest.current.active) history.pushState({ page: true }, '');
    else { leaving.current = true; history.back(); }
  }).current;
  useEffect(sync, [active]);
  useEffect(() => {
    const moved = () => {
      if (leaving.current) leaving.current = false;
      else if (latest.current.active && !onEntry() && !location.hash) { latest.current.back(); return; }
      sync();  // also when going forward to a page that was already left
    };
    addEventListener('popstate', moved);
    return () => removeEventListener('popstate', moved);
  }, []);
}
