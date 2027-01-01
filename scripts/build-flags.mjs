// Copies the flags to public/flags and writes their proportions to src/data/flags.json (width / height).
// svg-country-flags has each flag in its own proportions (public domain, from Wikimedia). It is from 2022,
// so those changed since, and two that are there with the arms of the state, come from elsewhere.
import fs from 'node:fs';

const countries = JSON.parse(fs.readFileSync('src/data/countries.json', 'utf8'));
/** flag-icons (MIT) is up to date but 4:3 (640 x 480): the field is made wider, the emblem stays as it is. */
function widened(id, width) {
  const x = (width - 640) / -2;
  return fs.readFileSync(`node_modules/flag-icons/flags/4x3/${id}.svg`, 'utf8')
    .replace('viewBox="0 0 640 480"', `viewBox="${x} 0 ${width} 480"`).replaceAll('M0 0h640', `M${x} 0h${width}`).replaceAll('H0Z', `H${x}Z`);
}
const svg = (w, h, paths) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${paths}</svg>\n`;
const own = {
  SY: widened('sy', 720),  // 2025
  KG: widened('kg', 800),  // 2023
  PE: svg(3, 2, '<path fill="#d91023" d="M0 0h3v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/>'),
  CR: svg(10, 6, '<path fill="#002b7f" d="M0 0h10v6H0z"/><path fill="#fff" d="M0 1h10v4H0z"/><path fill="#ce1126" d="M0 2h10v2H0z"/>'),
};
const ratios = {};
for (const { id } of countries) {
  const file = `${id.toLowerCase()}.svg`;
  const text = own[id] ?? fs.readFileSync(`node_modules/svg-country-flags/svg/${file}`, 'utf8');
  const [, , w, h] = /viewBox="([^"]+)"/.exec(text)[1].trim().split(/[\s,]+/).map(Number);
  ratios[id] = Math.round((w / h) * 1000) / 1000;
  // Fills its box exactly: a rounding error would leave a hairline at an edge
  fs.writeFileSync(`public/flags/${file}`, text.replace(/<svg([^>]*?)(\s+preserveAspectRatio="[^"]*")?([^>]*)>/, '<svg$1$3 preserveAspectRatio="none">'));
}
fs.writeFileSync('src/data/flags.json', JSON.stringify(ratios) + '\n');
console.log(Object.keys(ratios).length, 'flags');
