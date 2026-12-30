import { fi, type Strings } from './fi';

/** Strings of the current language. Finnish is the only one so far. */
export const t: Strings = fi;

export const countryName = (id: string): string => t.countries[id] ?? id;
