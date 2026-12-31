import type { RegionId } from '../data';
import { askable, type Mode } from '../data/modes';
import { statusOf, type AllProgress, type Progress } from './progress';
import { fromQuestions, type Level, type Round } from './round';
import { nextMedal, trophies, valueOf, type Earned, type Stats, type Tier, type Trophy } from './trophies';
import { shuffle, type Rng } from './shuffle';

/** Only medals won by learning countries can be aimed at: what is missing is known and can be asked. */
export type RegionTrophy = Extract<Trophy, { kind: 'region' }>;
export interface Goal { trophy: RegionTrophy; tier: Tier; left: number }

/** The next medal of a trophy and how many countries it still takes; null when it cannot be aimed at. */
export function goalOf(trophy: Trophy, progress: AllProgress, stats: Stats, earned: Earned): Goal | null {
  const medal = trophy.kind === 'region' ? nextMedal(trophy, earned[trophy.id] ?? 0) : null;
  if (trophy.kind !== 'region' || !medal) return null;
  return { trophy, tier: medal.tier, left: Math.max(1, medal.goal - valueOf(trophy, progress, stats, earned)) };
}

/** Farther than this a medal is not suggested. */
export const NEAR = 10;
/** The medal with the fewest countries to go; among equals the one in the game just played. */
export function nearest(progress: AllProgress, stats: Stats, earned: Earned, played: Mode): Goal | null {
  const goals = trophies.flatMap((t) => goalOf(t, progress, stats, earned) ?? []).filter((g) => g.left <= NEAR);
  const rank = (g: Goal) => g.left - (g.trophy.mode === played ? 0.5 : 0);
  return goals.sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/** Right answers still needed before the country is known. */
const needs = (p: Progress, id: string) => (p[id] && p[id].streak === 0 ? 2 : 1);
const missing = (p: Progress, mode: Mode, region: RegionId) => askable(mode).filter((c) => c.region === region && statusOf(p, c.id) !== 'known');

const MIN_ROUND = 5;
const MAX_ROUND = 15;
/**
 * A round towards a medal: only countries still missing from it, the quickest and best known first, and a
 * couple more than needed, as some may go wrong. One that takes two right answers in a row comes twice.
 */
export function goalRound(g: Goal, progress: AllProgress, level: Level, rng: Rng = Math.random): Round {
  const { mode, region } = g.trophy;
  const p = progress[mode];
  const ids = shuffle(missing(p, mode, region), rng)
    .sort((a, b) => needs(p, a.id) - needs(p, b.id) || Number(b.easy ?? false) - Number(a.easy ?? false)).map((c) => c.id);
  const first: string[] = [];
  const again: string[] = [];
  const wanted = Math.min(MAX_ROUND, Math.max(MIN_ROUND, g.left + 2));
  for (const id of ids) {
    const n = needs(p, id);
    if (first.length >= wanted || first.length + again.length + n > MAX_ROUND) break;
    first.push(id);
    if (n === 2) again.push(id);
  }
  // The second time comes in the same order, so there is as long a time between as possible
  const order = shuffle(first, rng);
  const questions = [...order, ...order.filter((id) => again.includes(id))];
  return { ...fromQuestions({ mode, level, regions: [region] }, questions, rng), goal: { trophy: g.trophy.id, tier: g.tier } };
}
