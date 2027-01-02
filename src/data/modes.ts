import { countries, type Country } from '.';
import claims from '../i18n/trivia.fi.json';
import { landmarksIn } from './landmarks';

export type Mode = 'find' | 'flags' | 'capitals' | 'landmarks';
export const modes: Mode[] = ['find', 'flags', 'capitals', 'landmarks'];

/** The capital of these is internationally disputed, so it is not asked. */
export const NO_CAPITAL = ['IL', 'PS'];

/** These claims are true of some neighbours too: shown on the progress page, but not asked. */
const NO_CLAIM = ['SO', 'SB'];
/**
 * The trivia game (`landmarks` in the code and in what is saved, after its first half) asks about photos of
 * landmarks and about claims. A landmark goes by its own id. A country's first claim goes by the id of the
 * country, as when there was only one, and the others by that and a number: FI, FI2, FI3.
 */
const claimsAbout = (id: string): string[] => ((claims as Record<string, string[]>)[id] ?? []).map((_, i) => (i === 0 ? id : `${id}${i + 1}`)).filter((x) => !NO_CLAIM.includes(x));
export const thingsAbout = (id: string): string[] => [...landmarksIn(id).map((l) => l.id), ...claimsAbout(id)];
/** Countries a claim names without being about them: "more pyramids than in Egypt" cannot be about Egypt, so it is no option. */
export const NAMED: Record<string, string[]> = {
  AD: ['FR'], BY2: ['PL'], LI: ['HT'], LI2: ['AT', 'CH'], MT: ['EG'], MD2: ['RO', 'UA'], PT2: ['IN'], RS: ['IT'], BN2: ['MY'], PK2: ['CN'],
  UZ: ['LI'], CG: ['FR'], CI3: ['IE'], ER3: ['ET'], GM3: ['SN'], GN3: ['FR'], GW3: ['SN'], LR: ['US'], LR3: ['US'], SD: ['EG'], SD3: ['EG'],
  HT3: ['DO'], US: ['RU'], EC3: ['PA'], PY3: ['BR'],
};
export const isClaim = (thing: string): boolean => /^[A-Z]{2}\d*$/.test(thing);
const ASKABLE: Record<Mode, Country[]> = {
  find: countries,
  flags: countries,
  capitals: countries.filter((c) => !NO_CAPITAL.includes(c.id)),
  landmarks: countries.filter((c) => thingsAbout(c.id).length > 0),
};
export const askable = (mode: Mode): readonly Country[] => ASKABLE[mode];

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
