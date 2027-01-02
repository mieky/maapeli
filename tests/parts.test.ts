import { geoArea, geoCentroid } from 'd3-geo';
import { feature } from 'topojson-client';
import { expect, it } from 'vitest';
import { islands } from '../src/data/islands';
import world from '../src/data/world.json';
import { PARTS, partName } from '../src/i18n/areas';

it('far-off parts of countries are found on the map, and have the same names as in the game of islands', () => {
  const shapes = (feature(world as never, (world as never as { objects: { countries: never } }).objects.countries) as never as { features: { id: string; geometry: { type: string; coordinates: never[] } }[] }).features;
  for (const [of, [w, s, e, n], name] of PARTS) {
    const { geometry } = shapes.find((f) => f.id === of)!;
    const pieces = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map((coordinates) => ({ type: 'Polygon', coordinates }) as never).filter((p) => geoArea(p) < 6);
    expect(pieces.map((p) => geoCentroid(p)).some(([x, y]) => x >= w && x <= e && y >= s && y <= n), name[1]).toBe(true);
    const same = islands.find((x) => x.name.en === name[1]);
    if (same) expect(same.name.fi.replaceAll('\u00ad', '')).toBe(name[0]);
  }
  expect(partName('FR', [-53, 4])).toBe('Ranskan Guayana');
  expect(partName('FR', [2, 47])).toBeNull();
});
