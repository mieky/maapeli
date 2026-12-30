import { countries } from '../data';
import { capitalName, countryName, t } from '../i18n';

/** Case, accents, spaces and punctuation do not matter. */
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^\p{L}]/gu, '').replace(/ø/g, 'o').replace(/ł/g, 'l');

/** Number of single-letter changes; swapping two neighbouring letters is one change. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}
const allowed = (length: number) => (length >= 9 ? 2 : length >= 5 ? 1 : 0);

export type AnswerKind = 'country' | 'capital';
const accepted = (kind: AnswerKind, id: string): string[] =>
  (kind === 'country' ? [countryName(id), ...(t.otherNames.countries[id] ?? [])] : [capitalName(id), ...(t.otherNames.capitals[id] ?? [])]).filter(Boolean).map(plain);

/**
 * The country a typed answer means, or '' if none. An exact name always wins and typos are
 * allowed only towards the asked country, so "Slovenia" is never taken for a misspelt "Slovakia".
 */
export function meaning(kind: AnswerKind, typed: string, asked: string): string {
  const text = plain(typed);
  if (!text) return '';
  if (accepted(kind, asked).includes(text)) return asked;
  const exact = countries.find((c) => accepted(kind, c.id).includes(text));
  if (exact) return exact.id;
  return accepted(kind, asked).some((name) => distance(text, name) <= allowed(name.length)) ? asked : '';
}
