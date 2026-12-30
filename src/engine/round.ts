import { countries, country, type Country, type RegionId } from '../data';
import { sample, shuffle, type Rng } from './shuffle';

export type Level = 'easy' | 'hard';
export interface Settings { regions: RegionId[]; level: Level; length: number }

export const HINT_SIZE = 4;
/** Round length meaning "until the player stops". */
export const ENDLESS = 0;
/** On an endless round a missed country is asked again after this many others. */
const REPEAT_AFTER = 4;

/** Countries that can be asked with these settings. */
export function pool(s: Pick<Settings, 'regions' | 'level'>): Country[] {
  return countries.filter((c) => s.regions.includes(c.region) && (s.level === 'hard' || c.easy));
}

export type Outcome = 'first' | 'second' | 'missed';
export interface Round {
  level: Level;
  regions: RegionId[];
  endless: boolean;
  questions: string[];
  outcomes: Outcome[];       // answered questions, in order
  index: number;
  phase: 'ask' | 'retry' | 'done';
  hint: string[];            // on retry: the remaining options, target included
  wrong: string[];           // wrong picks for the current question
}

export function startRound(s: Settings, rng: Rng = Math.random): Round {
  if (s.length === ENDLESS) return topUp({ ...fromQuestions(s, []), endless: true }, rng);
  return fromQuestions(s, sample(pool(s), s.length, rng).map((c) => c.id));
}

export function fromQuestions(s: Pick<Settings, 'regions' | 'level'>, questions: string[]): Round {
  return { level: s.level, regions: s.regions, endless: false, questions, outcomes: [], index: 0, phase: 'ask', hint: [], wrong: [] };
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
    const others = pool({ regions: [country(t).region], level: 'easy' }).filter((c) => c.id !== t && c.id !== picked);
    const hint = shuffle([t, ...sample(others, HINT_SIZE - 1, rng).map((c) => c.id)], rng);
    return { ...r, phase: 'retry', hint, wrong };
  }
  return finish({ ...r, wrong }, 'missed', rng);
}

export function next(r: Round): Round {
  return { ...r, index: r.index + 1, phase: 'ask', hint: [], wrong: [] };
}

export const isFinished = (r: Round) => r.index >= r.questions.length;
