import raw from './borders.json';

/**
 * Neither right nor wrong: borders far from the mainland, very short or disputed ones, borders in the
 * middle of a lake, and countries joined only by a bridge or a tunnel. Never asked and never offered.
 */
const UNCLEAR = new Set('BR-FR FR-SR FR-NL CA-DK ES-MA ES-GB CY-GB BW-ZM NA-ZW MA-MR AF-IN MY-SG BH-SA AE-QA CD-TZ DK-SE FR-GB CU-US'.split(' '));
export const unclear = (a: string, b: string): boolean => UNCLEAR.has([a, b].sort().join('-'));

const borders = raw as Record<string, string[]>;
/** Countries with a land border to this one. */
export const neighboursOf = (id: string): string[] => (borders[id] ?? []).filter((x) => !unclear(id, x));
