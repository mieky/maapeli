// Moving to another address. Browsers store progress separately for each address, so the game
// at the old one hands it over in the link when the new one is ready. Nothing is deleted.
import { modes } from './data/modes';
import { recordOf } from './data/specials';
import { parseProgress, statusOf, type Progress } from './engine/progress';

const OLD_HOST = 'mieky.github.io';
const NEW_HOME = 'https://maapeli.mike.fi/';
const MARK = '#move=';
export const PREFIX = 'maapeli.';

export type Stored = Record<string, string>;
type Bag = Record<string, unknown>;

const json = (s: string | undefined): unknown => { try { return JSON.parse(s ?? 'null'); } catch { return null; } };
const bag = (s: string | undefined): Bag => { const v = json(s); return typeof v === 'object' && v !== null ? v as Bag : {}; };

/** What to store here when `from` arrives: nothing learned at either address is lost, and choices made here stay. */
/** Counted over rounds, so two separate histories add up. The rest are records, and the best one stays. */
const COUNTED = ['rounds', 'perfect', 'comebacks', 'brutal'];
/**
 * `apart`: the two have been played separately until now, so what either knows is known and rounds add up.
 * Otherwise they share a history, which must not be counted twice, and the later answer tells what is known.
 */
export function merge(here: Stored, from: Stored, apart = false): Stored {
  const out: Stored = {};
  const both = (key: string, join: (a: string | undefined, b: string) => unknown) => {
    const b = from[PREFIX + key];
    if (typeof b === 'string') out[PREFIX + key] = JSON.stringify(join(here[PREFIX + key], b));
  };
  for (const m of [...modes, 'states', 'neighbours', 'shapes', 'bigger', 'hello', 'history', 'nature']) {
    const places = recordOf(m);
    both(`progress.${m}`, (a, b) => {
      const [mine, theirs] = [parseProgress(json(a), places), parseProgress(json(b), places)];
      const all: Progress = { ...mine };
      for (const [id, e] of Object.entries(theirs)) {
        const old = mine[id];
        // The later answer tells what the player knows now
        const knows = (x: typeof e, y: typeof e) => apart && statusOf({ [id]: x }, id) === 'known' && statusOf({ [id]: y }, id) !== 'known';
        const latest = old && (knows(old, e) || (!knows(e, old) && (old.seen ?? 0) >= (e.seen ?? 0))) ? old : e;
        all[id] = old?.hard || e.hard ? { ...latest, hard: true } : latest;
      }
      return all;
    });
  }
  for (const key of ['stats', 'trophies']) {
    both(key, (a, b) => {
      const all = bag(a);
      for (const [k, v] of Object.entries(bag(b))) {
        if (typeof v !== 'number') continue;
        const mine = typeof all[k] === 'number' ? all[k] : 0;
        all[k] = apart && key === 'stats' && COUNTED.includes(k) ? mine + v : Math.max(v, mine);
      }
      return all;
    });
  }
  both('landmarks', (a, b) => [...new Set([json(a), json(b)].flatMap((x) => (Array.isArray(x) ? x : [])))]);
  for (const key of ['settings', 'lang', 'theme', 'sound'].map((k) => PREFIX + k)) {
    if (here[key] === undefined && typeof from[key] === 'string') out[key] = from[key];
  }
  return out;
}

export const through = async (bytes: Uint8Array<ArrayBuffer>, by: GenericTransformStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());

/** The kind that needs no escaping in a link. */
export function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const fromBase64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Packed for a link. The first letter tells whether the browser could compress it. */
export async function pack(s: Stored): Promise<string> {
  const plain = new TextEncoder().encode(JSON.stringify(s));
  const zip = typeof CompressionStream !== 'undefined';
  const bytes = zip ? await through(plain, new CompressionStream('gzip')) : plain;
  return (zip ? 'z' : 'p') + toBase64(bytes);
}
export async function unpack(packed: string): Promise<Stored> {
  const bytes = fromBase64(packed.slice(1));
  const plain = packed[0] === 'z' ? await through(bytes, new DecompressionStream('gzip')) : bytes;
  return bag(new TextDecoder().decode(plain)) as Stored;
}

export const stored = (): Stored => Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => k.startsWith(PREFIX))) as Stored;

/** At the old address: goes to the new one with everything stored, once the game is there. `still` is asked just before leaving. */
export async function moveAway(still: () => boolean): Promise<void> {
  if (location.hostname !== OLD_HOST) return;
  try {
    // Exists only where the game is built for the root of its own address
    const r = await fetch(`${NEW_HOME}ready.json`, { cache: 'no-store' });
    if (!r.ok || (await r.json() as Bag).game !== 'maapeli') return;
    const packed = await pack(stored());
    if (still()) location.replace(NEW_HOME + MARK + packed);
  } catch { /* not there yet, or no connection: play on here */ }
}

/** At the new address: takes in what came along. True when the page is about to load again. */
export async function arrive(): Promise<boolean> {
  if (location.hostname === OLD_HOST || !location.hash.startsWith(MARK)) return false;
  const packed = location.hash.slice(MARK.length);
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const news = merge(stored(), await unpack(packed));
    for (const [k, v] of Object.entries(news)) localStorage.setItem(k, v);
  } catch { return false; }
  location.reload();
  return true;
}
