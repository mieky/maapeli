import { countries } from '.';
import { neighboursOf } from './borders';
import { withShape } from './shapes';
import { states } from './states';

/** Special games with a record of their own; the smallest countries belong to the ordinary games. */
export type OwnSpecial = 'shapes' | 'neighbours' | 'states';
export const ownSpecials: OwnSpecial[] = ['shapes', 'neighbours', 'states'];
/** What is asked in each: the states, and countries that have a neighbour or a clear outline. */
export const askedIn: Record<OwnSpecial, { id: string; easy: boolean }[]> = {
  shapes: withShape,
  neighbours: countries.filter((c) => neighboursOf(c.id).length > 0),
  states,
};
