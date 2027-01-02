// Copying progress to another device with a link. Everything is in the part after #, which browsers
// never send to a server. The contents are packed small, lightly scrambled and sealed with a checksum:
// enough against changing them by hand or a link cut short, but no real protection.
import { isClaim, modes } from './data/modes';
import { recordOf } from './data/specials';
import { parseProgress, statusOf, type Game, type Progress } from './engine/progress';
import { markKept } from './engine/kept';
import { mulberry32 } from './engine/shuffle';
import { json, PREFIX } from './engine/storage';
import { addPlayer, belongings, change, keepCopy, playing, players, putAside, removePlayer, switchTo, type Player } from './engine/players';
import { award, medalCount, type Earned, type Everything, type Stats } from './engine/trophies';
import { fromBase64, merge, through, toBase64, type Stored } from './move';

export const MARK = '#progress=';
const VERSION = 2;  // 1 did not tell who the player is
const SECRET = 0x5eaf00d;
const HEAD = 7;  // version, 1 for compressed, salt, and four bytes of checksum

// New games go last: the place in the list tells which one it is
const GAMES = [...modes, 'states', 'neighbours', 'shapes', 'bigger', 'hello', 'history', 'nature', 'islands'] as const satisfies Game[];
const parse = (game: string, raw: unknown): Progress => parseProgress(raw, recordOf(game));

// One country: id, right in a row, misses (from A on when known on the hard level), and when last asked in ten minutes
const STARTS: Record<string, string> = { states: 'US-', hello: 'L-', history: 'H-', nature: 'N-', islands: 'I-' };
const EPOCH = Date.UTC(2026, 0, 1);
const TEN_MIN = 600_000;
const MOST = 35;
const digit = (n: number) => Math.min(n, MOST).toString(36);
const entries = (p: Progress): string => Object.entries(p).map(([id, e]) =>
  `${id.replace(/^[A-Z]+-/, '')}${digit(e.streak)}${e.hard ? digit(e.misses).toUpperCase() + '!' : digit(e.misses)}${Math.max(0, Math.floor(((e.seen ?? 0) - EPOCH) / TEN_MIN)).toString(36)}`).join(' ');
function readEntries(game: string, text: string): Progress {
  const out: Progress = {};
  for (const item of text.split(' ')) {
    const m = /^([A-Z]{2})([\da-z])([\da-zA-Z])(!?)([\da-z]+)$/.exec(item);
    if (!m) continue;
    const seen = parseInt(m[5]!, 36);
    out[(STARTS[game] ?? '') + m[1]!] = {
      streak: parseInt(m[2]!, 36), misses: parseInt(m[3]!, 36),
      ...(m[4] ? { hard: true } : {}), ...(seen > 0 ? { seen: EPOCH + seen * TEN_MIN } : {}),
    };
  }
  return parse(game, out);
}

function scramble(bytes: Uint8Array, salt: number): void {
  const next = mulberry32(SECRET ^ (salt * 7919));
  for (let i = 0; i < bytes.length; i++) bytes[i] = bytes[i]! ^ Math.floor(next() * 256);
}
function checksum(bytes: Uint8Array): number {
  let h = SECRET;
  for (const b of bytes) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h;
}

/** What has been learned and won. The device's own choices, like its language, stay behind. */
export async function toCode(s: Stored, who: Player): Promise<string> {
  const read = (key: string) => json(s[PREFIX + key]);
  const seen = read('landmarks');
  const plain = new TextEncoder().encode(JSON.stringify([
    GAMES.map((g) => entries(parse(g, read(`progress.${g}`)))),
    read('stats') ?? {}, read('trophies') ?? {},
    (Array.isArray(seen) ? seen : []).filter((x) => typeof x === 'string' && !isClaim(x)).join(' '),
    who.ids, who.name, who.color,
  ]));
  const zip = typeof CompressionStream !== 'undefined';
  const body = zip ? await through(plain, new CompressionStream('gzip')) : plain;
  const salt = body.length % 251;
  const out = new Uint8Array(HEAD + body.length);
  out.set([VERSION, zip ? 1 : 0, salt]);
  new DataView(out.buffer).setUint32(3, checksum(body));
  out.set(body, HEAD);
  scramble(out.subarray(3), salt);
  return toBase64(out);
}

