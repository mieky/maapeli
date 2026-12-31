import { modes } from '../data/modes';
import type { AllProgress } from './progress';
import { defaults } from './settings';
import type { Settings } from './round';
import { isOpen, specials } from './specials';
import { medalCount, type Earned, type Stats } from './trophies';

/** Parts of the home page that would be empty or puzzling to a new player. The games themselves are never locked. */
export type Part = 'choices' | 'progress' | 'trophies' | 'mix';
const ROUNDS = 5;

/** What the player has got far enough to see, in the order it is brought in. */
export function partsEarned(progress: AllProgress, stats: Stats, earned: Earned, s: Settings = defaults): Part[] {
  const tried = modes.filter((m) => Object.keys(progress[m]).length > 0).length;
  const out: Part[] = [];
  // The first round needs no choices; if some were made earlier, they must be seen
  const chosen = s.level !== defaults.level || s.length !== defaults.length || s.regions.join() !== defaults.regions.join();
  if (tried > 0 || chosen) out.push('choices');
  if (tried > 0) out.push('progress');
  if (medalCount(earned) > 0 || specials.some((x) => isOpen(x, earned))) out.push('trophies');
  // Something to mix; or the player keeps to one game and is no beginner any more
  if (tried > 1 || stats.rounds >= ROUNDS) out.push('mix');
  return out;
}

const KEY = 'maapeli.shown';
const PARTS: Part[] = ['choices', 'progress', 'trophies', 'mix'];
/**
 * What has been brought in so far. Without a record everything earned is shown: nobody who played before
 * there was one, or has just moved their progress here, starts from an empty page.
 */
export function parseShown(raw: unknown, earnedParts: Part[]): Part[] {
  return Array.isArray(raw) ? PARTS.filter((x) => raw.includes(x)) : earnedParts;
}
export function loadShown(earnedParts: Part[]): Part[] {
  try { return parseShown(JSON.parse(localStorage.getItem(KEY) ?? 'null'), earnedParts); } catch { return earnedParts; }
}
export function saveShown(shown: Part[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(shown)); } catch { /* no storage */ }
}
/** After a round at most one new thing, so that there is never much to take in at once. */
export function bringIn(shown: Part[], earnedParts: Part[]): Part[] {
  const next = earnedParts.find((x) => !shown.includes(x));
  return next ? [...shown, next] : shown;
}

/** Known to most children in Finland, and large enough or of such a shape as to be found on the map. */
export const FAMILIAR = new Set('FI SE NO IS GB FR ES IT DE GR CN IN JP TR TH SA EG ZA KE MG MA US CA MX CU PA JM BR AR CL PE CO AU NZ PG FJ'.split(' '));
