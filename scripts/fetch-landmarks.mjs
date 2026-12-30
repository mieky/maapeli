// Downloads the landmark photos of scripts/landmarks.json from Wikimedia Commons with their
// credits: public/landmarks/*.webp and src/data/landmarks.json. Needs ImageMagick (`magick`).
// Each entry is [country, English Wikipedia article, { file, point, also }]: `file` replaces the
// article's own picture, `also` lists other countries that would be a right answer too.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const list = Object.entries(JSON.parse(fs.readFileSync('scripts/landmarks.json', 'utf8')));
const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; landmark-photo-fetch)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chunks = (a, n) => (a.length ? [a.slice(0, n), ...chunks(a.slice(n), n)] : []);
const FREE = /^(CC0|CC BY(-SA)? |Public domain|FAL)/;

async function get(url) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { headers });
    if (r.ok) return r;
    if (i === 5) throw new Error(`${r.status} ${url}`);
    await wait(2000 * i);
  }
}
const query = async (host, q) => (await (await get(`https://${host}/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...q })}`)).json()).query;
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const out = [];
for (const part of chunks(list, 40)) {
  const wiki = await query('en.wikipedia.org', { redirects: '1', prop: 'pageimages|coordinates', piprop: 'name', pilimit: '50', colimit: '50', titles: part.map(([, e]) => e[1]).join('|') });
  const resolve = (title) => ['normalized', 'redirects'].reduce((x, k) => wiki[k]?.find((r) => r.from === x)?.to ?? x, title);
  const items = part.map(([id, [country, title, extra = {}]]) => {
    const page = wiki.pages.find((p) => p.title === resolve(title));
    const c = page?.coordinates?.[0];
    const point = extra.point ?? (c && [c.lon, c.lat]);
    if (!point) throw new Error(`No coordinates for ${id}`);
    return { id, country, ...(extra.also ? { also: extra.also } : {}), point: point.map((v) => Math.round(v * 100) / 100), file: extra.file ?? page.pageimage.replace(/_/g, ' ') };
  });
  const commons = await query('commons.wikimedia.org', { prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '960', titles: items.map((x) => `File:${x.file}`).join('|') });
  for (const { file, ...item } of items) {
    const info = commons.pages.find((p) => p.title === `File:${file}`)?.imageinfo?.[0];
    if (!info) throw new Error(`No file for ${item.id}: ${file}`);
    const m = info.extmetadata;
    const license = m.LicenseShortName?.value ?? '';
    if (!FREE.test(license)) throw new Error(`${item.id}: licence ${license}`);
    out.push({ ...item, author: plain(m.Artist?.value ?? '') || 'Wikimedia Commons', license, ...(m.LicenseUrl ? { licenseUrl: m.LicenseUrl.value } : {}), source: info.descriptionurl, thumb: info.thumburl });
  }
}

fs.mkdirSync('public/landmarks', { recursive: true });
const todo = [...out];
await Promise.all([1, 2, 3].map(async () => {
  for (let x = todo.shift(); x; x = todo.shift()) {
    const photo = Buffer.from(await (await get(x.thumb)).arrayBuffer());
    execFileSync('magick', ['-', '-auto-orient', '-resize', '720x720>', '-strip', '-quality', '70', `public/landmarks/${x.id}.webp`], { input: photo });
  }
}));
fs.writeFileSync('src/data/landmarks.json', `[\n${out.map(({ thumb, ...x }) => JSON.stringify(x)).join(',\n')}\n]\n`);
console.log(`${out.length} landmarks in ${new Set(out.map((x) => x.country)).size} countries`);
