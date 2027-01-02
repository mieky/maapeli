import { countries } from '.';
import { neighboursOf } from './borders';
import { languages } from './hello';
import { happenings } from './history';
import { islands } from './islands';
import { nature } from './nature';
import { withShape } from './shapes';
import { withSize } from './sizes';
import { states } from './states';

/** Special games with a record of their own; the smallest countries belong to the ordinary games. */
export type OwnSpecial = 'shapes' | 'neighbours' | 'bigger' | 'hello' | 'history' | 'states' | 'nature' | 'islands';
export const ownSpecials: OwnSpecial[] = ['neighbours', 'shapes', 'bigger', 'states', 'hello', 'history', 'nature', 'islands'];
/** What is asked in each: the states, and countries that have a neighbour or a clear outline, or that are the largest of a few. */
export const askedIn: Record<OwnSpecial, { id: string; easy: boolean }[]> = {
  shapes: withShape,
  neighbours: countries.filter((c) => neighboursOf(c.id).length > 0),
  bigger: withSize,
  hello: languages,
  history: happenings,
  nature,
  islands,
  states,
};
/** These have a record of something else than countries. */
export type OtherRecord = 'states' | 'hello' | 'history' | 'nature' | 'islands';
export const isOther = (game: string): game is OtherRecord => game === 'states' || game === 'hello' || game === 'history' || game === 'nature' || game === 'islands';
export const recordOf = (game: string): { id: string }[] | undefined => (isOther(game) ? askedIn[game] : undefined);
