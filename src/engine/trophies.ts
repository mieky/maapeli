import { regions, SMALL, type RegionId } from '../data';
import { askable, modes, type Mode } from '../data/modes';
import { askedIn, ownSpecials, type OwnSpecial } from '../data/specials';
import { countCountries, earnsBrutal, statusOf, type AllProgress, type Progress } from './progress';
import type { Round } from './round';

/** Counted over all rounds; country knowledge comes from the progress record. */
export interface Stats { rounds: number; perfect: number; bestStreak: number; comebacks: number; longest: number; /** Right on the first try on the brutal level. */ brutal: number }
export type Feat = 'rounds' | 'perfect' | 'bestStreak' | 'comebacks' | 'longest' | 'brutal' | 'known' | 'small';
export type Tier = 0 | 1 | 2 | 3 | 4;  // nothing, bronze, silver, gold, platinum
/** One goal per medal. Most have three; a finished game gives only gold and the whole of Maapeli only platinum. */
export type Trophy = { id: string; goals: number[] } & (
  | { kind: 'region'; mode: Mode; region: RegionId }
  | { kind: 'feat'; feat: Feat }
  | { kind: 'special'; special: OwnSpecial }
  | { kind: 'mode'; mode: Mode }
  | { kind: 'platinum' }
);

const allKnowable = modes.reduce((n, m) => n + askable(m).length, 0);
const featGoals: Record<Feat, [number, number, number]> = {
  rounds: [5, 25, 100],
  perfect: [1, 5, 20],
  bestStreak: [10, 25, 50],
  comebacks: [1, 10, 50],
  longest: [20, 50, 100],
  brutal: [10, 50, 200],
  known: [50, 200, allKnowable],
  small: [10, 35, SMALL.size * 3],  // from before the trivia game was counted: it only makes this easier
};

function regionGoals(mode: Mode, region: RegionId): [number, number, number] {
  const all = askable(mode).filter((c) => c.region === region);
  // Bronze can always be reached on the easy level
  const bronze = Math.min(Math.ceil(all.length / 3), all.filter((c) => c.easy).length);
  return [bronze, Math.ceil((all.length * 2) / 3), all.length];
}

const featTrophy = (feat: Feat): Trophy => ({ id: feat, kind: 'feat', feat, goals: featGoals[feat] });
const basic: Trophy[] = [
  ...modes.flatMap((mode) => regions.map((region): Trophy => ({ id: `${mode}.${region}`, kind: 'region', mode, region, goals: regionGoals(mode, region) }))),
  ...(Object.keys(featGoals) as Feat[]).filter((feat) => feat !== 'brutal').map(featTrophy),
];

/** A quarter, two thirds, and all. Platinum does not need these. */
const special = ownSpecials.map((x): Trophy => {
  const n = askedIn[x].length;
  return { id: `special.${x}`, kind: 'special', special: x, goals: [Math.ceil(n / 4), Math.ceil((n * 2) / 3), n] };
});
/** With the special games, where they are at hand. */
export type Everything = AllProgress & Partial<Record<OwnSpecial, Progress>>;

/** The later ones build on the earlier ones: a game is finished with gold on every continent, everything with gold in all basic trophies. */
export const trophies: Trophy[] = [
  ...basic,
  featTrophy('brutal'),  // not needed for platinum: nobody has to play on that level
  ...special,
  ...modes.map((mode): Trophy => ({ id: `${mode}.all`, kind: 'mode', mode, goals: [regions.length] })),
  { id: 'platinum', kind: 'platinum', goals: [basic.length] },
];
export const MEDALS = trophies.reduce((n, t) => n + t.goals.length, 0);

