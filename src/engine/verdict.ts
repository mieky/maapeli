import type { Outcome, Round } from './round';

export type Verdict = 'flawless' | 'amazing' | 'close' | 'great' | 'finish' | 'foundAll' | 'good' | 'half' | 'some' | 'brave' | 'start' | 'goodStart' | 'goOn';

/**
 * What is said of a finished round. It follows what was known on the first try, so that praise means
 * something, and a weak round gets encouragement instead of praise.
 */
export function verdict({ outcomes, level }: Pick<Round, 'outcomes' | 'level'>): Verdict {
  const n = outcomes.length;
  const firsts = (o: Outcome[]) => o.filter((x) => x === 'first').length;
  const first = firsts(outcomes);
  const share = n === 0 ? 0 : first / n;
  if (n > 0 && first === n) return n >= 15 ? 'amazing' : n >= 3 ? 'flawless' : 'goodStart';
  // Stopped early: too few answers to judge
  if (n < 5 && share < 0.6) return 'goOn';
  if (n >= 5 && n - first <= Math.max(1, Math.floor(n / 10))) return 'close';
  if (share >= 0.8) return 'great';
  const half = Math.floor(n / 2);
  if (half >= 3 && firsts(outcomes.slice(-half)) === half) return 'finish';
  if (!outcomes.includes('missed')) return 'foundAll';
  if (share >= 0.6) return 'good';
  if (share >= 0.4) return 'half';
  if (level !== 'easy') return 'brave';
  return share >= 0.2 ? 'some' : 'start';
}
