import facts from './facts.json';
import { withShape } from './shapes';

/** Square kilometres. */
export const areaOf = (id: string): number => (facts as unknown as Record<string, { area: number }>)[id]!.area;

/** The map draws Western Sahara with Morocco, and the figure leaves it out. */
const compared = withShape.filter((c) => c.id !== 'MA');

/** How many times larger the right one is than any other: at least so that it is fair to ask, at most so that it is not silly. */
export const APART = { easy: [1.6, 14], hard: [1.3, 5] } as const;
export const smallerThan = (id: string, [least, most]: readonly [number, number]) =>
  compared.filter((c) => { const times = areaOf(id) / areaOf(c.id); return times >= least && times <= most; });

/** Countries with enough smaller ones to compare with. */
export const withSize = compared.filter((c) => smallerThan(c.id, APART.easy).length >= 6 && smallerThan(c.id, APART.hard).length >= 6);
