import type { Outcome } from './round';
import { trophies, type Tier } from './trophies';

/** What is celebrated, each kind from the smallest to the greatest. */
export const occasions = ['gentle', 'good', 'great', 'flawless', 'flawlessLong', 'open', 'bronze', 'silver', 'gold', 'master', 'platinum'] as const;
export type Occasion = (typeof occasions)[number];

const MEDALS: Record<Tier, Occasion> = { 0: 'good', 1: 'bronze', 2: 'silver', 3: 'gold', 4: 'platinum' };
/** This many medals at once sound like one better. */
const MANY = 3;
const LONG = 15;

/** The greatest thing a round brought decides: medals, then a game that opened, then how the round went. */
export function occasionOf(outcomes: Outcome[], won: { id: string; tier: Tier }[], opened = false): Occasion {
  if (won.some((x) => x.id === 'platinum')) return 'platinum';
  if (won.some((x) => trophies.find((y) => y.id === x.id)?.kind === 'mode')) return 'master';
  if (won.length > 0) return MEDALS[Math.min(3, Math.max(...won.map((x) => x.tier)) + (won.length >= MANY ? 1 : 0)) as Tier];
  if (opened) return 'open';
  const n = outcomes.length;
  const share = n === 0 ? 0 : outcomes.filter((o) => o === 'first').length / n;
  // Stopped after one or two: nothing to blow a horn about yet
  if (share === 1 && n >= 3) return n >= LONG ? 'flawlessLong' : 'flawless';
  return share >= 0.8 && n >= 3 ? 'great' : share >= 0.4 ? 'good' : 'gentle';
}

/** `pitch` in semitones from C5; times in seconds. */
export interface Note { pitch: number; at: number; dur: number; vol: number; soft?: boolean }

const G = 7, A = 9, C = 12, D = 14, E = 16, F = 17, HIGH_G = 19, HIGH_C = 24;
const run = (pitches: number[], at: number, step: number, last: number, vol = 0.15): Note[] =>
  pitches.map((pitch, i) => ({ pitch, at: at + i * step, dur: i === pitches.length - 1 ? last : step + 0.05, vol }));
/** A horn has its octave below for body. */
const horn = (pitch: number, at: number, dur: number): Note[] => [{ pitch, at, dur, vol: 0.15 }, { pitch: pitch - 12, at, dur, vol: 0.07 }];
const chord = (pitches: number[], at: number, dur: number, vol = 0.1): Note[] => pitches.map((pitch) => ({ pitch, at, dur, vol }));
/** Falls with the confetti. */
const GLITTER = [28, 24, 26, 19, 24, 16, 19, 12];
const glitter = (n: number, at: number): Note[] => Array.from({ length: n }, (_, i) => ({ pitch: GLITTER[i % GLITTER.length]!, at: at + i * 0.13, dur: 0.4, vol: 0.045, soft: true }));
const bass = (pitch: number, at: number, dur: number): Note => ({ pitch, at, dur, vol: 0.1, soft: true });

const FANFARE = [...run([0, 4, G, C, G, C, E], 0, 0.11, 0.7), bass(-12, 0.66, 0.7)];
/** "Ta-ta-ta taa, ta-": the call of the herald, which every greater medal begins with. */
const CALL = [...[0, 0.12, 0.24].flatMap((at) => horn(G, at, 0.11)), ...horn(C, 0.36, 0.34), ...horn(A, 0.72, 0.13)];
/** The call answered higher up, which takes the finest medals further than gold. */
const answer = (at: number): Note[] => [...chord([5, A, C, F], at, 0.5), ...chord([-5, 2, G, D], at + 0.5, 0.36), ...horn(D, at + 0.88, 0.12), ...chord([0, G, C, E, HIGH_G], at + 1.02, 1.5, 0.085), bass(-12, at + 1.02, 1.5)];

/** All are made of the same C, E and G, so they are heard as one family that grows with the success. */
export const melodies: Record<Occasion, Note[]> = {
  gentle: run([-5, 0], 0, 0.17, 0.5, 0.12),
  good: run([0, 4, G], 0, 0.13, 0.5, 0.14),
  great: [...run([0, 4, G, 4, C], 0, 0.11, 0.55, 0.15), { pitch: 4, at: 0.44, dur: 0.5, vol: 0.07 }],
  flawless: FANFARE,
  flawlessLong: [...run([0, 4, G, C, G, C, E], 0, 0.11, 0.2), ...run([2, 5, A, D, A, D, F], 0.88, 0.11, 0.2), ...chord([0, G, C, E, HIGH_G], 1.78, 1.1, 0.09), bass(-12, 1.78, 1.1), ...glitter(4, 1.95)],
  // Steps up to a door, and a chord that stays open: there is more to come
  open: [...run([0, 2, 4, 6, G], 0, 0.1, 0.25, 0.12), ...chord([0, G, D, E], 0.6, 1.1, 0.09), ...[HIGH_G, HIGH_C, 28].map((pitch, i): Note => ({ pitch, at: 0.78 + i * 0.1, dur: 0.45, vol: 0.05, soft: true }))],
  bronze: [...[0, 0.12].flatMap((at) => horn(G, at, 0.11)), ...chord([0, G, C], 0.26, 0.8, 0.11), ...glitter(3, 0.45)],
  silver: [...[0, 0.12, 0.24].flatMap((at) => horn(G, at, 0.11)), ...horn(A, 0.36, 0.13), ...chord([0, G, C, E], 0.52, 1, 0.1), ...glitter(5, 0.7)],
  gold: [...CALL, ...chord([0, G, C, E], 0.88, 1.3), ...glitter(8, 1.05)],
  master: [...CALL, ...chord([0, G, C, E], 0.88, 0.55), ...answer(1.45), ...glitter(10, 2.65)],
  platinum: [...CALL, ...chord([0, G, C, E], 0.88, 0.55), ...[1.45, 1.57, 1.69].flatMap((at) => horn(C, at, 0.11)), ...horn(E, 1.81, 0.34), ...horn(D, 2.17, 0.13), ...answer(2.33), ...chord([HIGH_C], 3.6, 1.2, 0.07), ...glitter(16, 3.55)],
};
export const lengthOf = (notes: Note[]): number => Math.max(...notes.map((n) => n.at + n.dur));
