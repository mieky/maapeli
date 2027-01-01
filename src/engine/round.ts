import { countries, country, regions, SMALL, type Country, type RegionId } from '../data';
import { landmark } from '../data/landmarks';
import { geoDistance } from 'd3-geo';
import { neighboursOf, unclear } from '../data/borders';
import { APART, areaOf, measure, peopleOf, smallerThan, type Measure } from '../data/sizes';
import { language } from '../data/hello';
import { happening } from '../data/history';
import { naturalThing, nature } from '../data/nature';
import { withShape } from '../data/shapes';
import type { OwnSpecial } from '../data/specials';
import { states } from '../data/states';
import { isClaim, thingsAbout, askable, identical, lookalikes, modes, type Mode } from '../data/modes';
import { difficult, isShaky, statusOf, type Progress } from './progress';
import { sample, shuffle, type Rng } from './shuffle';

/** easy guides, hard asks to recognise, brutal to remember: a map without borders, and typed answers. */
export type Level = 'easy' | 'hard' | 'brutal';
export const LEVELS: Level[] = ['easy', 'hard', 'brutal'];
/** The choices of free play. Only the level is for the main path too, which chooses the rest itself. */
export interface Settings { mode: Mode; regions: RegionId[]; level: Level; length: number; small?: boolean; /** All games in one round; `mode` is then the one chosen before. */ mixed?: boolean; /** False when the next question waits for a tap. Concerns all playing, like the level. */ auto?: boolean }  // small: only the smallest countries, in the special game

export const HINT_SIZE = 4;
/** Round length meaning "until the player stops". */
export const ENDLESS = 0;
/** On an endless round a missed country is asked again after this many others. */
const REPEAT_AFTER = 6;

/** Countries that can be asked with these settings. */
export function pool(s: Pick<Settings, 'mode' | 'regions' | 'level' | 'small'>): Country[] {
  return askable(s.mode).filter((c) => s.regions.includes(c.region) && (!s.small || SMALL.has(c.id)) && (s.level !== 'easy' || c.easy));
}

export type Outcome = 'first' | 'second' | 'missed';
/** One question of a mixed round. */
export interface Mixed { id: string; mode: Mode; level: Level }

/** Kept over a reload by unfinished.ts: raise its FORMAT if an old one would no longer do. */
export interface Round {
  /** On a mixed round, the game and level of each question; `mode` and `level` then follow the current one. */
  mix?: Mixed[];
  mode: Mode;
  level: Level;
  regions: RegionId[];
  small?: boolean;           // only the smallest countries
  endless: boolean;
  questions: string[];
  outcomes: Outcome[];       // answered questions, in order
  lap?: number;              // endless: the first question since every country was last right
  cleared?: RegionId[];      // endless: continents already right on this lap
  insist?: boolean;          // what goes wrong is asked again at the end, until it is right
  stopped?: boolean;         // ended by the player before all of it was asked
  index: number;
  phase: 'ask' | 'retry' | 'done';
  hint: string[];            // on retry: the remaining options, target included
  wrong: string[];           // wrong picks for the current question; '' = no known country
  options: string[];         // flags and capitals: the choices, target included
  shown?: string[];          // the choices of earlier questions, the latest last
  landmark: string;          // landmarks: which one of the country's is shown, or the country's own id for a claim about it
  seen?: string[];           // landmarks and claims already asked about, the latest last
  fresh?: boolean;           // new to the player: a landmark not seen before, or a country not right last time
  special?: OwnSpecial | undefined;  // a language by its greeting, US states, a neighbour of the country, the country by its outline, or the largest of a few
  neighbour?: string;        // neighbours and greetings: the right one among the options
  goal?: { trophy: string; tier: number };  // the medal this round aims at
  by?: Measure;              // sizes: what is compared
  order?: boolean;           // sizes: all are put in order, the smallest first
  taste?: boolean;           // the very first round, with a photo and not a claim
  reverse: boolean;          // flags and capitals: from the name to the flag, or from the capital to the country
}

/** The smallest countries wait until this much of the rest of their continent is known. */
const MASTERED = 0.8;
/** Meanwhile one of them comes after this many others. */
const SMALL_AFTER = 7;
const MINUTE = 60_000;
/** How freely the order by size varies: 0 would always be the same, 1 and more hardly an order at all. */
const LOOSE = 0.5;

