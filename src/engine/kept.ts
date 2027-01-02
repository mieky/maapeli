import { read, write } from './storage';

// The game is saved only on this device. Who has learned a lot is told so, and that a link keeps it safe.

/** For each player here, by id: how much they knew when they last said they had read it, or copied their link. Stays on the device. */
const KEY = 'reminded';
/** Known in all the games together: some eight rounds, when there is something to lose. */
const FIRST = 50;
/** The link holds what there was when it was copied, so it is told again, but seldom. */
const AGAIN = 100;

const all = (): Record<string, unknown> => { const o = read(KEY); return typeof o === 'object' && o !== null && !Array.isArray(o) ? o as Record<string, unknown> : {}; };

export function shouldRemind(id: string, known: number): boolean {
  const at = all()[id];
  return known >= (typeof at === 'number' ? at + AGAIN : FIRST);
}
export const markKept = (id: string, known: number): void => write(KEY, { ...all(), [id]: known });
