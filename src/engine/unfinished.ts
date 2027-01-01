// The round being played, kept so that it goes on where it was if the page is loaded again in the middle of it: a phone
// closes pages in the background to save memory, and an update in one tab loads the others again too.
import { PREFIX } from '../move';
import { playing } from './players';
import { isFinished, type Round } from './round';

const KEY = `${PREFIX}unfinished`;
/** To be raised when a round kept by an older version could no longer be played. */
const FORMAT = 1;
/** After a longer break one rather begins from the home page. */
const FRESH_MS = 2 * 60 * 60 * 1000;

/** The round and what the app knows about it. */
export interface Unfinished { round: Round; free: boolean; won: string[]; opened: string[] }
interface Kept extends Unfinished { format: number; at: number; player: string }

const texts = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');
export function parseUnfinished(raw: unknown, player: string, now = Date.now()): Unfinished | null {
  const k = raw as Kept | null;
  if (typeof k !== 'object' || k === null || k.format !== FORMAT || k.player !== player || !(now - k.at < FRESH_MS)) return null;
  const r = k.round;
  if (typeof r !== 'object' || r === null || ![r.questions, r.outcomes, r.options, r.hint, r.wrong, r.regions, k.won, k.opened].every(texts)) return null;
  if (!Number.isInteger(r.index) || !r.questions[r.index] || isFinished(r)) return null;
  return { round: r, free: k.free === true, won: k.won, opened: k.opened };
}

export function keepUnfinished(x: Unfinished | null): void {
  try {
    if (!x || isFinished(x.round)) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ ...x, format: FORMAT, at: Date.now(), player: playing().ids[0]! } satisfies Kept));
  } catch { /* no storage */ }
}

let taken: Unfinished | null | undefined;
/** Removed as it is read, and kept again once it is on screen: should it ever break the page, it does so only once. */
export function takeUnfinished(): Unfinished | null {
  if (taken !== undefined) return taken;
  try {
    taken = parseUnfinished(JSON.parse(localStorage.getItem(KEY) ?? 'null'), playing().ids[0]!);
    localStorage.removeItem(KEY);
  } catch { taken = null; }
  return taken;
}