/**
 * What to ask next, the most useful first, so that every country gets its turn: every other one is still
 * being learned, the others are new, and then known ones starting from the longest unasked.
 * New ones come roughly from the largest to the smallest of their continent, and the smallest countries
 * only now and then until the others there are known well.
 * The ones missed the most come back the soonest, and go on doing so until they are surely known.
 * The easy level starts from the best-known countries. Once all of those on a continent have
 * been asked, it brings in the rest little by little.
 */
export function plan(s: Pick<Settings, 'mode' | 'regions' | 'level' | 'small'>, progress: Progress, rng: Rng = Math.random): string[] {
  const every = pool({ ...s, level: 'hard' });
  const size = new Map<string, number>();
  const ready = new Set<RegionId>();
  for (const region of s.regions) {
    const here = every.filter((c) => c.region === region).sort((a, b) => areaOf(b.id) - areaOf(a.id));
    here.forEach((c, i) => size.set(c.id, i / here.length + rng() * LOOSE));
    const larger = here.filter((c) => !SMALL.has(c.id));
    if (larger.filter((c) => statusOf(progress, c.id) === 'known').length >= larger.length * MASTERED) ready.add(region);
  }
  const largestFirst = [...every].sort((a, b) => size.get(a.id)! - size.get(b.id)!);
  const waits = (c: Country) => SMALL.has(c.id) && !ready.has(c.region);
  const all = largestFirst.filter((c) => !waits(c));
  const isNew = (c: Country) => statusOf(progress, c.id) === 'unseen';
  const basic = (c: Country) => s.level !== 'easy' || c.easy;
  const locked = new Set(all.filter((c) => basic(c) && isNew(c)).map((c) => c.region));
  const oldestFirst = (cs: Country[]) => [...cs].sort((a, b) => (progress[a.id]?.seen ?? 0) - (progress[b.id]?.seen ?? 0));
  const known = (c: Country) => statusOf(progress, c.id) === 'known';

  // Each miss makes the time since a country was last asked count for more
  const latestAt = Math.max(0, ...Object.values(progress).map((e) => e.seen ?? 0));
  const due = (c: Country) => (latestAt + MINUTE - (progress[c.id]?.seen ?? 0)) * Math.min(progress[c.id]!.misses, 5);
  const shaky = (c: Country) => isShaky(progress, c.id);
  const learning = all.filter((c) => statusOf(progress, c.id) === 'learning' || shaky(c)).sort((a, b) => due(b) - due(a));
  const extra = all.filter((c) => isNew(c) && !basic(c) && !locked.has(c.region));
  const main = [...all.filter((c) => isNew(c) && basic(c)), ...oldestFirst(all.filter((c) => known(c) && !shaky(c)))];
  // Well-known countries come before any of the smallest on the easy level
  const waiting = largestFirst.filter(waits);
  const small = [...oldestFirst(waiting.filter((c) => !known(c) && (basic(c) || !locked.has(c.region)))), ...oldestFirst(waiting.filter(known))];

  const out: string[] = [];
  const take = (...from: Country[][]) => {
    const c = from.find((list) => list.length > 0)?.shift();
    if (c) out.push(c.id);
    if (c && small.length > 0 && out.length % (SMALL_AFTER + 1) === SMALL_AFTER) out.push(small.shift()!.id);
  };
  while (learning.length + extra.length + main.length > 0) {
    take(learning, main, extra);
    take(main, extra, learning);
    take(learning, extra, main);
    take(extra, main, learning);
  }
  return [...out, ...small.map((c) => c.id)];
}

/** The countries in `first` are asked before others, if there are any. */
export function startRound(s: Settings, progress: Progress = {}, rng: Rng = Math.random, first?: Set<string>): Round {
  const inTurn = plan(s, progress, rng);
  const planned = first ? [...inTurn.filter((id) => first.has(id)), ...inTurn.filter((id) => !first.has(id))] : inTurn;
  if (s.length === ENDLESS) return prepare(topUp({ ...fromQuestions(s, planned, rng), endless: true }, rng), rng);
  const asked = planned.slice(0, s.length);
  return fromQuestions(s, first ? asked : shuffle(asked, rng), rng);
}

