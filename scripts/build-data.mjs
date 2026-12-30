// Builds src/data/world.json (map shapes), src/data/countries.json (regions, markers)
// and src/i18n/countries.<lang>.json (names), and copies the flags to public/flags.
// Run with `npm run data`. Map: Natural Earth 1:50m (public domain) via world-atlas.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { feature, mergeArcs, neighbors } from 'topojson-client';
import { geoArea, geoCentroid } from 'd3-geo';
const require = createRequire(import.meta.url);
const iso = require('i18n-iso-countries');

// Regions: 193 UN members + Vatican, Palestine, Kosovo and Taiwan. `easy` = the best-known ones.
const regions = {
  europe: {
    all: 'AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA',
    easy: 'FI SE NO DK IS EE GB IE FR DE ES PT IT GR PL RU UA',
  },
  asia: {
    all: 'AF AM AZ BH BD BT BN KH CN GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE',
    easy: 'CN IN JP TR TH VN ID MN SA IR KZ PH KR PK',
  },
  africa: {
    all: 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW',
    easy: 'EG MA DZ LY TN KE TZ ET NG ZA MG SO SD NA',
  },
  'north-america': {
    all: 'AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US',
    easy: 'US CA MX CU JM PA CR GT HT DO',
  },
  'south-america': {
    all: 'AR BO BR CL CO EC GY PY PE SR UY VE',
    easy: 'AR BO BR CL CO EC PY PE UY VE',
  },
  oceania: {
    all: 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU',
    easy: 'AU NZ PG FJ SB',
  },
};
const nameOverrides = {
  fi: { PS: 'Palestiina', MM: 'Myanmar', GB: 'Iso-Britannia' },
  en: { PS: 'Palestine', MM: 'Myanmar', CG: 'Republic of the Congo', CD: 'DR Congo', CI: 'Ivory Coast', CZ: 'Czechia', TR: 'Turkey', US: 'United States' },
};
// Where the marker goes when the largest island is not a good spot (Russia: visible on the map of Europe; Tuvalu: no shape)
const pointOverrides = { TV: [179.2, -8.5], KI: [173, 1.4], RU: [42, 57] };

const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json')));
const obj = world.objects.countries;
const polys = (g) => (g.type === 'Polygon' ? [g.arcs] : g.arcs);
const byName = (n) => {
  const g = obj.geometries.find((x) => x.properties.name === n);
  if (!g) throw new Error(`Not on the map: ${n}`);
  return g;
};
const setPolys = (g, arcs) => { g.type = 'MultiPolygon'; g.arcs = arcs; };

// Natural Earth draws Crimea with Russia; internationally it is recognised as part of Ukraine.
const russia = byName('Russia');
const isCrimea = (arcs) => {
  const [x, y] = geoCentroid(feature(world, { type: 'Polygon', arcs }));
  return x > 32.4 && x < 36.7 && y > 44.3 && y < 46.3;
};
const crimea = polys(russia).filter(isCrimea);
if (crimea.length === 0) throw new Error('Crimea not found as a separate polygon');
setPolys(russia, polys(russia).filter((p) => !isCrimea(p)));

const absorb = (target, donors) => {
  const g = byName(target);
  const merged = mergeArcs(world, [g, ...donors]);
  setPolys(g, merged.arcs);
};
absorb('Ukraine', crimea.map((arcs) => ({ type: 'Polygon', arcs })));
absorb('Somalia', [byName('Somaliland')]);
absorb('Cyprus', [byName('N. Cyprus')]);
absorb('Finland', [byName('Åland')]);
const drop = new Set(['Somaliland', 'N. Cyprus', 'Åland', 'Ashmore and Cartier Is.', 'Antarctica']);
obj.geometries = obj.geometries.filter((g) => !drop.has(g.properties.name));

const idOf = new Map();
for (const r of Object.values(regions)) for (const c of r.all.split(' ')) {
  if (c !== 'XK') idOf.set(iso.alpha2ToNumeric(c), c);
}
for (const g of obj.geometries) {
  // Greenland is not asked, but the game can tell what it is
  const c = { Kosovo: 'XK', Greenland: 'GL' }[g.properties.name] ?? idOf.get(g.id);
  g.id = c ?? '';
  g.properties = {};
}

// Greedy colouring so that neighbours get different colours
const nb = neighbors(obj.geometries);
const color = [];
obj.geometries.forEach((_, i) => {
  const used = new Set(nb[i].map((j) => color[j]));
  const free = [0, 1, 2, 3, 4].filter((k) => !used.has(k));
  color[i] = free.length ? free[i % free.length] : i % 5;
});

const countries = [];
for (const [region, r] of Object.entries(regions)) {
  const easy = new Set(r.easy.split(' '));
  const all = r.all.split(' ');
  for (const e of easy) if (!all.includes(e)) throw new Error(`${e} is not in ${region}`);
  for (const id of all) {
    const i = obj.geometries.findIndex((g) => g.id === id);
    if (i < 0 && !pointOverrides[id]) throw new Error(`No shape: ${id}`);
    let point = pointOverrides[id];
    if (!point) {
      const parts = polys(obj.geometries[i]).map((arcs) => feature(world, { type: 'Polygon', arcs }));
      parts.sort((a, b) => geoArea(b) - geoArea(a));
      point = geoCentroid(parts[0]).map((v) => Math.round(v * 100) / 100);
    }
    countries.push({ id, region, easy: easy.has(id), color: i < 0 ? 0 : color[i], point });
  }
}
// Flags: flag-icons (MIT), 4:3
for (const c of countries) {
  const file = `${c.id.toLowerCase()}.svg`;
  fs.copyFileSync(`node_modules/flag-icons/flags/4x3/${file}`, `public/flags/${file}`);
}
delete world.objects.land;
fs.writeFileSync('src/data/world.json', JSON.stringify(world));
fs.writeFileSync('src/data/countries.json', '[\n' + countries.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(countries.length, 'countries');
for (const [lang, overrides] of Object.entries(nameOverrides)) {
  const names = new Intl.DisplayNames([lang], { type: 'region' });
  const out = Object.fromEntries(countries.map((c) => [c.id, overrides[c.id] ?? names.of(c.id).replace('&', 'and').replace(/^St\. /, 'Saint ')]));
  fs.writeFileSync(`src/i18n/countries.${lang}.json`, JSON.stringify(out, null, 1) + '\n');
  console.log(lang, Object.values(out).join(', '));
}
