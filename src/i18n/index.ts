import { en } from './en';
import { fi, type Strings } from './fi';

export type Lang = 'fi' | 'en';
const KEY = 'maapeli.lang';

/** The player's own choice, or else Finnish if the browser lists it at all, and English for everyone else. */
export function pickLang(saved: string | null, browser: readonly string[]): Lang {
  if (saved === 'fi' || saved === 'en') return saved;
  return browser.some((l) => /^fi\b/i.test(l)) ? 'fi' : 'en';
}
function currentLang(): Lang {
  if (typeof document === 'undefined') return 'fi';  // tests
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* no storage */ }
  return pickLang(saved, navigator.languages ?? [navigator.language]);
}
export const lang = currentLang();
if (typeof document !== 'undefined') document.documentElement.lang = lang;

/** Loads the page again in the other language: all text is chosen once, at the start. */
export function changeLang(to: Lang): void {
  try { localStorage.setItem(KEY, to); } catch { return; }
  location.reload();
}

/** Strings of the current language. */
export const t: Strings = lang === 'fi' ? fi : en;

/** Empty when the capital is disputed (see NO_CAPITAL). */
export const capitalName = (id: string): string => t.capitals[id] ?? '';

export const countryName = (id: string): string => t.countries[id] ?? id;

export const landmarkName = (id: string): string => t.landmarks[id]?.[0] ?? id;
export const landmarkFact = (id: string): string => t.landmarks[id]?.[1] ?? '';
