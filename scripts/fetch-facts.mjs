// Basic facts about each country into src/data/facts.json: node scripts/fetch-facts.mjs
// Population and area: World Bank (CC BY 4.0). Languages and currency: Unicode CLDR.
import { readFileSync, writeFileSync } from 'node:fs';

const file = (p) => new URL(`../${p}`, import.meta.url);
const ids = JSON.parse(readFileSync(file('src/data/countries.json'), 'utf8')).map((c) => c.id);
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); };
const bank = async (indicator) => {
  const [, rows] = await get(`https://api.worldbank.org/v2/country/all/indicator/${indicator}?format=json&mrnev=1&per_page=400`);
  return new Map(rows.map((r) => [r.country.id, r.value]));
};
const cldr = (name) => get(`https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-core/supplemental/${name}.json`);

const [people, area, territories, money] = await Promise.all([bank('SP.POP.TOTL'), bank('AG.SRF.TOTL.K2'), cldr('territoryInfo'), cldr('currencyData')]);

// Not in the World Bank's figures, or there with sea areas or an error
const EXTRA = {
  TW: { people: 23_400_000, area: 36_197 }, VA: { people: 900, area: 0.49 }, XK: { area: 10_887 }, MC: { area: 2.02 },
  CA: { area: 9_984_670 }, NO: { area: 385_207 }, SE: { area: 447_430 }, HR: { area: 56_594 }, FR: { area: 632_700 }, AE: { area: 83_600 }, DO: { area: 48_671 },
};
// Official languages where CLDR is out of date or lists more or fewer than the country does
const LANGUAGES = Object.fromEntries(`NO no|TW zh|KM swb ar fr|CH de fr it rm|LI de|ME cnr|UA uk|BY be ru|KZ kk ru|AF ps fa-AF|IL he|IQ ar ku|ML bm|BF mos dyu ff
NE ha|DZ ar ber|MA ar ber|TN ar|ET am om so ti aa|NG en|UG en sw|SN fr|SC crs en fr|RW rw en fr sw|ZA zu xh af en nso|ZW en sn nd ny|BO es qu ay gn|PE es qu ay
EC es|IE ga en|MT mt en|LU lb fr de|MK mk sq|VA it la|FJ fj en hif|TD ar fr`.split(/[|\n]/).map((l) => { const [id, ...codes] = l.trim().split(' '); return [id, codes]; }));
const MONEY = { HT: 'HTG', PA: 'PAB', PS: 'ILS' };
const today = new Date().toISOString().slice(0, 10);

const facts = {};
for (const id of ids) {
  const spoken = Object.entries(territories.supplemental.territoryInfo[id]?.languagePopulation ?? {})
    .filter(([, l]) => l._officialStatus === 'official' || l._officialStatus === 'de_facto_official')
    .sort(([, a], [, b]) => b._populationPercent - a._populationPercent)
    .map(([code]) => code.split('_')[0]);
  const currencies = (money.supplemental.currencyData.region[id] ?? []).flatMap((c) => Object.entries(c))
    .filter(([, c]) => c._tender !== 'false' && !(c._to && c._to < today) && c._from <= today)
    .sort(([, a], [, b]) => (a._from < b._from ? 1 : -1)).map(([code]) => code);
  facts[id] = { people: people.get(id) ?? EXTRA[id]?.people, area: EXTRA[id]?.area ?? area.get(id), languages: LANGUAGES[id] ?? [...new Set(spoken)], money: MONEY[id] ?? currencies[0] };
}
writeFileSync(file('src/data/facts.json'), `{\n${Object.entries(facts).map(([id, f]) => `${JSON.stringify(id)}:${JSON.stringify(f)}`).join(',\n')}\n}\n`);
