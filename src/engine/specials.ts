import { countries, regions } from '../data';
import { neighboursOf } from '../data/borders';
import type { Mode } from '../data/modes';
import { withShape } from '../data/shapes';
import { states } from '../data/states';
import { parseProgress, statusOf, type AllProgress, type Progress } from './progress';
import { begin, ENDLESS, fromQuestions, type Level, type Round } from './round';
import { shuffle, type Rng } from './shuffle';
import { CODE, medalCount, SMALL_AT, trophies, valueOf, type Earned, type Stats, type Tier } from './trophies';

/**
 * Special games are rewards for doing well. They are listed on the trophies page, but what they are is
 * told only once they open. They count towards no trophy, so a new one never moves platinum farther away.
 */
export type SpecialId = 'small' | 'shapes' | 'neighbours' | 'states';
export const specials: SpecialId[] = ['small', 'shapes', 'neighbours', 'states'];
/** These have a record of their own; the smallest countries belong to the ordinary games. */
export type OwnSpecial = Exclude<SpecialId, 'small'>;
export type SpecialProgress = Record<OwnSpecial, Progress>;

/** What is asked in each: the states, and countries that have a neighbour. */
export const askedIn: Record<OwnSpecial, { id: string; easy: boolean }[]> = {
  states,
  shapes: withShape,
  neighbours: countries.filter((c) => neighboursOf(c.id).length > 0),
};

/** The medal that opens the states: silver from the map of North America. */
const STATES_BY = trophies.find((t) => t.id === 'find.north-america')!;
const SILVER: Tier = 2;
/** Neighbours open with silver from the map of this many continents, shapes with silver from the flags. */
const CONTINENTS = 2;
const silvers = (mode: Mode, earned: Earned) => trophies.filter((t) => t.kind === 'region' && t.mode === mode && (earned[t.id] ?? 0) >= SILVER).length;

/** How far the player is from opening it. */
export function towards(s: SpecialId, progress: AllProgress, stats: Stats, earned: Earned): { n: number; goal: number } {
  const [n, goal] = s === 'small' ? [medalCount(earned), SMALL_AT] : s === 'neighbours' ? [silvers('find', earned), CONTINENTS] : s === 'shapes' ? [silvers('flags', earned), CONTINENTS]
    : [valueOf(STATES_BY, progress, stats, earned), STATES_BY.goals[SILVER - 1]!];
  return { n: Math.min(n, goal), goal };
}
/** Medals are never lost, so what has opened stays open. */
export const isOpen = (s: SpecialId, earned: Earned): boolean => Boolean(earned[CODE + s]) || (
  s === 'small' ? medalCount(earned) >= SMALL_AT : s === 'neighbours' ? silvers('find', earned) >= CONTINENTS : s === 'shapes' ? silvers('flags', earned) >= CONTINENTS : (earned[STATES_BY.id] ?? 0) >= SILVER);

/** The codes themselves are not here, so that looking at the source does not give them away. */
const BY_CODE: Record<number, SpecialId[]> = {
  1313987585: ['shapes'],
  1337626422: ['small'],
  2046979368: ['neighbours'],
  1618867883: ['states'],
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
export function specialRound(s: OwnSpecial, p: Progress, level: Level, wanted: number, rng: Rng = Math.random): Round {
  const all = shuffle(askedIn[s], rng);
  const age = (id: string) => p[id]?.seen ?? 0;
  const ids = (status: string) => all.filter((x) => statusOf(p, x.id) === status);
  const learning = ids('learning').map((x) => x.id).sort((a, b) => age(a) - age(b));
  const fresh = ids('unseen').sort((a, b) => (level === 'easy' ? Number(b.easy) - Number(a.easy) : 0)).map((x) => x.id);
  const known = ids('known').map((x) => x.id).sort((a, b) => age(a) - age(b));
  const mixed: string[] = [];
  while (learning.length + fresh.length > 0) mixed.push(...learning.splice(0, 1), ...fresh.splice(0, 1));
  return specialFrom(s, shuffle([...mixed, ...known].slice(0, wanted === ENDLESS ? 15 : wanted), rng), level, rng);
}
/** These have no brutal level of their own, so it is played as hard. */
export function specialFrom(s: OwnSpecial, ids: string[], level: Level, rng: Rng = Math.random): Round {
  const r = fromQuestions({ mode: 'find', level: level === 'brutal' ? 'hard' : level, regions: s === 'states' ? ['north-america'] : regions }, ids, rng);
  return begin({ ...r, special: s }, rng);
}

const key = (s: OwnSpecial) => `maapeli.progress.${s}`;
export function loadSpecials(): SpecialProgress {
  const load = (s: OwnSpecial): Progress => { try { return parseProgress(JSON.parse(localStorage.getItem(key(s)) ?? 'null'), askedIn[s]); } catch { return {}; } };
  return { states: load('states'), neighbours: load('neighbours'), shapes: load('shapes') };
}
export function saveSpecial(s: OwnSpecial, p: Progress): void {
  try { localStorage.setItem(key(s), JSON.stringify(p)); } catch { /* no storage */ }
}
