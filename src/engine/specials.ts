import { states } from '../data/states';
import { parseProgress, statusOf, type AllProgress, type Progress } from './progress';
import { ENDLESS, fromQuestions, type Level, type Round } from './round';
import { shuffle, type Rng } from './shuffle';
import { medalCount, SMALL_AT, trophies, valueOf, type Earned, type Stats, type Tier } from './trophies';

/**
 * Special games are rewards for doing well. They are listed on the trophies page, but what they are is
 * told only once they open. They count towards no trophy, so a new one never moves platinum farther away.
 */
export type SpecialId = 'small' | 'states';
export const specials: SpecialId[] = ['small', 'states'];

/** The medal that opens the states: silver from the map of North America. */
const STATES_BY = trophies.find((t) => t.id === 'find.north-america')!;
export const STATES_TIER: Tier = 2;

/** Medals are never lost, so what has opened stays open. */
export const isOpen = (s: SpecialId, earned: Earned): boolean =>
  s === 'small' ? medalCount(earned) >= SMALL_AT : (earned[STATES_BY.id] ?? 0) >= STATES_TIER;

/** How far the player is from opening it. */
export function towards(s: SpecialId, progress: AllProgress, stats: Stats, earned: Earned): { n: number; goal: number } {
  const [n, goal] = s === 'small' ? [medalCount(earned), SMALL_AT] : [valueOf(STATES_BY, progress, stats, earned), STATES_BY.goals[STATES_TIER - 1]!];
  return { n: Math.min(n, goal), goal };
}

export const knownStates = (p: Progress) => states.filter((s) => statusOf(p, s.id) === 'known').length;

/** Those being learned and new ones by turns, then the known ones, the longest unasked first. The easy level begins with the best known. */
export function statesRound(p: Progress, level: Level, wanted: number, rng: Rng = Math.random): Round {
  const all = shuffle(states, rng);
  const age = (id: string) => p[id]?.seen ?? 0;
  const ids = (status: string) => all.filter((s) => statusOf(p, s.id) === status);
  const learning = ids('learning').map((s) => s.id).sort((a, b) => age(a) - age(b));
  const fresh = ids('unseen').sort((a, b) => (level === 'easy' ? Number(b.easy) - Number(a.easy) : 0)).map((s) => s.id);
  const known = ids('known').map((s) => s.id).sort((a, b) => age(a) - age(b));
  const mixed: string[] = [];
  while (learning.length + fresh.length > 0) mixed.push(...learning.splice(0, 1), ...fresh.splice(0, 1));
  return statesFrom(shuffle([...mixed, ...known].slice(0, wanted === ENDLESS ? 15 : wanted), rng), level, rng);
}
/** The map has no borderless version of its own, so brutal is played as hard. */
export const statesFrom = (ids: string[], level: Level, rng: Rng = Math.random): Round =>
  ({ ...fromQuestions({ mode: 'find', level: level === 'brutal' ? 'hard' : level, regions: ['north-america'] }, ids, rng), special: 'states' });

const KEY = 'maapeli.progress.states';
export function loadStates(): Progress {
  try { return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'), states); } catch { return {}; }
}
export function saveStates(p: Progress): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* no storage */ }
}
