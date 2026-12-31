// Builds src/data/us.json (shapes), src/data/states.json (markers) and src/i18n/states.<lang>.json (names)
// for the special game about the US states. Run with `node scripts/build-states.mjs`.
// Borders: US Census Bureau (public domain) via us-atlas.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { feature, neighbors } from 'topojson-client';
import { geoArea, geoCentroid } from 'd3-geo';
const require = createRequire(import.meta.url);

const codes = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', Florida: 'FL', Georgia: 'GA',
  Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD',
  Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
  'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
  'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY',
};
const finnish = {
  California: 'Kalifornia', Hawaii: 'Havaiji', 'North Carolina': 'Pohjois-Carolina', 'South Carolina': 'Etelä-Carolina',
  'North Dakota': 'Pohjois-Dakota', 'South Dakota': 'Etelä-Dakota', 'West Virginia': 'Länsi-Virginia',
};
// The best-known ones, and those that are easy to find
const easy = new Set('AK HI CA TX FL NY WA NV AZ CO UT IL MI GA LA TN'.split(' '));

const us = JSON.parse(fs.readFileSync(require.resolve('us-atlas/states-10m.json')));
const obj = us.objects.states;
// Washington D.C. is no state, but without it there would be a hole
obj.geometries = obj.geometries.filter((g) => codes[g.properties.name] || g.properties.name === 'District of Columbia');
us.objects = { states: obj };

// Only the arcs still in use
const used = new Map();
const arcs = [];
const keep = (a) => {
  if (Array.isArray(a)) return a.map(keep);
  const i = a < 0 ? ~a : a;
  if (!used.has(i)) { used.set(i, arcs.length); arcs.push(us.arcs[i]); }
  return a < 0 ? ~used.get(i) : used.get(i);
};
for (const g of obj.geometries) g.arcs = keep(g.arcs);
us.arcs = arcs;

const nb = neighbors(obj.geometries);
const color = [];
obj.geometries.forEach((_, i) => {
  const taken = new Set(nb[i].map((j) => color[j]));
  const free = [0, 1, 2, 3, 4].filter((k) => !taken.has(k));
  color[i] = free[i % free.length];
});

const states = [];
const names = { fi: {}, en: {} };
obj.geometries.forEach((g, i) => {
  const name = g.properties.name;
  const code = codes[name];
  g.id = code ? `US-${code}` : '';
  g.properties = {};
  if (!code) return;
  const polys = (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((a) => feature(us, { type: 'Polygon', arcs: a }));
  polys.sort((a, b) => geoArea(b) - geoArea(a));
  states.push({ id: g.id, easy: easy.has(code), color: color[i], point: geoCentroid(polys[0]).map((v) => Math.round(v * 100) / 100) });
  names.en[g.id] = name;
  names.fi[g.id] = finnish[name] ?? name;
});
if (states.length !== 50) throw new Error(`${states.length} states`);
states.sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync('src/data/us.json', JSON.stringify(us));
fs.writeFileSync('src/data/states.json', '[\n' + states.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
for (const [lang, o] of Object.entries(names)) fs.writeFileSync(`src/i18n/states.${lang}.json`, JSON.stringify(Object.fromEntries(Object.entries(o).sort()), null, 1) + '\n');
console.log(states.length, 'states', JSON.stringify(us).length, 'bytes');
