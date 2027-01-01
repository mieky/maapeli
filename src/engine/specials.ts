import { country, regions, type RegionId } from '../data';
import { language } from '../data/hello';
import { askedIn, ownSpecials, type OwnSpecial } from '../data/specials';
import type { Mode } from '../data/modes';
import { parseProgress, statusOf, type AllProgress, type Progress } from './progress';
import { begin, ENDLESS, fromQuestions, type Level, type Round } from './round';
import { shuffle, type Rng } from './shuffle';
import { CODE, medalCount, SMALL_AT, trophies, valueOf, type Earned, type Everything, type Stats, type Tier } from './trophies';

/**
 * Special games are rewards for doing well. They are listed on the trophies page, but what they are is
 * told only once they open. They have trophies of their own, which platinum does not need, so a new one never moves it farther away.
 */
export { askedIn, type OwnSpecial };
export type SpecialId = 'small' | 'shapes' | 'neighbours' | 'bigger' | 'hello' | 'states';
export const specials: SpecialId[] = ['small', 'shapes', 'neighbours', 'bigger', 'hello', 'states'];
export type SpecialProgress = Record<OwnSpecial, Progress>;

/** The medal that opens the states: silver from the map of North America. */
const STATES_BY = trophies.find((t) => t.id === 'find.north-america')!;
const SILVER: Tier = 2;
/** These open with silver from this many continents in one of the games. */
const OPENED_BY = { neighbours: 'find', shapes: 'flags', bigger: 'capitals', hello: 'landmarks' } as const satisfies Partial<Record<SpecialId, Mode>>;
const CONTINENTS = 2;
const silvers = (mode: Mode, earned: Earned) => trophies.filter((t) => t.kind === 'region' && t.mode === mode && (earned[t.id] ?? 0) >= SILVER).length;

/** How far the player is from opening it. */
export function towards(s: SpecialId, progress: AllProgress, stats: Stats, earned: Earned): { n: number; goal: number } {
  const [n, goal] = s === 'small' ? [medalCount(earned), SMALL_AT] : s !== 'states' ? [silvers(OPENED_BY[s], earned), CONTINENTS]
    : [valueOf(STATES_BY, progress, stats, earned), STATES_BY.goals[SILVER - 1]!];
  return { n: Math.min(n, goal), goal };
}
/** Medals are never lost, so what has opened stays open. */
export const isOpen = (s: SpecialId, earned: Earned): boolean => Boolean(earned[CODE + s]) || (
  s === 'small' ? medalCount(earned) >= SMALL_AT : s !== 'states' ? silvers(OPENED_BY[s], earned) >= CONTINENTS : (earned[STATES_BY.id] ?? 0) >= SILVER);

/** The codes themselves are not here, so that looking at the source does not give them away. */
const BY_CODE: Record<number, SpecialId[]> = {
  1313987585: ['shapes'],
  1337626422: ['small'],
  2046979368: ['neighbours'],
  1618867883: ['states'],
  2873374244: ['bigger'],
  2052941329: ['hello'],
  1118474610: specials,
};
function sumOf(text: string): number {
  let h = 0x5eaf00d;
  for (const b of new TextEncoder().encode(text)) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h;
}
/** A link opens a game too: maapeli.mike.fi/#koodi=... */
export const codeInLink = (text: string): string | null => {
  const found = /#(?:koodi|code)=([^\s&#]+)/i.exec(text)?.[1];
  try { return found === undefined ? null : decodeURIComponent(found); } catch { return null; }
};
/** What a code, or a link with one, opens; null when it is no code. */
export const openedWith = (code: string): SpecialId[] | null => BY_CODE[sumOf((codeInLink(code) ?? code).replace(/\s/g, '').toUpperCase())] ?? null;
export const withOpened = (earned: Earned, ids: SpecialId[]): Earned => ({ ...earned, ...Object.fromEntries(ids.map((x) => [CODE + x, 1 as Tier])) });

export const knownIn = (s: OwnSpecial, p: Progress) => askedIn[s].filter((x) => statusOf(p, x.id) === 'known').length;

/** Those being learned and new ones by turns, then the known ones, the longest unasked first. The easy level begins with the best known. */
export function specialPlan(s: OwnSpecial, p: Progress, level: Level, rng: Rng = Math.random): string[] {
  const all = shuffle(askedIn[s], rng);
  const age = (id: string) => p[id]?.seen ?? 0;
  const ids = (status: string) => all.filter((x) => statusOf(p, x.id) === status);
  const learning = ids('learning').map((x) => x.id).sort((a, b) => age(a) - age(b));
  const fresh = ids('unseen').sort((a, b) => (level === 'easy' ? Number(b.easy) - Number(a.easy) : 0)).map((x) => x.id);
  const known = ids('known').map((x) => x.id).sort((a, b) => age(a) - age(b));
  const mixed: string[] = [];
  while (learning.length + fresh.length > 0) mixed.push(...learning.splice(0, 1), ...fresh.splice(0, 1));
  return [...mixed, ...known];
}
export const specialRound = (s: OwnSpecial, p: Progress, level: Level, wanted: number, rng: Rng = Math.random): Round =>
  specialFrom(s, shuffle(specialPlan(s, p, level, rng).slice(0, wanted === ENDLESS ? 15 : wanted), rng), level, rng);

/** On these continents: a language where it is spoken, the states in North America. */
const isIn = (s: OwnSpecial, id: string, where: RegionId[]): boolean =>
  (s === 'states' ? where.includes('north-america') : (s === 'hello' ? language(id).countries : [id]).some((x) => where.includes(country(x).region)));
/** What the special games that are open bring to a mixed round. */
export const extrasFor = (earned: Earned, all: SpecialProgress, level: Level, where: RegionId[], rng: Rng = Math.random): Partial<Record<OwnSpecial, string[]>> =>
  Object.fromEntries(ownSpecials.filter((s) => isOpen(s, earned)).map((s) => [s, specialPlan(s, all[s], level, rng).filter((id) => isIn(s, id, where))]));
/** These have no brutal level of their own, so it is played as hard. */
export function specialFrom(s: OwnSpecial, ids: string[], level: Level, rng: Rng = Math.random): Round {
  const r = fromQuestions({ mode: 'find', level: level === 'brutal' ? 'hard' : level, regions: s === 'states' ? ['north-america'] : regions }, ids, rng);
  return begin({ ...r, special: s }, rng);
}

const key = (s: OwnSpecial) => `maapeli.progress.${s}`;
export function loadSpecials(): SpecialProgress {
  const load = (s: OwnSpecial): Progress => { try { return parseProgress(JSON.parse(localStorage.getItem(key(s)) ?? 'null'), askedIn[s]); } catch { return {}; } };
  return { states: load('states'), neighbours: load('neighbours'), shapes: load('shapes'), bigger: load('bigger'), hello: load('hello') };
}
export function saveSpecial(s: OwnSpecial, p: Progress): void {
  try { localStorage.setItem(key(s), JSON.stringify(p)); } catch { /* no storage */ }
}

/** The special games get a place of their own once one is open, or at least half way there. */
export const specialsInSight = (progress: Everything, stats: Stats, earned: Earned): boolean =>
  specials.some((x) => { if (isOpen(x, earned)) return true; const { n, goal } = towards(x, progress, stats, earned); return n * 2 >= goal; });
