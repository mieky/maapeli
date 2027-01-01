// Builds src/data/nature.json: how the rivers, lakes and mountain ranges of the special game are drawn.
// Run with `node scripts/build-nature.mjs`. From Natural Earth (public domain).
import fs from 'node:fs';
import { geoArea, geoCentroid } from 'd3-geo';

const SOURCE = process.env.NATURAL_EARTH ?? 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const load = async (name) => JSON.parse(SOURCE.startsWith('http') ? await (await fetch(`${SOURCE}/${name}.geojson`)).text() : fs.readFileSync(`${SOURCE}/${name}.json`)).features;
const [rivers, lakes, areas] = await Promise.all(['ne_50m_rivers_lake_centerlines', 'ne_50m_lakes', 'ne_50m_geography_regions_polys'].map(load));

// A river has other names upstream
const RIVERS = {
  NI: ['Nile', 'White Nile', 'Mountain Nile', 'Albert Nile', 'Victoria Nile'], AM: ['Amazonas', 'Amazon'], MI: ['Mississippi'], DA: ['Danube'], RH: ['Rhein', 'Rhine'], VO: ['Volga'],
  YA: ['Yangtze'], HU: ['Huang', 'Yellow'], GA: ['Ganges'], ME: ['Mekong'], CO: ['Congo'], NG: ['Niger'],
};
const LAKES = { SU: 'Superior', MC: 'Michigan', VI: 'Nyanza', TA: 'Tanganyika', BA: 'Baikal', TI: 'Titicaca', LA: 'Ladoga', SA: 'Saimaa' };
const RANGES = { HI: 'HIMALAYAS', AL: 'ALPS', AN: 'ANDES', RO: 'ROCKY MOUNTAINS', UR: 'URAL MOUNTAINS', AT: 'ATLAS MOUNTAINS', PY: 'PYRENEES', CU: 'CAUCASUS MTS.', KA: 'CARPATHIAN MOUNTAINS', SC: 'KJØLEN MOUNTAINS' };
// These are open water on the map of countries, so a rough area drawn under the land is enough
const UNDER = {
  CA: [[46.5, 47.3], [54.5, 47.3], [54.8, 36.4], [48.5, 36.4], [46.5, 43]],
  MR: [[-72.4, 10.98], [-70.9, 10.98], [-70.9, 8.9], [-72.4, 8.9]],
};

// The lowest part of these goes by other names in the data
const MOUTHS = { NI: [[31.2, 30.12], [30.8, 30.7], [30.37, 31.46]], AM: [[-52.66, -1.55], [-51.5, -0.9], [-50.3, 0.2]] };

const round = (v) => Math.round(v * 100) / 100;
/** Points closer than this to the one before are left out, degrees. */
const simpler = (line, close) => line.reduce((out, p, i) => {
  const last = out[out.length - 1];
  if (!last || i === line.length - 1 || Math.hypot(p[0] - last[0], p[1] - last[1]) >= close) out.push(p.slice(0, 2).map(round));
  return out;
}, []);
const linesOf = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map((c) => c[0]) : g.coordinates);
const out = {};
const add = (id, lines, type, more) => {
  if (lines.length === 0) throw new Error(`${id} not found`);
  out[id] = { point: geoCentroid({ type, coordinates: type === 'MultiPolygon' ? lines.map((l) => [l]) : lines }).map(round), lines, ...more };
};
for (const [id, names] of Object.entries(RIVERS)) add(id, [...rivers.filter((f) => names.includes(f.properties.name_en) || names.includes(f.properties.name)).flatMap((f) => linesOf(f.geometry)), ...(MOUTHS[id] ? [MOUTHS[id]] : [])].map((l) => simpler(l, 0.12)), 'MultiLineString');
// d3 takes a ring drawn the wrong way round for everything outside it
const ring = (l) => (geoArea({ type: 'Polygon', coordinates: [l] }) > 2 * Math.PI ? [...l].reverse() : l);
for (const [id, name] of Object.entries(LAKES)) add(id, lakes.filter((f) => f.properties.name_en === name).flatMap((f) => linesOf(f.geometry)).map((l) => ring(simpler(l, 0.03))), 'MultiPolygon');
for (const [id, name] of Object.entries(RANGES)) add(id, areas.filter((f) => (f.properties.NAME ?? f.properties.name) === name).flatMap((f) => linesOf(f.geometry)).map((l) => ring(simpler(l, 0.1))), 'MultiPolygon');
for (const [id, line] of Object.entries(UNDER)) add(id, [ring([...line, line[0]])], 'MultiPolygon', { under: true });
fs.writeFileSync('src/data/nature.json', `{\n${Object.entries(out).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
