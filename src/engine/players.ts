// Several players on one device. The one playing has their things under the ordinary keys, as if alone;
// the others' are kept aside, each in one bundle. Language, looks and sounds belong to the device.
import type { Stored } from '../move';
import { PREFIX } from './storage';

/** `ids[0]` is the player's own; the others came from devices where the same player had started separately. */
export interface Player { ids: string[]; name: string; color?: number }
interface Book { now: string; all: Player[] }

const BOOK = `${PREFIX}players`;
const aside = (id: string) => `${PREFIX}player.${id}`;
const OWN = /^maapeli\.(progress\.\w+|stats|trophies|landmarks|settings|shown)$/;
/** Made anew from what the player has, when that changes other than by playing. */
const SHOWN = `${PREFIX}shown`;
export const MAX_NAME = 20;
/** How many colours there are to choose from. */
export const COLORS = 8;
/** By chance, but one that nobody else here has. */
function freeColor(all: Player[]): number {
  const free = Array.from({ length: COLORS }, (_, i) => i).filter((i) => !all.some((p, k) => (p.color ?? k % COLORS) === i));
  return free[Math.floor(Math.random() * free.length)] ?? Math.floor(Math.random() * COLORS);
}
export const tidy = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

/** By chance and not from the name: two players may share a name, and a name may change. */
const newId = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => (b % 36).toString(36)).join('');

const isPlayer = (p: unknown): p is Player => {
  const o = p as Player | null;
  return typeof o === 'object' && o !== null && typeof o.name === 'string' && Array.isArray(o.ids) && o.ids.length > 0 && o.ids.every((x) => typeof x === 'string');
};
function load(): Book {
  try {
    const b = JSON.parse(localStorage.getItem(BOOK) ?? 'null') as Book | null;
    const all = Array.isArray(b?.all) ? b.all.filter(isPlayer) : [];
    if (b && all.some((p) => p.ids[0] === b.now)) {
      // Still aside although playing: the page was closed in the middle of a change
      if (localStorage.getItem(aside(b.now)) !== null) bringBack(b.now);
      return { now: b.now, all };
    }
  } catch { /* begins anew below */ }
  // Whoever has played here so far becomes the first player
  const first: Player = { ids: [newId()], name: '', color: freeColor([]) };
  // Should the list ever be lost, those kept aside are still found
  const others = Object.keys({ ...localStorage }).filter((k) => k.startsWith(aside(''))).map((k): Player => ({ ids: [k.slice(aside('').length)], name: '' }));
  const book = { now: first.ids[0]!, all: [first, ...others] };
  keepCopy('first', ownNow());
  try { save(book); } catch { /* no storage */ }
  return book;
}
/** Not used by the game: for bringing things back by hand if something ever goes wrong. */
export function keepCopy(why: 'first' | 'joined' | 'removed', things: Stored): void {
  if (Object.keys(things).length === 0) return;
  try { localStorage.setItem(`${PREFIX}copy.${why}`, JSON.stringify(things)); } catch { /* no room: goes on without */ }
}
const save = (b: Book) => localStorage.setItem(BOOK, JSON.stringify(b));
const ownKeys = () => Object.keys({ ...localStorage }).filter((k) => OWN.test(k));
const ownNow = (): Stored => Object.fromEntries(ownKeys().map((k) => [k, localStorage.getItem(k)!]));

const bundle = (id: string): Stored => {
  try {
    const o = JSON.parse(localStorage.getItem(aside(id)) ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(Object.entries(o).filter(([k, v]) => OWN.test(k) && typeof v === 'string')) as Stored;
  } catch { return {}; }
};
function bringBack(id: string): void {
  const theirs = bundle(id);
  for (const k of ownKeys()) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(theirs)) localStorage.setItem(k, v);
  localStorage.removeItem(aside(id));
}

export const players = (): Player[] => load().all;
export const playing = (): Player => { const b = load(); return b.all.find((p) => p.ids[0] === b.now)!; };
/** Those from before there was a choice have one by their place. */
export const colorOf = (p: Player): number => (p.color ?? Math.max(0, load().all.findIndex((x) => x.ids[0] === p.ids[0]))) % COLORS;
export const isPlaying = (p: Player) => p.ids[0] === load().now;

/** Everything a player has on this device. */
export const belongings = (p: Player): Stored => (isPlaying(p) ? ownNow() : bundle(p.ids[0]!));

/** The page must be loaded again after this. */
export function switchTo(p: Player): void {
  const book = load();
  const id = p.ids[0]!;
  if (id === book.now || !book.all.some((x) => x.ids[0] === id)) return;
  // A safe copy before anything else. If the page closes half-way, load() finishes the change
  try {
    localStorage.setItem(aside(book.now), JSON.stringify(ownNow()));
    save({ ...book, now: id });
  } catch (e) {
    localStorage.removeItem(aside(book.now));
    throw e;
  }
  bringBack(id);
}

export function addPlayer(name: string, ids: string[] = [newId()], color?: number): Player {
  const book = load();
  const p: Player = { ids, name: tidy(name), color: color ?? freeColor(book.all) };
  save({ ...book, all: [...book.all, p] });
  return p;
}
export function change(p: Player, to: Partial<Player>): void {
  const book = load();
  save({ ...book, all: book.all.map((x) => (x.ids[0] === p.ids[0] ? { ...x, ...(to.color !== undefined ? { color: to.color } : {}), name: tidy(to.name ?? x.name), ids: [...new Set([...x.ids, ...(to.ids ?? [])])] } : x)) });
}
export const hasPlayed = (p: Player) => Object.entries(belongings(p)).some(([k, v]) => k.startsWith(`${PREFIX}progress.`) && v !== '{}');
/** Never the one playing. With `into`, that player is from now on known by the removed one's ids too. */
export function removePlayer(p: Player, into?: Player): void {
  const book = load();
  const id = p.ids[0]!;
  if (id === book.now || into?.ids[0] === id) return;
  keepCopy('removed', bundle(id));
  const all = book.all.filter((x) => x.ids[0] !== id);
  save({ ...book, all: all.map((x) => (x.ids[0] === into?.ids[0] ? { ...x, ids: [...new Set([...x.ids, ...p.ids])], name: x.name || p.name } : x)) });
  localStorage.removeItem(aside(id));
}
export function putAside(p: Player, news: Stored): void {
  if (isPlaying(p)) {
    for (const [k, v] of Object.entries(news)) localStorage.setItem(k, v);
    localStorage.removeItem(SHOWN);
    return;
  }
  const { [SHOWN]: _, ...all } = { ...belongings(p), ...news };
  localStorage.setItem(aside(p.ids[0]!), JSON.stringify(all));
}
