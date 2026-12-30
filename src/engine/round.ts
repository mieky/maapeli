import { countries, country, type Country, type RegionId } from '../data';
import { sample, shuffle, type Rng } from './shuffle';

export type Level = 'easy' | 'hard';
export interface Settings { regions: RegionId[]; level: Level; length: number }

export const HINT_SIZE = 4;

/** Countries that can be asked with these settings. */
export function pool(s: Pick<Settings, 'regions' | 'level'>): Country[] {
  return countries.filter((c) => s.regions.includes(c.region) && (s.level === 'hard' || c.easy));
}

export type Outcome = 'first' | 'second' | 'missed';
export interface Round {
  level: Level;
  regions: RegionId[];
  questions: string[];
  outcomes: Outcome[];       // answered questions, in order
  index: number;
  phase: 'ask' | 'retry' | 'done';
  hint: string[];            // on retry: the remaining options, target included
  wrong: string[];           // wrong picks for the current question
}

export function startRound(s: Settings, rng: Rng = Math.random): Round {
  return fromQuestions(s, sample(pool(s), s.length, rng).map((c) => c.id));
}

export function fromQuestions(s: Pick<Settings, 'regions' | 'level'>, questions: string[]): Round {
  return { level: s.level, regions: s.regions, questions, outcomes: [], index: 0, phase: 'ask', hint: [], wrong: [] };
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
    return { ...r, phase: 'done', outcomes: [...r.outcomes, r.phase === 'ask' ? 'first' : 'second'] };
  }
  const wrong = [...r.wrong, picked];
  if (r.level === 'easy' && r.phase === 'ask') {
    const others = pool({ regions: [country(t).region], level: 'easy' }).filter((c) => c.id !== t && c.id !== picked);
    const hint = shuffle([t, ...sample(others, HINT_SIZE - 1, rng).map((c) => c.id)], rng);
    return { ...r, phase: 'retry', hint, wrong };
  }
  return { ...r, phase: 'done', wrong, outcomes: [...r.outcomes, 'missed'] };
}

export function next(r: Round): Round {
  return { ...r, index: r.index + 1, phase: 'ask', hint: [], wrong: [] };
}

export const isFinished = (r: Round) => r.index >= r.questions.length;
