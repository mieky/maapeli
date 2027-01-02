import { expect, it } from 'vitest';
import sources from '../scripts/area-sources.json';
import { countries } from '../src/data';
import world from '../src/data/world.json';
import { AREAS } from '../src/i18n/areas';

it('everything on the map is either a country or told about', () => {
  const asked = new Set(countries.map((c) => c.id));
  const others = world.objects.countries.geometries.map((g) => g.id).filter((id) => id && !asked.has(id));
  expect(Object.keys(AREAS).sort()).toEqual(others.sort());
  expect(Object.keys(sources).sort()).toEqual(others.sort());
  for (const { of } of Object.values(AREAS)) if (typeof of === 'string') expect(asked).toContain(of);
});