export function fromQuestions(s: Pick<Settings, 'mode' | 'regions' | 'level' | 'small'>, questions: string[], rng: Rng = Math.random): Round {
  return prepare({ mode: s.mode, level: s.level, regions: s.regions, small: s.small ?? false, endless: false, questions, outcomes: [], index: 0, phase: 'ask', hint: [], wrong: [], options: [], landmark: '', reverse: false }, rng);
}

/** The first question again, once what is special about the round is known. */
export const begin = (r: Round, rng: Rng = Math.random): Round => prepare(r, rng);
/** Knowing what has been asked about, so that the first question too is a new one if there are any. */
export const startWith = (r: Round, seen: string[], rng: Rng = Math.random): Round => (r.mode === 'landmarks' ? prepare({ ...r, seen }, rng) : { ...r, seen });

type Kind = 'known' | 'unsure' | 'new';
/**
 * What a mix is made of. The easy level is gentle: half of it is familiar, and a new country comes now and then
 * between two that are known. The harder levels are mostly about what is not known yet.
 */
const GENTLE: Kind[] = ['known', 'unsure', 'new', 'known', 'unsure', 'known'];
const DEMANDING: Kind[] = ['unsure', 'new', 'unsure', 'known', 'unsure', 'new', 'unsure', 'new', 'unsure', 'known'];
/** When there are none of the wanted kind left. */
const INSTEAD: Record<'gentle' | 'demanding', Record<Kind, Kind[]>> = {
  gentle: { known: ['unsure', 'new'], unsure: ['known', 'new'], new: ['unsure', 'known'] },
  demanding: { known: ['unsure', 'new'], unsure: ['new', 'known'], new: ['unsure', 'known'] },
};
/** At most this much of a round is what went wrong in the one before. */
export const AGAIN = 0.6;

/** A continent is in hand when this much of its best-known countries is known in some game. */
const IN_HAND = 0.7;
/**
 * Where new countries come from when the game chooses: Europe first, and one more continent each time
 * all the earlier ones are in hand. The next one is where the player already knows the most.
 */
export function reach(progress: Record<Mode, Progress>): RegionId[] {
  const share = (region: RegionId) => {
    const familiar = countries.filter((c) => c.region === region && c.easy);
    return familiar.filter((c) => modes.some((m) => statusOf(progress[m], c.id) === 'known')).length / familiar.length;
  };
  const ready = regions.filter((x) => share(x) >= IN_HAND);
  const next = ready.includes('europe') ? regions.filter((x) => !ready.includes(x)).sort((a, b) => share(b) - share(a))[0] : 'europe';
  return regions.filter((x) => ready.includes(x) || x === next);
}

/** An endless mix is planned this far ahead; after that it goes back to the longest unasked. */
const LONG_MIX = 150;

/**
 * "Mix it up": all games mixed, from the chosen continents. Each country comes once, and again in
 * another game only when there are too few of them. A small continent may give fewer questions than wanted.
 * `again`: what went wrong a moment ago. It comes right after the first question.
 * `fresh`: new countries come only from these continents; the ones met before come from all of `where`.
 */
