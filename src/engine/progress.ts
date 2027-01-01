import { countries, type RegionId } from '../data';
import { askable, modes, type Mode } from '../data/modes';
import type { Level, Outcome } from './round';

const key = (mode: Mode) => `maapeli.progress.${mode}`;
const KNOWN_STREAK = 2;  // needed once a country has been missed; otherwise one is enough

export interface Entry {
  streak: number;  // first-try answers in a row
  misses: number;  // times not found on the first try
  hard?: boolean;  // found on the first try on the hard level or the brutal one at least once
  seen?: number;   // when last asked, ms; missing in records from older versions
}
/** Only countries that have been asked. Each game mode has its own record. */
export type Progress = Record<string, Entry>;
export type Status = 'unseen' | 'learning' | 'known';

export function record(p: Progress, id: string, outcome: Outcome, now = Date.now(), level: Level = 'easy'): Progress {
  const e: Entry = p[id] ?? { streak: 0, misses: 0 };
  const score = outcome === 'first' ? { streak: e.streak + 1, misses: e.misses } : { streak: 0, misses: e.misses + 1 };
  return { ...p, [id]: { ...score, seen: now, ...(e.hard || (level !== 'easy' && outcome === 'first') ? { hard: true } : {}) } };
}

export function statusOf(p: Progress, id: string): Status {
  const e = p[id];
  if (!e) return 'unseen';
  return e.streak >= (e.misses > 0 ? KNOWN_STREAK : 1) ? 'known' : 'learning';
}

const SURE_STREAK = 3;
/** How well a known country is known: 1 bronze, 2 silver (right on the hard level too), 3 gold (and three in a row). */
export function masteryOf(p: Progress, id: string): 0 | 1 | 2 | 3 {
  if (statusOf(p, id) !== 'known') return 0;
  const e = p[id]!;
  return !e.hard ? 1 : e.streak < SURE_STREAK ? 2 : 3;
}

/** All these games as one: a country is as well known as in the game where it is known best, so a new game never takes anything away. */
export function together(all: AllProgress, games: Mode[]): Progress {
  const out: Progress = {};
  const rank = (p: Progress, id: string) => masteryOf(p, id) * 1000 + Math.min(p[id]!.streak, 999);
  for (const m of games) for (const id of Object.keys(all[m])) if (!out[id] || rank(all[m], id) > rank(out, id)) out[id] = all[m][id]!;
  return out;
}

export function countCountries(p: Progress, mode: Mode, status: Status, region?: RegionId): number {
  return askable(mode).filter((c) => (!region || c.region === region) && statusOf(p, c.id) === status).length;
}

/** The brutal level opens in a game mode after this many different countries on the hard level. */
export const brutalGoal = (mode: Mode) => (mode === 'landmarks' ? 25 : 50);
export const hardCount = (p: Progress) => Object.values(p).filter((e) => e.hard).length;
export const brutalOpen = (p: Progress, mode: Mode) => hardCount(p) >= brutalGoal(mode);

/** Brutal is not even mentioned before the player has got going on the hard level in some game. */
const BRUTAL_SHOWN = 10;
export const brutalShown = (all: AllProgress) => modes.some((m) => hardCount(all[m]) >= BRUTAL_SHOWN);

/**
 * Known again, but missed so often that it is not yet to be relied on: the more misses, the longer a run of
 * right answers it takes. It counts as known all the while; it is only asked more often.
 */
const MOST_NEEDED = 5;
const needed = (e: Entry) => (e.misses >= 2 ? Math.min(MOST_NEEDED, e.misses + 1) : KNOWN_STREAK);
export const isShaky = (p: Progress, id: string): boolean => statusOf(p, id) === 'known' && p[id]!.misses >= 2 && p[id]!.streak < needed(p[id]!);

/** Missed at some point and not yet sure again: the ones not known first, and the farthest from sure before others. */
export function difficult(p: Progress): string[] {
  return Object.entries(p)
    .filter(([id]) => statusOf(p, id) === 'learning' || isShaky(p, id))
    .sort(([i, a], [j, b]) => Number(isShaky(p, i)) - Number(isShaky(p, j)) || (needed(b) - b.streak) - (needed(a) - a.streak) || b.misses - a.misses || (a.seen ?? 0) - (b.seen ?? 0))
    .map(([id]) => id);
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

export function parseProgress(raw: unknown, places: { id: string }[] = countries): Progress {
  if (typeof raw !== 'object' || raw === null) return {};
  const out: Progress = {};
  for (const c of places) {
    const e = (raw as Record<string, Partial<Entry> | undefined>)[c.id];
    if (e && isCount(e.streak) && isCount(e.misses)) {
      out[c.id] = { streak: e.streak, misses: e.misses, ...(isCount(e.seen) ? { seen: e.seen } : {}), ...(e.hard === true ? { hard: true } : {}) };
    }
  }
  return out;
}
export type AllProgress = Record<Mode, Progress>;
export function loadAll(): AllProgress {
  return Object.fromEntries(modes.map((m) => [m, loadProgress(m)])) as AllProgress;
}
function loadProgress(mode: Mode): Progress {
  try { return parseProgress(JSON.parse(localStorage.getItem(key(mode)) ?? 'null')); } catch { return {}; }
}
export function saveProgress(mode: Mode, p: Progress): void {
  try { localStorage.setItem(key(mode), JSON.stringify(p)); } catch { /* no storage */ }
}
