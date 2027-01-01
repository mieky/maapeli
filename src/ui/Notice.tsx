import { useEffect, useState } from 'react';
import { t } from '../i18n';

/** What was done just before the page was loaded again, to be told on the front page. */
type Done = 'joined' | 'brought';
const KEY = 'maapeli.done';

let waiting: Done | null = null;
try {
  const was = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  if (was === 'joined' || was === 'brought') waiting = was;
} catch { /* no storage: not told */ }

/** Loads the page again and tells there that it went well. */
export function reloadAfter(done: Done): void {
  try { sessionStorage.setItem(KEY, done); } catch { /* not told */ }
  location.reload();
}

/** Told once, and gone by itself. */
export function Notice() {
  const [done, setDone] = useState(waiting);
  useEffect(() => {
    waiting = null;
    if (!done) return;
    const timer = setTimeout(() => setDone(null), 5000);
    return () => clearTimeout(timer);
  }, [done]);
  return done && <p className="notice" role="status"><i aria-hidden="true">✓</i>{t.done[done]}</p>;
}
