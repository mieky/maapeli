// Builds src/data/borders.json: which countries share a land border, from the shapes of the map.
// Run with `node scripts/build-borders.mjs` after `pnpm data`.
import fs from 'node:fs';
import { neighbors } from 'topojson-client';
const world = JSON.parse(fs.readFileSync('src/data/world.json'));
const known = new Set(JSON.parse(fs.readFileSync('src/data/countries.json')).map((c) => c.id));
const shapes = world.objects.countries.geometries;
const near = neighbors(shapes);
const out = {};
shapes.forEach((g, i) => {
  const ids = [...new Set(near[i].map((j) => shapes[j].id).filter((id) => known.has(id) && id !== g.id))].sort();
  if (known.has(g.id) && ids.length > 0) out[g.id] = ids;
});
fs.writeFileSync('src/data/borders.json', '{\n' + Object.keys(out).sort().map((id) => `${JSON.stringify(id)}:${JSON.stringify(out[id])}`).join(',\n') + '\n}\n');
console.log(Object.keys(out).length, 'countries with neighbours');
