import { modes, type Mode } from '../data/modes';
import type { AllProgress } from './progress';
import { fromMix, type Mixed, type Round, type Settings } from './round';
import { defaults } from './settings';
import { sample, type Rng } from './shuffle';
import { isOpen, specials } from './specials';
import { medalCount, type Earned } from './trophies';

/** What the home page is made of. A new player gets these one at a time. */
export type Part = Mode | 'choices' | 'progress' | 'trophies' | 'mix';
/** `right`: right answers in the newest game since it was opened. */
export interface Shown { parts: Part[]; right: number }

/** Each opens the next one. Capitals are the hardest for a child, so they come last. */
const GAMES: Mode[] = ['find', 'flags', 'landmarks', 'capitals'];
/** More than one short round has, so that between two games there is room for something else. */
export const TO_OPEN = 6;

export const newest = (s: Shown): Mode | null => GAMES.filter((m) => s.parts.includes(m)).at(-1) ?? null;
/** Everything there is to open has been opened. */
export const allOpen = (s: Shown): boolean => s.parts.includes('mix');
/** In free play the games can be mixed as soon as they are all there, though Play itself still waits. */
export const canMix = (parts: Part[]): boolean => modes.every((m) => parts.includes(m));
/** What the next game still takes; null before the first round and when all is open. */
export function toNext(s: Shown): { mode: Mode; left: number } | null {
  const mode = newest(s);
  return mode && !allOpen(s) ? { mode, left: Math.max(0, TO_OPEN - s.right) } : null;
}
export const countRight = (s: Shown, mode: Mode): Shown => (mode === newest(s) && !allOpen(s) ? { ...s, right: s.right + 1 } : s);

/** After a round at most one new thing, so that there is never much to take in at once. A game that was earned goes first. */
export function bringIn(s: Shown, earned: Earned): Shown {
  const has = (x: Part) => s.parts.includes(x);
  const game = newest(s);
  if (!game) return { parts: [...s.parts, 'find'], right: 0 };
  if (!has('mix') && s.right >= TO_OPEN) return { parts: [...s.parts, GAMES[GAMES.indexOf(game) + 1] ?? 'mix'], right: 0 };
  const other = (['choices', 'progress', 'trophies'] as const).find((x) => !has(x) && (x !== 'trophies' || medals(earned)));
  return other ? { ...s, parts: [...s.parts, other] } : s;
}
const medals = (earned: Earned) => medalCount(earned) > 0 || specials.some((x) => isOpen(x, earned));

/** For those who would rather not go step by step. */
export const openAll = (s: Shown): Shown => ({ parts: [...new Set<Part>([...s.parts, ...GAMES, 'choices', 'mix'])], right: 0 });

const KEY = 'maapeli.shown';
/**
 * What has been opened so far. Without a record of steps nothing is held back: nobody who played before there
 * were any, or has just moved their progress here, starts from an empty page.
 */
export function parseShown(raw: unknown, progress: AllProgress, earned: Earned, s: Settings = defaults): Shown {
  const o = raw as { parts?: unknown; right?: unknown } | null;
  if (typeof o === 'object' && o !== null && Array.isArray(o.parts)) {
    const all: Part[] = [...GAMES, 'choices', 'progress', 'trophies', 'mix'];
    return { parts: all.filter((x) => (o.parts as unknown[]).includes(x)), right: typeof o.right === 'number' ? o.right : 0 };
  }
  const played = modes.some((m) => Object.keys(progress[m]).length > 0);
  const chosen = s.level !== defaults.level || s.length !== defaults.length || s.regions.join() !== defaults.regions.join();
  const none: Shown = { parts: [], right: 0 };
  if (!played && !chosen && medalCount(earned) === 0) return none;
  return { parts: [...openAll(none).parts, ...(played ? ['progress' as const] : []), ...(medals(earned) ? ['trophies' as const] : [])], right: 0 };
}
export function loadShown(progress: AllProgress, earned: Earned, s: Settings): Shown {
  let raw: unknown = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* as if there were none */ }
  return parseShown(raw, progress, earned, s);
}
export function saveShown(shown: Shown): void {
  try { localStorage.setItem(KEY, JSON.stringify(shown)); } catch { /* no storage */ }
}

/** The very first round: a taste of every game, with things that most know. */
export function taste(rng: Rng = Math.random): Round {
  const used = new Set<string>();
  const pick = (mode: Mode, from: string): Mixed => {
    const id = sample(from.split(' ').filter((x) => !used.has(x)), 1, rng)[0]!;
    used.add(id);
    return { id, mode, level: 'easy' };
  };
  const photo = pick('landmarks', 'FR IT EG');  // the Eiffel Tower, the Colosseum or the pyramids
  const mix = [pick('find', 'FI SE NO'), pick('flags', 'FI SE NO GB JP'), photo, pick('capitals', 'FI SE NO GB FR'), pick('find', 'ES IT FR GB IS')];
  return { ...fromMix(mix, ['europe'], rng), taste: true };
}

/** Known to most children in Finland, and large enough or of such a shape as to be found on the map. */
export const FAMILIAR = new Set('FI SE NO IS GB FR ES IT DE GR CN IN JP TR TH SA EG ZA KE MG MA US CA MX CU PA JM BR AR CL PE CO AU NZ PG FJ'.split(' '));
