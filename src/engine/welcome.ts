import { modes } from '../data/modes';
import type { AllProgress } from './progress';
import { defaults } from './settings';
import type { Settings } from './round';
import { isOpen, specials } from './specials';
import { medalCount, type Earned, type Stats } from './trophies';

/** Parts of the home page that would be empty or puzzling to a new player. The games themselves are never locked. */
export type Part = 'choices' | 'progress' | 'trophies' | 'mix';
const ROUNDS = 5;

/**
 * What the player has got far enough to see. Worked out from what is saved anyway, so nobody who has
 * played before, or moves to another device, starts from an empty page.
 */
export function partsShown(progress: AllProgress, stats: Stats, earned: Earned, s: Settings = defaults): Part[] {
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

export const isNewcomer = (progress: AllProgress): boolean => modes.every((m) => Object.keys(progress[m]).length === 0);

/** Known to most children in Finland, and large enough or of such a shape as to be found on the map. */
export const FAMILIAR = new Set('FI SE NO IS GB FR ES IT DE GR CN IN JP TR TH SA EG ZA KE MG MA US CA MX CU PA JM BR AR CL PE CO AU NZ PG FJ'.split(' '));
