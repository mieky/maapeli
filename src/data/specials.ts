import { countries } from '.';
import { neighboursOf } from './borders';
import { languages } from './hello';
import { withShape } from './shapes';
import { withSize } from './sizes';
import { states } from './states';

/** Special games with a record of their own; the smallest countries belong to the ordinary games. */
export type OwnSpecial = 'shapes' | 'neighbours' | 'bigger' | 'hello' | 'states';
export const ownSpecials: OwnSpecial[] = ['shapes', 'neighbours', 'bigger', 'hello', 'states'];
/** What is asked in each: the states, and countries that have a neighbour or a clear outline, or that are the largest of a few. */
export const askedIn: Record<OwnSpecial, { id: string; easy: boolean }[]> = {
  shapes: withShape,
  neighbours: countries.filter((c) => neighboursOf(c.id).length > 0),
  bigger: withSize,
  hello: languages,
  states,
};
/** What a game's record is about when it is not countries. */
export const recordOf = (game: string): { id: string }[] | undefined => (game === 'states' || game === 'hello' ? askedIn[game] : undefined);
