import { fi, type Strings } from './fi';

/** Strings of the current language. Finnish is the only one so far. */
export const t: Strings = fi;

/** Empty when the capital is disputed (see NO_CAPITAL). */
export const capitalName = (id: string): string => t.capitals[id] ?? '';

export const countryName = (id: string): string => t.countries[id] ?? id;

export const landmarkName = (id: string): string => t.landmarks[id]?.[0] ?? id;
export const landmarkFact = (id: string): string => t.landmarks[id]?.[1] ?? '';