export function surprise(progress: Record<Mode, Progress>, levelOf: (m: Mode) => Level, wanted: number, where: RegionId[] = regions, rng: Rng = Math.random, small = false, again: Mixed[] = [], fresh: RegionId[] = where): Round {
  const length = wanted === ENDLESS ? LONG_MIX : wanted;
  const plans = Object.fromEntries(modes.map((m) => [m, plan({ mode: m, small, regions: where, level: levelOf(m) }, progress[m], rng)])) as Record<Mode, string[]>;
  const used = new Set<string>();
  const mix: Mixed[] = [];
  const kindOf = (m: Mode, id: string): Kind => (statusOf(progress[m], id) === 'unseen' ? 'new' : statusOf(progress[m], id) === 'known' && !isShaky(progress[m], id) ? 'known' : 'unsure');
  // A country is met on the map or as a flag before its capital or its sights are asked
  const met = (m: Mode, id: string) => m === 'find' || m === 'flags' || Boolean(progress.find[id] ?? progress.flags[id]);
  const near = new Set(countries.filter((c) => fresh.includes(c.region)).map((c) => c.id));
  const fitting = (m: Mode, left: string[]): string | undefined => {
    const gentle = levelOf(m) === 'easy';
    const cycle = gentle ? GENTLE : DEMANDING;
    // An easy round ends with something familiar, as it begins
    const wish = gentle && mix.length === length - 1 ? 'known' : cycle[mix.length % cycle.length]!;
    const free = left.filter((id) => !used.has(id));
    for (const kind of [wish, ...INSTEAD[gentle ? 'gentle' : 'demanding'][wish]]) {
      const id = free.find((x) => kindOf(m, x) === kind && (kind !== 'new' || (near.has(x) && met(m, x))));
      if (id) return id;
    }
    return free.find((x) => near.has(x));
  };
  const add = (left: string[], game: Omit<Mixed, 'id'>) => {
    const id = fitting(game.mode, left) ?? left.find((x) => !used.has(x)) ?? left.find((x) => x !== mix[mix.length - 1]?.id) ?? left[0];
    if (!id || mix.length === length) return;
    left.splice(left.indexOf(id), 1);
    used.add(id);
    mix.push({ id, ...game });
  };
  if (again.length > 0) {
    const game = shuffle([...modes], rng)[0]!;
    add(plans[game], { mode: game, level: levelOf(game) });
    for (const q of again.slice(0, Math.ceil((wanted || 15) * AGAIN))) {
      const left = plans[q.mode];
      if (!left.includes(q.id) || used.has(q.id)) continue;
      left.splice(left.indexOf(q.id), 1);
      used.add(q.id);
      mix.push({ ...q, level: levelOf(q.mode) });
    }
  }
  let before = -1;
  while (mix.length < length && mix.length > before) {
    before = mix.length;
    // Every game gets an equal share, in random order but never three times in a row
    for (const game of shuffle([...modes], rng)) {
      add(plans[game], { mode: game, level: levelOf(game) });
    }
  }
  return { ...fromMix(mix, where, rng, small), endless: wanted === ENDLESS };
}

/**
 * What is unsure in any of the games, the farthest from sure first and the games by turns. Each country comes once, in the
 * first game where its turn comes.
 */
export function unsure(progress: Record<Mode, Progress>, games: Mode[], where: RegionId[] = regions): Omit<Mixed, 'level'>[] {
  const lists = games.map((mode) => { const here = new Set(pool({ mode, regions: where, level: 'hard' }).map((c) => c.id)); return difficult(progress[mode]).filter((id) => here.has(id)).map((id) => ({ id, mode })); });
  const turns = Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) => lists.flatMap((l) => l[i] ?? [])).flat();
  return turns.filter((q, i) => turns.findIndex((x) => x.id === q.id) === i);
}
/** A round of those, where what goes wrong comes back until it is right. */
export const strengthen = (mix: Mixed[], rng: Rng = Math.random): Round => ({ ...fromMix(shuffle(mix, rng), regions, rng), insist: true });

export function fromMix(mix: Mixed[], where: RegionId[] = regions, rng: Rng = Math.random, small = false): Round {
  const first = mix[0] as Mixed;
  return prepare({ ...fromQuestions({ mode: first.mode, level: first.level, regions: where, small }, [], rng), questions: mix.map((x) => x.id), mix }, rng);
}

const OPTIONS: Record<Level, number> = { easy: 3, hard: 6, brutal: 0 };
const MAX_LOOKALIKES = 3;

/** Others of the same continent, on the easy level well-known outlines first. */
function byShape(r: Round, id: string, rng: Rng): Round {
  const others = shuffle(withShape, rng).filter((c) => c.id !== id);
  const here = others.filter((c) => c.region === country(id).region);
  const candidates = r.level === 'easy' ? [...here.filter((c) => c.easy), ...others.filter((c) => c.easy)] : [...here, ...others];
  const wrong = [...new Set(candidates.map((c) => c.id))].slice(0, OPTIONS[r.level] - 1);
  return { ...r, options: shuffle([id, ...wrong], rng) };
}

