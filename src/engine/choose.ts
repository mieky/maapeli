// What is asked next: the game chooses on the main path, the player in free play.
import { regions, type RegionId } from '../data';
import type { Mode } from '../data/modes';
import { brutalOpen, type Earned } from './trophies';
import { AGAIN, reach, startRound, surprise, type Level, type Mixed, type Round, type Settings } from './round';
import type { AllProgress } from './progress';
import { SPECIAL_ROUND, specialLevel, specialRound, type SpecialId, type SpecialProgress } from './specials';
import { allOpen, canMix, FAMILIAR, newest, taste, type Part, type Shown } from './welcome';
import type { Rng } from './shuffle';

/** Countries on a round of the main path, and before all the games are open. */
export const ROUND = 10;
const FIRST_ROUNDS = 5;

/** What the choice depends on. `parts` is what the home page has, which may be more than `shown` tells. */
export interface Situation { settings: Settings; progress: AllProgress; special: SpecialProgress; earned: Earned; shown: Shown; parts: Part[] }

/** The level chosen, as far as it is open. */
export const levelOf = ({ settings, earned }: Pick<Situation, 'settings' | 'earned'>): Level => (settings.level === 'brutal' && !brutalOpen(earned) ? 'hard' : settings.level);
/** Free play with all the games mixed. */
export const isMixed = ({ settings, parts }: Pick<Situation, 'settings' | 'parts'>): boolean => canMix(parts) && settings.mixed === true;

/** What went wrong in the round before comes first in a new one, but does not fill it. */
const missedIn = (before?: Round): Mixed[] => before?.questions.flatMap((id, i) => (before.outcomes[i] === 'first' ? [] : [before.mix?.[i] ?? { id, mode: before.mode, level: before.level }])) ?? [];

function oneGame(s: Situation, mode: Mode, where: RegionId[], length: number, before?: Round, rng?: Rng): Round {
  const level = levelOf(s);
  const again = missedIn(before).filter((x) => x.mode === mode).slice(0, Math.ceil((length || 15) * AGAIN)).map((x) => x.id);
  // At first, countries that most know: a beginning should feel like one can do this
  const familiar = !allOpen(s.shown) && level === 'easy' ? [...FAMILIAR].filter((id) => !s.progress[mode][id]) : [];
  const first = new Set([...again, ...familiar]);
  return startRound({ mode, regions: where, level, length }, s.progress[mode], rng, first.size > 0 ? first : undefined);
}

/** The main path: the game chooses everything but the level. Until all the games are open, the newest one. */
export function mainRound(s: Situation, before?: Round, rng?: Rng): Round {
  const game = newest(s.shown);
  if (!game) return taste(rng);
  if (!s.parts.includes('mix')) return oneGame(s, game, reach(s.progress), FIRST_ROUNDS, before, rng);
  return surprise(s.progress, () => levelOf(s), ROUND, regions, rng, false, missedIn(before), reach(s.progress));
}

/** Free play: a round with the player's own choices. */
export function freeRound(s: Situation, before?: Round, rng?: Rng): Round {
  const { mode, regions: where, length } = s.settings;
  return isMixed(s) ? surprise(s.progress, () => levelOf(s), length, where, rng, false, missedIn(before)) : oneGame(s, mode, where, length, before, rng);
}

/** A special game. The smallest countries are asked in the ordinary games. */
export const roundOf = (x: SpecialId, { settings: { level }, progress, special }: Situation, rng?: Rng): Round =>
  (x === 'small' ? surprise(progress, () => specialLevel(level), SPECIAL_ROUND, regions, rng, true) : specialRound(x, special[x], level, rng));
