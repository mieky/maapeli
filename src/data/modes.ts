import { countries } from '.';
import { landmarks } from './landmarks';

export type Mode = 'find' | 'flags' | 'capitals' | 'landmarks';
export const modes: Mode[] = ['find', 'flags', 'capitals', 'landmarks'];

/** The capital of these is internationally disputed, so it is not asked. */
export const NO_CAPITAL = ['IL', 'PS'];

const withLandmark = new Set(landmarks.map((l) => l.country));
export const askable = (mode: Mode) =>
  mode === 'capitals' ? countries.filter((c) => !NO_CAPITAL.includes(c.id))
    : mode === 'landmarks' ? countries.filter((c) => withLandmark.has(c.id))
    : countries;

/** Flags that look alike: good wrong options on the hard level, avoided on the easy one. */
const LOOKALIKES = [
  'NO IS DK SE FI', 'TD RO MD AD', 'ID MC PL SG', 'NL LU HR PY', 'RU SI SK RS', 'IT MX IE CI HU BG',
  'AU NZ FJ TV', 'ML GN SN CM', 'VE CO EC', 'SV NI HN GT AR', 'JO PS SD AE KW', 'SY IQ EG YE', 'BE DE',
  'LV AT PE', 'IN NE', 'QA BH', 'TR TN', 'LR US MY', 'VN CN MA', 'BO GH ET LT', 'TH CR', 'BD JP PW',
  'PK MR DZ', 'TJ IR', 'KE MW', 'GA SL UZ', 'AG KN',
].map((g) => g.split(' '));
/** Practically the same picture: never offered together. */
const IDENTICAL = [['TD', 'RO'], ['ID', 'MC']];

const mates = (groups: string[][], id: string) => groups.filter((g) => g.includes(id)).flat().filter((x) => x !== id);
export const lookalikes = (id: string) => mates(LOOKALIKES, id).filter((x) => !mates(IDENTICAL, id).includes(x));
export const identical = (id: string) => mates(IDENTICAL, id);