/** The asked country is the largest. On the easy level the others are well known and clearly smaller, on the hard one closer in size. */
const TO_ORDER = 4;
/** The options from the smallest to the largest. */
export const inOrder = (r: Round): string[] => { const of = measure(r.by ?? 'area'); return [...r.options].sort((a, b) => of(a) - of(b)); };
function bySize(r: Round, id: string, rng: Rng): Round {
  const easy = r.level === 'easy';
  // People less often on the easy level: an area can be guessed from the map, how many live there cannot
  const by: Measure = rng() < (easy ? 0.3 : 0.5) && smallerThan(id, APART[r.level === 'easy' ? 'easy' : 'hard'], peopleOf).length >= 6 ? 'people' : 'area';
  if (!easy && rng() < 0.5) {
    const of = measure(by);
    const row = [id];
    for (const c of shuffle(smallerThan(id, APART.order, of), rng)) {
      if (row.length < TO_ORDER && row.every((x) => Math.max(of(x), of(c.id)) / Math.min(of(x), of(c.id)) >= APART.order[0])) row.push(c.id);
    }
    if (row.length === TO_ORDER) return { ...r, by, order: true, options: shuffle(row, rng) };
  }
  const smaller = shuffle(smallerThan(id, easy ? APART.easy : APART.hard, measure(by)), rng);
  const candidates = r.level === 'easy' ? [...smaller.filter((c) => c.easy), ...smaller.filter((c) => !c.easy)] : smaller;
  return { ...r, by, order: false, options: shuffle([id, ...candidates.slice(0, r.level === 'easy' ? 2 : 3).map((c) => c.id)], rng) };
}

/** One country where the language is official, among others where it is not. */
function bySpeech(r: Round, id: string, rng: Rng): Round {
  const l = language(id);
  const easy = r.level === 'easy';
  const at = l.countries.map(country);
  const famous = at.filter((c) => c.easy);
  const right = sample(easy && famous.length > 0 ? famous : at, 1, rng)[0]!;
  const others = shuffle(countries, rng).filter((c) => !l.avoid.has(c.id));
  const here = others.filter((c) => c.region === right.region);
  const candidates = easy ? [...others.filter((c) => c.easy)] : [...here, ...others];
  const wrong = [...new Set(candidates.map((c) => c.id))].slice(0, OPTIONS[r.level] - 1);
  return { ...r, neighbour: right.id, options: shuffle([right.id, ...wrong], rng) };
}

/** Two closer than this cannot be told apart on the map, in radians: about 600 km. */
const TOO_CLOSE = 0.095;
/** Others of the same kind: on the easy level well-known ones, on the hard one those nearby first. */
function byPlace(r: Round, id: string, rng: Rng): Round {
  const it = naturalThing(id)!;
  const far = (x: { point: [number, number] }) => geoDistance(x.point, it.point);
  const others = shuffle(nature, rng).filter((x) => x.kind === it.kind && x.id !== id && far(x) > TOO_CLOSE);
  const near = [...others].sort((a, b) => far(a) - far(b));
  const candidates = r.level === 'easy' ? others.filter((x) => x.easy) : [...near.slice(0, 3), ...others];
  const wrong = [...new Set(candidates.map((x) => x.id))].slice(0, OPTIONS[r.level] - 1);
  return { ...r, options: shuffle([id, ...wrong], rng) };
}

/** One neighbour among countries that are close but not next to it, or on the easy level anywhere on the continent. */
function nextDoor(r: Round, id: string, rng: Rng): Round {
  const all = neighboursOf(id);
  // A neighbour that is well known when the level is easy, if there is one
  const famous = all.filter((x) => country(x).easy);
  const right = sample(r.level === 'easy' && famous.length > 0 ? famous : all, 1, rng)[0]!;
  const others = shuffle(countries, rng).filter((c) => c.id !== id && !all.includes(c.id) && !unclear(id, c.id));
  const far = (c: Country) => geoDistance(c.point, country(id).point);
  const here = others.filter((c) => c.region === country(id).region);
  const candidates = r.level === 'easy' ? [...here.filter((c) => c.easy), ...here, ...others] : sample([...others].sort((a, b) => far(a) - far(b)).slice(0, 12), 12, rng);
  const wrong = [...new Set(candidates.map((c) => c.id))].slice(0, OPTIONS[r.level] - 1);
  return { ...r, neighbour: right, options: shuffle([right, ...wrong], rng) };
}

