import raw from './countries.json';

export type RegionId = 'europe' | 'asia' | 'africa' | 'north-america' | 'south-america' | 'oceania';
export interface Country {
  id: string;               // ISO alpha-2 (Kosovo: XK)
  region: RegionId;
  easy: boolean;            // included in the easy level
  color: number;            // map colour 0–4, differs from neighbours
  point: [number, number];  // lon, lat: marker position
}

export const regions: RegionId[] = ['europe', 'asia', 'africa', 'north-america', 'south-america', 'oceania'];
export const countries = raw as unknown as Country[];
const index = new Map(countries.map((c) => [c.id, c]));
export function country(id: string): Country {
  const c = index.get(id);
  if (!c) throw new Error(`Unknown country ${id}`);
  return c;
}

/** Large area that is not a country of its own: part of Denmark. Shown with its continent on the home page. */
export const GREENLAND = { id: 'GL', region: 'north-america' as RegionId, color: 0 };

/** Independent countries with less than about 1,000 square kilometres of land: city states and small islands. */
export const SMALL = new Set('AD LI MT MC SM VA BH MV SG ST SC AG BB DM GD KN LC VC KI MH FM NR PW TO TV'.split(' '));
