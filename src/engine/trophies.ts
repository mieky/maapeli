import { regions, type RegionId } from '../data';
import { askable, modes, type Mode } from '../data/modes';
import { countCountries, type AllProgress } from './progress';
import type { Round } from './round';

/** Counted over all rounds; country knowledge comes from the progress record. */
export interface Stats { rounds: number; perfect: number; bestStreak: number; comebacks: number; longest: number }
export type Feat = 'rounds' | 'perfect' | 'bestStreak' | 'comebacks' | 'longest' | 'known';
export type Tier = 0 | 1 | 2 | 3;  // nothing, bronze, silver, gold
export type Trophy = { id: string; goals: [number, number, number] } & (
  | { kind: 'region'; mode: Mode; region: RegionId }
  | { kind: 'feat'; feat: Feat }
);

const allKnowable = modes.reduce((n, m) => n + askable(m).length, 0);
const featGoals: Record<Feat, [number, number, number]> = {
  rounds: [5, 25, 100],
  perfect: [1, 5, 20],
  bestStreak: [10, 25, 50],
  comebacks: [1, 10, 50],
  longest: [20, 50, 100],
  known: [50, 200, allKnowable],
};

function regionGoals(mode: Mode, region: RegionId): [number, number, number] {
  const all = askable(mode).filter((c) => c.region === region);
  // Bronze can always be reached on the easy level
  const bronze = Math.min(Math.ceil(all.length / 3), all.filter((c) => c.easy).length);
  return [bronze, Math.ceil((all.length * 2) / 3), all.length];
}

export const trophies: Trophy[] = [
  ...modes.flatMap((mode) => regions.map((region): Trophy => ({ id: `${mode}.${region}`, kind: 'region', mode, region, goals: regionGoals(mode, region) }))),
  ...(Object.keys(featGoals) as Feat[]).map((feat): Trophy => ({ id: feat, kind: 'feat', feat, goals: featGoals[feat] })),
];

export function valueOf(t: Trophy, progress: AllProgress, stats: Stats): number {
  if (t.kind === 'region') return countCountries(progress[t.mode], t.mode, 'known', t.region);
  if (t.feat === 'known') return modes.reduce((n, m) => n + countCountries(progress[m], m, 'known'), 0);
  return stats[t.feat];
}

/** Highest tier reached per trophy. */
export type Earned = Record<string, Tier>;

/** Tiers only ever go up: a trophy stays even if a country is later forgotten. */
export function award(earned: Earned, progress: AllProgress, stats: Stats): Earned {
  const out: Earned = {};
  for (const t of trophies) {
    const v = valueOf(t, progress, stats);
    out[t.id] = Math.max(earned[t.id] ?? 0, t.goals.filter((g) => v >= g).length) as Tier;
  }
  return out;
}

export const raised = (before: Earned, after: Earned) => trophies.filter((t) => (after[t.id] ?? 0) > (before[t.id] ?? 0)).map((t) => t.id);
export const medalCount = (e: Earned) => trophies.reduce((n, t) => n + (e[t.id] ?? 0), 0);

/** Shorter rounds do not count, or practising one country over and over would. */
const MIN_ROUND = 5;
export function finishRound(s: Stats, r: Round): Stats {
  const n = r.outcomes.length;
  if (n < MIN_ROUND) return s;
  return {
    ...s,
    rounds: s.rounds + 1,
    perfect: s.perfect + (r.outcomes.every((o) => o === 'first') ? 1 : 0),
    longest: r.endless ? Math.max(s.longest, n) : s.longest,
  };
}

const STATS_KEY = 'maapeli.stats';
const EARNED_KEY = 'maapeli.trophies';
const read = (key: string): Record<string, unknown> => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};
  } catch { return {}; }
};
const count = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);

export function loadStats(): Stats {
  const o = read(STATS_KEY);
  return { rounds: count(o.rounds), perfect: count(o.perfect), bestStreak: count(o.bestStreak), comebacks: count(o.comebacks), longest: count(o.longest) };
}
export function loadEarned(): Earned {
  const o = read(EARNED_KEY);
  return Object.fromEntries(trophies.map((t) => [t.id, Math.min(count(o[t.id]), 3) as Tier]));
}
export function saveTrophies(stats: Stats, earned: Earned): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    localStorage.setItem(EARNED_KEY, JSON.stringify(earned));
  } catch { /* no storage */ }
}