/** One not asked about yet, or else the one asked about the longest ago. */
function leastSeen(things: string[], seen: string[], rng: Rng): string {
  const fresh = things.filter((x) => !seen.includes(x));
  return sample(fresh, 1, rng)[0] ?? seen.find((x) => things.includes(x)) ?? '';
}

/** Picks the choices for the current question. */
function prepare(round: Round, rng: Rng): Round {
  const id = round.questions[round.index];
  if (round.special === 'neighbours' && id !== undefined) return nextDoor(round, id, rng);
  if (round.special === 'shapes' && id !== undefined) return byShape(round, id, rng);
  if (round.special === 'bigger' && id !== undefined) return bySize(round, id, rng);
  if (round.special === 'hello' && id !== undefined) return bySpeech(round, id, rng);
  if (round.special === 'nature' && id !== undefined) return byPlace(round, id, rng);
  if (round.mode === 'find' || id === undefined) return round;
  const r = round.mode === 'landmarks' ? { ...round, landmark: leastSeen(thingsAbout(id).filter((x) => !round.taste || !isClaim(x)), round.seen ?? [], rng) } : round;
  const flags = r.mode === 'flags';
  if (r.level === 'brutal') return { ...r, reverse: r.mode === 'capitals' && rng() < 0.5 };
  const similar = flags ? lookalikes(id) : [];
  const banned = new Set([id, ...alsoRight(r), ...(flags ? identical(id) : []), ...(r.level === 'easy' ? similar : [])]);
  // The same few would otherwise keep turning up on a small continent: the ones not shown for the longest
  // come first, and the ones about to be asked last
  const soon = r.questions.slice(r.index + 1, r.index + 1 + REPEAT_AFTER);
  const turn = (x: string) => (soon.includes(x) ? Infinity : r.shown?.lastIndexOf(x) ?? -1);
  const from = (regionIds: RegionId[], small = false) => shuffle(pool({ mode: r.mode === 'landmarks' ? 'find' : r.mode, level: optionLevel(r, id), regions: regionIds, small }).map((c) => c.id), rng)
    .map((x) => ({ x, at: turn(x) })).sort((a, b) => (a.at === b.at ? 0 : a.at - b.at)).map(({ x }) => x);
  // Wrong options: look-alike flags (hard), then the same region, then anywhere if that is not enough. Among the smallest
  // countries only others like them, or the right one could be told by its size
  const candidates = [...(r.level === 'hard' ? sample(similar.filter((x) => !r.small || SMALL.has(x)), MAX_LOOKALIKES, rng) : []), ...(r.small ? [...from([country(id).region], true), ...from(regions, true)] : []), ...from([country(id).region]), ...from(regions)];
  const wrong: string[] = [];
  for (const x of candidates) {
    if (wrong.length === OPTIONS[r.level] - 1) break;
    if (banned.has(x)) continue;
    wrong.push(x);
    // No two options may look the same, even when both are wrong
    for (const y of [x, ...(flags ? identical(x) : [])]) banned.add(y);
  }
  const chance = r.mode === 'landmarks' ? 0 : flags ? 0.4 : r.level === 'hard' ? 0.4 : 0;
  return { ...r, options: shuffle([id, ...wrong], rng), reverse: rng() < chance };
}

/** A mountain on a border belongs to both countries: the other one is never a wrong answer. */
const alsoRight = (r: Round): string[] => (r.landmark && !isClaim(r.landmark) ? landmark(r.landmark).also ?? [] : []);

/** The latest answer for each country, since the whole map was last cleared. */
function latest(r: Round): Map<string, Outcome> {
  const from = r.lap ?? 0;
  return new Map(r.outcomes.slice(from).map((o, i) => [r.questions[from + i] as string, o]));
}

/**
 * Keeps enough questions queued on an endless round: first the countries not asked yet, so that the
 * whole map can be cleared, and then the longest unasked while the last misses wait for their turn.
 */
