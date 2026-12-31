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

/** Strings of the current language. Read it when drawing, never into a constant: it changes with the language. */
export let t: Strings;

function use(lang: Lang): void {
  t = lang === 'fi' ? fi : en;
  if (typeof document === 'undefined') return;  // tests
  document.documentElement.lang = lang;
  document.title = t.gameName;
  // The name offered when the game is added to the home screen
  document.querySelector('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', t.gameName);
}
use(currentLang());

/** Switches and remembers the language. The caller must draw the page again. */
export function changeLang(to: Lang): void {
  use(to);
  try { localStorage.setItem(KEY, to); } catch { /* no storage: lasts until the page is closed */ }
}

/** Empty when the capital is disputed (see NO_CAPITAL). */
export const capitalName = (id: string): string => t.capitals[id] ?? '';

export const countryName = (id: string): string => t.countries[id] ?? id;

export const landmarkName = (id: string): string => t.landmarks[id]?.[0] ?? id;
export const landmarkFact = (id: string): string => t.landmarks[id]?.[1] ?? '';
