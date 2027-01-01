import { regions } from '../data';
import { askedIn, type OwnSpecial } from '../data/specials';
import type { Mode } from '../data/modes';
import { isShaky, parseProgress, statusOf, type AllProgress, type Progress } from './progress';
import { begin, fromQuestions, type Level, type Round } from './round';
import { shuffle, type Rng } from './shuffle';
import { CODE, medalCount, SMALL_AT, trophies, valueOf, type Earned, type Everything, type Stats, type Tier } from './trophies';

/**
 * Special games are rewards for doing well. They are listed on the trophies page, but what they are is
 * told only once they open. They have trophies of their own, which platinum does not need, so a new one never moves it farther away.
 */
export { askedIn, type OwnSpecial };
export type SpecialId = 'small' | 'shapes' | 'neighbours' | 'bigger' | 'hello' | 'history' | 'states' | 'nature';
/** From the countries on the map to the wider world, and much as they open. */
export const specials: SpecialId[] = ['small', 'neighbours', 'shapes', 'bigger', 'states', 'hello', 'history', 'nature'];
export type SpecialProgress = Record<OwnSpecial, Progress>;

/** The medal that opens the states: silver from the map of North America. */
const STATES_BY = trophies.find((t) => t.id === 'find.north-america')!;
const SILVER: Tier = 2;
/** These open with silver from this many continents in one of the games. */
const OPENED_BY = { neighbours: 'find', shapes: 'flags', bigger: 'capitals', hello: 'landmarks', history: 'landmarks', nature: 'find' } as const satisfies Partial<Record<SpecialId, Mode>>;
const continentsFor = (s: SpecialId) => (s === 'history' || s === 'nature' ? 3 : 2);
const silvers = (mode: Mode, earned: Earned) => trophies.filter((t) => t.kind === 'region' && t.mode === mode && (earned[t.id] ?? 0) >= SILVER).length;

/** How far the player is from opening it. */
export function towards(s: SpecialId, progress: AllProgress, stats: Stats, earned: Earned): { n: number; goal: number } {
  const [n, goal] = s === 'small' ? [medalCount(earned), SMALL_AT] : s !== 'states' ? [silvers(OPENED_BY[s], earned), continentsFor(s)]
    : [valueOf(STATES_BY, progress, stats, earned), STATES_BY.goals[SILVER - 1]!];
  return { n: Math.min(n, goal), goal };
}
/** Medals are never lost, so what has opened stays open. */
export const isOpen = (s: SpecialId, earned: Earned): boolean => Boolean(earned[CODE + s]) || (
  s === 'small' ? medalCount(earned) >= SMALL_AT : s !== 'states' ? silvers(OPENED_BY[s], earned) >= continentsFor(s) : (earned[STATES_BY.id] ?? 0) >= SILVER);

/** A code opens a game at once. Once open, the game tells its code, to give to a friend. Listed in the README too. */
export const CODES: Record<SpecialId, string> = { small: 'MURU', neighbours: 'AITA', shapes: 'VARJO', bigger: 'NORSU', states: 'TILKKU', hello: 'PAPUKAIJA', history: 'TIIMALASI', nature: 'PURO' };
const ALL = 'KOMPASSI';
/** A link opens a game too: maapeli.mike.fi/#koodi=... */
export const codeInLink = (text: string): string | null => {
  const found = /#(?:koodi|code)=([^\s&#]+)/i.exec(text)?.[1];
  try { return found === undefined ? null : decodeURIComponent(found); } catch { return null; }
};
/** What a code, or a link with one, opens; null when it is no code. */
export function openedWith(text: string): SpecialId[] | null {
  const code = (codeInLink(text) ?? text).replace(/\s/g, '').toUpperCase();
  const ids = code === ALL ? specials : specials.filter((x) => CODES[x] === code);
  return ids.length > 0 ? ids : null;
}
export const withOpened = (earned: Earned, ids: SpecialId[]): Earned => ({ ...earned, ...Object.fromEntries(ids.map((x) => [CODE + x, 1 as Tier])) });

export const knownIn = (s: OwnSpecial, p: Progress) => askedIn[s].filter((x) => statusOf(p, x.id) === 'known').length;

/** Questions on a round of a special game. */
export const SPECIAL_ROUND = 10;
/** Every how manieth question is one already known: the easy level is half familiar, the hard one mostly about what is not known yet. */
const FAMILIAR_EVERY = { easy: 2, hard: 5 };

/** These have no brutal level of their own, so it is played as hard. */
export const specialLevel = (level: Level): 'easy' | 'hard' => (level === 'easy' ? 'easy' : 'hard');

/**
 * Known ones among those still unsure and new ones, which come by turns. What is known or unsure comes the longest unasked
 * first, and on the easy level new ones start from the best known.
 */
export function specialPlan(s: OwnSpecial, p: Progress, level: Level, rng: Rng = Math.random): string[] {
  const every = FAMILIAR_EVERY[specialLevel(level)];
  const all = shuffle(askedIn[s], rng);
  const sure = (id: string) => statusOf(p, id) === 'known' && !isShaky(p, id);
  const met = all.filter((x) => p[x.id]).map((x) => x.id).sort((a, b) => (p[a]!.seen ?? 0) - (p[b]!.seen ?? 0));
  const known = met.filter(sure);
  const unsure = met.filter((id) => !sure(id));
  const fresh = all.filter((x) => !p[x.id]).sort((a, b) => (level === 'easy' ? Number(b.easy) - Number(a.easy) : 0)).map((x) => x.id);
  const out: string[] = [];
  let asked = 0;  // of those not known
  while (out.length < all.length) {
    const open = asked % 2 === 0 ? [unsure, fresh] : [fresh, unsure];
    const from = (out.length % every === 0 ? [known, ...open] : [...open, known]).find((x) => x.length > 0)!;
    if (from !== known) asked++;
    out.push(from.shift()!);
  }
  return out;
}
export const specialRound = (s: OwnSpecial, p: Progress, level: Level, rng: Rng = Math.random): Round =>
  specialFrom(s, specialPlan(s, p, level, rng).slice(0, SPECIAL_ROUND), level, rng);

export function specialFrom(s: OwnSpecial, ids: string[], level: Level, rng: Rng = Math.random): Round {
  const r = fromQuestions({ mode: 'find', level: specialLevel(level), regions: s === 'states' ? ['north-america'] : regions }, ids, rng);
  return begin({ ...r, special: s }, rng);
}

const key = (s: OwnSpecial) => `maapeli.progress.${s}`;
export function loadSpecials(): SpecialProgress {
  const load = (s: OwnSpecial): Progress => { try { return parseProgress(JSON.parse(localStorage.getItem(key(s)) ?? 'null'), askedIn[s]); } catch { return {}; } };
  return { states: load('states'), neighbours: load('neighbours'), shapes: load('shapes'), bigger: load('bigger'), hello: load('hello'), history: load('history'), nature: load('nature') };
}
export function saveSpecial(s: OwnSpecial, p: Progress): void {
  try { localStorage.setItem(key(s), JSON.stringify(p)); } catch { /* no storage */ }
}

/** The special games get a place of their own once one is open, or at least half way there. */
export const specialsInSight = (progress: Everything, stats: Stats, earned: Earned): boolean =>
  specials.some((x) => { if (isOpen(x, earned)) return true; const { n, goal } = towards(x, progress, stats, earned); return n * 2 >= goal; });