function topUp(r: Round, rng: Rng): Round {
  const questions = [...r.questions];
  const done = latest(r);
  const all = pool({ ...r, level: 'hard' }).map((c) => c.id);
  const recent = questions.slice(-Math.max(REPEAT_AFTER, Math.floor(all.length / 2)));
  const left = shuffle(all.filter((id) => !done.has(id) && !questions.slice(r.index).includes(id)), rng);
  // On a new lap the ones just asked come last
  const fresh = [...left.filter((id) => !recent.includes(id)), ...left.filter((id) => recent.includes(id))];
  while (questions.length - r.index <= REPEAT_AFTER + 1) {
    const asked = [...new Set([...questions].reverse())].reverse();  // by last appearance, oldest first
    questions.push(fresh.shift() ?? asked[0] as string);
  }
  return { ...r, questions };
}

export type Cleared = RegionId | 'all';
/**
 * What the latest answer completed on an endless round: every country on the map, or on all the
 * chosen ones, right on the first try when last asked. Each continent is told once on a lap.
 */
export function cleared(r: Round): Cleared | null {
  if (!r.endless || r.mix || r.phase !== 'done' || r.outcomes[r.index] !== 'first') return null;
  const done = latest(r);
  const all = pool({ ...r, level: 'hard' });
  if (all.every((c) => done.get(c.id) === 'first')) return 'all';
  const map = mapOf(r);
  if (map === 'world' || map === 'us' || r.cleared?.includes(map)) return null;
  return all.every((c) => c.region !== map || done.get(c.id) === 'first') ? map : null;
}
/** How many countries that was. */
export const clearedCount = (r: Round, what: Cleared): number => pool({ ...r, level: 'hard', regions: what === 'all' ? r.regions : [what] }).length;

/** Wrong options for a lesser-known country come from all countries: among famous ones it would stand out. */
const optionLevel = (r: Round, id: string): Level => (country(id).easy ? r.level : 'hard');

function finish(r: Round, outcome: Outcome, rng: Rng): Round {
  const done: Round = { ...r, phase: 'done', outcomes: [...r.outcomes, outcome] };
  if (!r.endless) return done;
  if (r.mix) return requeue(done, r.mix, outcome);
  const full = topUp(done, rng);
  const id = target(r);
  const at = r.index + 1 + REPEAT_AFTER;
  if (outcome === 'first' || full.questions.slice(r.index + 1, at + 1).includes(id)) return full;
  return { ...full, questions: [...full.questions.slice(0, at), id, ...full.questions.slice(at)] };
}

/** The same for a mixed round, where a question is a country in one of the games. */
function requeue(r: Round, asked: Mixed[], outcome: Outcome): Round {
  const mix = [...asked];
  const now = mix[r.index] as Mixed;
  const same = (a: Mixed) => (b: Mixed) => a.id === b.id && a.mode === b.mode;
  const at = r.index + 1 + REPEAT_AFTER;
  while (mix.length <= at) {
    const oldest = mix.find((x, i) => i < r.index && !mix.slice(i + 1).some(same(x)));
    if (!oldest) break;
    mix.push(oldest);
  }
  if (outcome !== 'first' && !mix.slice(r.index + 1, at + 1).some(same(now))) mix.splice(at, 0, now);
  return { ...r, mix, questions: mix.map((x) => x.id) };
}

/** Ends the round here: only the answered questions remain. */
export function stop(r: Round): Round {
  const n = r.outcomes.length;
  return { ...r, stopped: !r.endless && n < r.questions.length, questions: r.questions.slice(0, n), ...(r.mix ? { mix: r.mix.slice(0, n), special: undefined } : {}), index: n };
}

/** Countries found in a row, up to the latest answer. */
export function streak(r: Round): number {
  let n = 0;
  for (let i = r.outcomes.length - 1; i >= 0 && r.outcomes[i] !== 'missed'; i--) n++;
  return n;
}

export function target(r: Round): string {
  return r.questions[r.index] as string;
}

/** The place to find on the map: what is asked, or where it happened. */
export const placeOf = (r: Round): string => happening(target(r))?.country ?? target(r);

/**
 * How the countries already asked on this round went, to be shown on the map. On the easy level only:
 * on the harder ones the map gives no such help.
 */
