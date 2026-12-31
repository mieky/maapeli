import { en } from './en';
import { fi, type Strings } from './fi';

export type Lang = 'fi' | 'en';
const KEY = 'maapeli.lang';

/** English has an address of its own, so that a shared link shows its preview in the right language (see vite.config.ts). */
const HOME = import.meta.env.BASE_URL;
const EN_HOME = `${HOME}en/`;

/** The player's own choice, then that of the shared link, or else Finnish if the browser lists it at all, and English for everyone else. */
export function pickLang(saved: string | null, browser: readonly string[], english = false): Lang {
  if (saved === 'fi' || saved === 'en') return saved;
  if (english) return 'en';
  return browser.some((l) => /^fi\b/i.test(l)) ? 'fi' : 'en';
}
function currentLang(): Lang {
  if (typeof document === 'undefined') return 'fi';  // tests
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* no storage */ }
  return pickLang(saved, navigator.languages ?? [navigator.language], location.pathname.startsWith(EN_HOME));
}

/** Strings of the current language. Read it when drawing, never into a constant: it changes with the language. */
export let t: Strings;

function use(lang: Lang): void {
  t = lang === 'fi' ? fi : en;
  if (typeof document === 'undefined') return;  // tests
  document.documentElement.lang = lang;
  document.title = t.gameName;
  const address = lang === 'en' ? EN_HOME : HOME;
  if (location.pathname !== address) history.replaceState(null, '', address + location.search + location.hash);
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

/** Of a country, or in the special game of a US state. */
export const countryName = (id: string): string => t.countries[id] ?? t.stateNames[id] ?? id;

export const landmarkName = (id: string): string => t.landmarks[id]?.[0] ?? id;
export const landmarkFact = (id: string): string => t.landmarks[id]?.[1] ?? '';
