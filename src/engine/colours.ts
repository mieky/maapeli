import { shuffle, type Rng } from './shuffle';

/** Map colours are numbered 0–4, and neighbouring countries have different ones. */
const COLOURS = [0, 1, 2, 3, 4];

/**
 * The colours trade places, so that neighbours still differ but no country has the colour it had before.
 * Otherwise one might remember a country as "the light green one" and not by where it is.
 */
export function recolour(before: number[] = COLOURS, rng: Rng = Math.random): number[] {
  for (;;) {
    const now = shuffle(COLOURS, rng);
    if (now.every((c, i) => c !== before[i])) return now;
  }
}