/** The medal for reaching the first n goals. */
const tierAt = (t: Trophy, n: number): Tier => (n === 0 ? 0 : t.kind === 'platinum' ? 4 : t.kind === 'mode' ? 3 : n) as Tier;
/** The next medal and its goal; null once the best one is won. */
export function nextMedal(t: Trophy, tier: Tier): { tier: Tier; goal: number } | null {
  const i = t.goals.findIndex((_, k) => tierAt(t, k + 1) > tier);
  return i < 0 ? null : { tier: tierAt(t, i + 1), goal: t.goals[i] as number };
}
/** Basic trophies that a finished game or platinum is made of. */
export const partsOf = (t: Trophy): Trophy[] => (t.kind === 'platinum' ? basic : t.kind === 'mode' ? basic.filter((x) => x.kind === 'region' && x.mode === t.mode) : []);

export function valueOf(t: Trophy, progress: Everything, stats: Stats, earned: Earned): number {
  if (t.kind === 'special') { const p = progress[t.special] ?? {}; return askedIn[t.special].filter((x) => statusOf(p, x.id) === 'known').length; }
  if (t.kind === 'mode' || t.kind === 'platinum') return partsOf(t).filter((x) => earned[x.id] === 3).length;
  if (t.kind === 'region') return countCountries(progress[t.mode], t.mode, 'known', t.region);
  if (t.feat === 'known') return modes.reduce((n, m) => n + countCountries(progress[m], m, 'known'), 0);
  if (t.feat === 'small') return modes.reduce((n, m) => n + [...SMALL].filter((id) => statusOf(progress[m], id) === 'known').length, 0);
  return stats[t.feat];
}

/** Highest tier reached per trophy. */
export type Earned = Record<string, Tier>;

/** Special games opened with a code are kept beside the medals, so they stay with the player everywhere. They are no medals. */
export const CODE = 'code.';
const openedByCode = (e: Record<string, unknown>): Earned => Object.fromEntries(Object.keys(e).filter((k) => k.startsWith(CODE) && e[k]).map((k) => [k, 1]));

/** The brutal level is kept the same way once it has opened. */
const BRUTAL = `${CODE}brutal`;
export const brutalOpen = (e: Earned) => Boolean(e[BRUTAL]);

/** Tiers only ever go up: a trophy stays even if a country is later forgotten. */
export function award(earned: Earned, progress: Everything, stats: Stats): Earned {
  const out: Earned = openedByCode(earned);
  if (stats.brutal > 0 || earnsBrutal(progress)) out[BRUTAL] = 1;
  for (const t of trophies) {
    const v = valueOf(t, progress, stats, out);
    out[t.id] = Math.max(earned[t.id] ?? 0, tierAt(t, t.goals.filter((g) => v >= g).length)) as Tier;
  }
  return out;
}

export const raised = (before: Earned, after: Earned) => trophies.filter((t) => (after[t.id] ?? 0) > (before[t.id] ?? 0)).map((t) => t.id);
export const medalCount = (e: Earned) => trophies.reduce((n, t) => n + t.goals.filter((_, i) => tierAt(t, i + 1) <= (e[t.id] ?? 0)).length, 0);

/** Playing only the smallest countries opens with this many medals. Medals are never lost, so it stays open. */
export const SMALL_AT = 10;

/** Shorter rounds do not count, nor is one that was stopped ever a flawless one, or practising one country over and over would. */
const MIN_ROUND = 5;
export function finishRound(s: Stats, r: Round): Stats {
  const n = r.outcomes.length;
  if (n < MIN_ROUND) return s;
  return {
    ...s,
    rounds: s.rounds + 1,
    perfect: s.perfect + (!r.stopped && r.outcomes.every((o) => o === 'first') ? 1 : 0),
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
  return { rounds: count(o.rounds), perfect: count(o.perfect), bestStreak: count(o.bestStreak), comebacks: count(o.comebacks), longest: count(o.longest), brutal: count(o.brutal) };
}
export function loadEarned(): Earned {
  const o = read(EARNED_KEY);
  return { ...openedByCode(o), ...Object.fromEntries(trophies.map((t) => [t.id, Math.min(count(o[t.id]), 4) as Tier])) };
}
export function saveTrophies(stats: Stats, earned: Earned): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    localStorage.setItem(EARNED_KEY, JSON.stringify(earned));
  } catch { /* no storage */ }
}
