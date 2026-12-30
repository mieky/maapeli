import raw from './landmarks.json';

/** A photo of a famous place, from Wikimedia Commons. Names and facts are in src/i18n. */
export interface Landmark {
  id: string;
  country: string;
  also?: string[];          // on a border: these countries are right answers too
  point: [number, number];  // lon, lat
  author: string;
  license: string;
  licenseUrl?: string;
  source: string;
}
export const landmarks = raw as unknown as Landmark[];
const index = new Map(landmarks.map((l) => [l.id, l]));
export function landmark(id: string): Landmark {
  const l = index.get(id);
  if (!l) throw new Error(`Unknown landmark ${id}`);
  return l;
}
export const landmarksIn = (countryId: string) => landmarks.filter((l) => l.country === countryId);