export function answered(r: Round): Record<string, Outcome> {
  if (r.mode !== 'find' || r.level !== 'easy') return {};
  if (!r.mix) return Object.fromEntries(latest(r));
  return Object.fromEntries(r.outcomes.flatMap((o, i) => (r.mix?.[i]?.mode === 'find' ? [[r.questions[i]!, o]] : [])));
}

/** Map to show: one region, or the whole world on the hard level when several are selected. The smallest countries would not be seen on that. */
export function mapOf(r: Round): RegionId | 'world' | 'us' {
  if (r.special === 'states') return 'us';
  if (r.regions.length === 1) return r.regions[0] as RegionId;
  return r.level !== 'easy' && !r.small ? 'world' : country(placeOf(r)).region;
}

/** Special games played by tapping the map. */
export const onMap = (s: OwnSpecial) => s === 'states' || s === 'history';

export function answer(r: Round, picked: string, rng: Rng = Math.random): Round {
  if (r.phase === 'done') return r;
  const t = placeOf(r);
  // The whole row is answered at once, as ids with spaces between
  if (r.order) return finish({ ...r, wrong: picked.split(' ') }, picked === inOrder(r).join(' ') ? 'first' : 'missed', rng);
  if (r.special === 'neighbours' || r.special === 'hello' ? picked === r.neighbour : picked === t || alsoRight(r).includes(picked)) {
    return finish(r, r.phase === 'ask' ? 'first' : 'second', rng);
  }
  const wrong = [...r.wrong, picked];
  if (r.level === 'easy' && r.phase === 'ask') {
    if (r.mode !== 'find' || (r.special && !onMap(r.special))) return { ...r, phase: 'retry', wrong };
    const others = (r.special === 'states' ? states : pool({ mode: 'find', regions: [country(t).region], level: optionLevel(r, t) })).filter((c) => c.id !== t && c.id !== picked);
    const hint = shuffle([t, ...sample(others, HINT_SIZE - 1, rng).map((c) => c.id)], rng);
    return { ...r, phase: 'retry', hint, wrong };
  }
  return finish({ ...r, wrong }, 'missed', rng);
}

export function next(before: Round, rng: Rng = Math.random): Round {
  const again = before.insist && before.outcomes[before.index] === 'missed' && before.mix?.[before.index];
  const r = again ? { ...before, questions: [...before.questions, again.id], mix: [...before.mix!, again] } : before;
  const q = r.mix?.[r.index + 1];
  const won = cleared(r);
  const lap = won === 'all' ? { lap: r.outcomes.length, cleared: [] } : won ? { cleared: [...(r.cleared ?? []), won] } : {};
  return prepare({ ...r, ...lap, ...(q ? { mode: q.mode, level: q.level } : {}), index: r.index + 1, phase: 'ask', hint: [], wrong: [], shown: [...(r.shown ?? []), ...r.options], options: [], landmark: '', reverse: false }, rng);
}

export const isFinished = (r: Round) => r.index >= r.questions.length;

/**
 * How long an answered question stays before the game moves on by itself, in ms; null = waits for
 * the player. A miss and a landmark's fact need time to look at, a new landmark's the most. Typed answers wait, because a
 * phone opens its keyboard only from a tap.
 */
export function autoNext(r: Round): number | null {
  if (r.phase !== 'done' || cleared(r) || (r.level === 'brutal' && r.mode !== 'find')) return null;
  // A claim was read already when it was asked
  if (r.mode === 'landmarks' && r.fresh && !isClaim(r.landmark)) return 10000;
  // Right on the second try was just learned too, and has as much to read
  if (r.outcomes[r.index] !== 'first') return 7000;
  if (r.order) return 5000;
  if (r.special === 'nature') return 4000;
  if (r.mode === 'landmarks') return 4000;
  return r.fresh ? 3500 : 2000;
}

/**
 * Found earlier on this round, where every country is asked only once: a tap on it again is a slip of the finger, not an answer.
 * When the same one may come again, in an endless round or in history, it is an answer like any other.
 */
export const foundAlready = (r: Round, id: string): boolean =>
  !r.endless && r.special !== 'history' && id !== target(r) && r.questions.some((q, i) => q === id && i < r.index && r.outcomes[i] !== 'missed');