export interface News { things: Stored; who: Player }
/** Throws when the code is not whole or has been changed. */
export async function fromCode(code: string): Promise<News> {
  const bytes = fromBase64(code);
  if (bytes.length <= HEAD || (bytes[0] !== VERSION && bytes[0] !== 1)) throw new Error('Unknown code');
  scramble(bytes.subarray(3), bytes[2]!);
  const body = bytes.slice(HEAD);
  if (new DataView(bytes.buffer).getUint32(3) !== checksum(body)) throw new Error('Broken code');
  const plain = bytes[1] ? await through(body, new DecompressionStream('gzip')) : body;
  const [games, stats, trophies, seen, ids = [], name = '', color] = JSON.parse(new TextDecoder().decode(plain)) as [string[], object, object, string, string[]?, string?, number?];
  const out: Stored = {};
  GAMES.forEach((g, i) => { if (games[i]) out[`${PREFIX}progress.${g}`] = JSON.stringify(readEntries(g, games[i])); });
  out[`${PREFIX}stats`] = JSON.stringify(stats);
  out[`${PREFIX}trophies`] = JSON.stringify(trophies);
  if (seen) out[`${PREFIX}landmarks`] = JSON.stringify(seen.split(' '));
  return { things: out, who: { ids, name, ...(Number.isInteger(color) ? { color: color! } : {}) } };
}

export const linkHere = async (): Promise<string> => location.origin + import.meta.env.BASE_URL + MARK + await toCode(belongings(playing()), playing());

/** The code in a link, or in text around one; null when there is none. */
export const codeIn = (text: string): string | null => /#progress=([\w-]+)/.exec(text)?.[1] ?? null;

export interface Sum { medals: number; known: number }
/** What a player has, in short. */
export function sumOf(s: Stored): Sum {
  const known = modes.reduce((n, m) => { const p = parse(m, json(s[`${PREFIX}progress.${m}`])); return n + Object.keys(p).filter((id) => statusOf(p, id) === 'known').length; }, 0);
  // Counted as when the game starts: a medal may be due for something learned before it existed
  const stats = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0, brutal: 0, ...(json(s[`${PREFIX}stats`]) as Partial<Stats> | null) };
  const progress = Object.fromEntries(GAMES.map((g) => [g, parse(g, json(s[`${PREFIX}progress.${g}`]))])) as unknown as Everything;
  return { known, medals: medalCount(award((json(s[`${PREFIX}trophies`]) ?? {}) as Earned, progress, stats)) };
}

/** The player here who is the same as in the link, if known. */
export const sameAs = (who: Player): Player | undefined => players().find((p) => p.ids.some((id) => who.ids.includes(id)));

/** What the player would have with these joined to their own. Without ids it is not known whether the two are related. */
export const together = (p: Player, things: Stored, ids: string[]): Stored =>
  ({ ...belongings(p), ...merge(belongings(p), things, ids.length > 0 && !p.ids.some((id) => ids.includes(id))) });

/** Nobody has played here yet: the one in the link moves in, without a needless empty player beside. */
export function untouched(): Player | undefined {
  const [only, ...others] = players();
  return only && others.length === 0 && only.name === '' && GAMES.every((g) => Object.keys(parse(g, json(belongings(only)[`${PREFIX}progress.${g}`]))).length === 0) ? only : undefined;
}

/**
 * Joins what came along with what that player has here, or makes a new player, who then plays on. Nothing
 * learned on either device is lost, and no other player's things are touched.
 */
export function takeIn({ things, who }: News, to?: Player): void {
  const p = to ?? addPlayer(who.name, who.ids.length > 0 ? who.ids : undefined, who.color);
  keepCopy('joined', belongings(p));
  putAside(p, together(p, things, who.ids));
  if (to) change(to, { ids: who.ids, ...(to.name === '' ? { name: who.name, ...(who.color !== undefined ? { color: who.color } : {}) } : {}) });
  switchTo(p);
  markKept(p.ids[0]!, sumOf(belongings(p)).known);  // the other device still has it
}

/** Two players on this device become one, the one playing. The other goes only once everything is safely joined. */
export function join(p: Player): void {
  const me = playing();
  if (p.ids[0] === me.ids[0]) return;
  keepCopy('joined', belongings(me));
  putAside(me, together(me, belongings(p), p.ids));
  removePlayer(p, me);
}
