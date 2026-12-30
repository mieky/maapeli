import { country, regions, type Country, type RegionId } from '../data';
import { askable, identical, lookalikes, type Mode } from '../data/modes';
import { sample, shuffle, type Rng } from './shuffle';

export type Level = 'easy' | 'hard';
export interface Settings { mode: Mode; regions: RegionId[]; level: Level; length: number }

export const HINT_SIZE = 4;
/** Round length meaning "until the player stops". */
export const ENDLESS = 0;
/** On an endless round a missed country is asked again after this many others. */
const REPEAT_AFTER = 4;

/** Countries that can be asked with these settings. */
export function pool(s: Pick<Settings, 'mode' | 'regions' | 'level'>): Country[] {
  return askable(s.mode).filter((c) => s.regions.includes(c.region) && (s.level === 'hard' || c.easy));
}

export type Outcome = 'first' | 'second' | 'missed';
export interface Round {
  mode: Mode;
  level: Level;
  regions: RegionId[];
  endless: boolean;
  questions: string[];
  outcomes: Outcome[];       // answered questions, in order
  index: number;
  phase: 'ask' | 'retry' | 'done';
  hint: string[];            // on retry: the remaining options, target included
  wrong: string[];           // wrong picks for the current question
  options: string[];         // flags and capitals: the choices, target included
  reverse: boolean;          // flags and capitals: from the name to the flag, or from the capital to the country
}

export function startRound(s: Settings, rng: Rng = Math.random): Round {
  if (s.length === ENDLESS) return prepare(topUp({ ...fromQuestions(s, []), endless: true }, rng), rng);
  return fromQuestions(s, sample(pool(s), s.length, rng).map((c) => c.id), rng);
}

export function fromQuestions(s: Pick<Settings, 'mode' | 'regions' | 'level'>, questions: string[], rng: Rng = Math.random): Round {
  return prepare({ mode: s.mode, level: s.level, regions: s.regions, endless: false, questions, outcomes: [], index: 0, phase: 'ask', hint: [], wrong: [], options: [], reverse: false }, rng);
}

const OPTIONS: Record<Level, number> = { easy: 3, hard: 6 };
const MAX_LOOKALIKES = 3;

/** Picks the choices for the current question. */
function prepare(r: Round, rng: Rng): Round {
  const id = r.questions[r.index];
  if (r.mode === 'find' || id === undefined) return r;
  const flags = r.mode === 'flags';
  const similar = flags ? lookalikes(id) : [];
  const banned = new Set([id, ...(flags ? identical(id) : []), ...(r.level === 'easy' ? similar : [])]);
  const from = (regionIds: RegionId[]) => shuffle(pool({ mode: r.mode, level: r.level, regions: regionIds }).map((c) => c.id), rng);
  // Wrong options: look-alike flags (hard), then the same region, then anywhere if that is not enough
  const candidates = [...(r.level === 'hard' ? sample(similar, MAX_LOOKALIKES, rng) : []), ...from([country(id).region]), ...from(regions)];
  const wrong: string[] = [];
  for (const x of candidates) {
    if (wrong.length === OPTIONS[r.level] - 1) break;
    if (banned.has(x)) continue;
    wrong.push(x);
    // No two options may look the same, even when both are wrong
    for (const y of [x, ...(flags ? identical(x) : [])]) banned.add(y);
  }
  const chance = flags ? 0.4 : r.level === 'hard' ? 0.4 : 0;
  return { ...r, options: shuffle([id, ...wrong], rng), reverse: rng() < chance };
}

/** Keeps enough questions queued on an endless round; never the same country twice in a row. */
function topUp(r: Round, rng: Rng): Round {
  let questions = r.questions;
  while (questions.length - r.index <= REPEAT_AFTER + 1) {
    const more = shuffle(pool(r).map((c) => c.id), rng);
    if (more.length > 1 && more[0] === questions[questions.length - 1]) more.push(more.shift() as string);
    questions = [...questions, ...more];
  }
  return { ...r, questions };
}

function finish(r: Round, outcome: Outcome, rng: Rng): Round {
  const done: Round = { ...r, phase: 'done', outcomes: [...r.outcomes, outcome] };
  if (!r.endless) return done;
  const full = topUp(done, rng);
  const id = target(r);
  const at = r.index + 1 + REPEAT_AFTER;
  if (outcome === 'first' || full.questions.slice(r.index + 1, at + 1).includes(id)) return full;
  return { ...full, questions: [...full.questions.slice(0, at), id, ...full.questions.slice(at)] };
}

/** Ends the round here: only the answered questions remain. */
export function stop(r: Round): Round {
  const n = r.outcomes.length;
  return { ...r, questions: r.questions.slice(0, n), index: n };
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

/** Map to show: one region, or the whole world on the hard level when several are selected. */
export function mapOf(r: Round): RegionId | 'world' {
  if (r.regions.length === 1) return r.regions[0] as RegionId;
  return r.level === 'hard' ? 'world' : country(target(r)).region;
}

export function answer(r: Round, picked: string, rng: Rng = Math.random): Round {
  if (r.phase === 'done') return r;
  const t = target(r);
  if (picked === t) {
    return finish(r, r.phase === 'ask' ? 'first' : 'second', rng);
  }
  const wrong = [...r.wrong, picked];
  if (r.level === 'easy' && r.phase === 'ask') {
    if (r.mode !== 'find') return { ...r, phase: 'retry', wrong };
    const others = pool({ mode: 'find', regions: [country(t).region], level: 'easy' }).filter((c) => c.id !== t && c.id !== picked);
    const hint = shuffle([t, ...sample(others, HINT_SIZE - 1, rng).map((c) => c.id)], rng);
    return { ...r, phase: 'retry', hint, wrong };
  }
  return finish({ ...r, wrong }, 'missed', rng);
}

export function next(r: Round, rng: Rng = Math.random): Round {
  return prepare({ ...r, index: r.index + 1, phase: 'ask', hint: [], wrong: [], options: [], reverse: false }, rng);
}

export const isFinished = (r: Round) => r.index >= r.questions.length;
