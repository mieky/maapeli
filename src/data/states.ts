import { country } from '.';
import raw from './states.json';

/** A US state, asked in a special game. Its id starts with `US-`, so it is never mixed up with a country. */
export interface State { id: string; easy: boolean; color: number; point: [number, number] }
export const states = raw as unknown as State[];
const index = new Map(states.map((s) => [s.id, s]));

/** A country or a state: what the map needs to know about either. */
export const place = (id: string): { easy: boolean; color: number; point: [number, number] } => index.get(id) ?? country(id);
/** Drawn beside the others and not where they really are, so directions would mislead. */
export const isInset = (id: string) => id === 'US-AK' || id === 'US-HI';
