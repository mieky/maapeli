// Basic facts and a piece of trivia about a country. The browser knows the names of languages and currencies.
import { t } from './index';
import data from '../data/facts.json';
import triviaEn from './trivia.en.json';
import triviaFi from './trivia.fi.json';
import triviaMore from './trivia-more.json';

interface Facts { people: number; area: number; languages: string[]; money: string }
const facts = data as Record<string, Facts>;
const trivia: Record<'fi' | 'en', Record<string, string[]>> = { fi: triviaFi, en: triviaEn };
const SHOWN = 3;

const nameOf = (lang: string, type: 'language' | 'currency', code: string): string | undefined => {
  try { return new Intl.DisplayNames(lang, { type, fallback: 'none' }).of(code); } catch { return undefined; }
};

/** What is told, each with its name. What the browser has no name for is left out. */
export function factsOf(id: string): [name: string, value: string][] {
  const f = facts[id];
  if (!f) return [];
  const { lang } = t;
  const languages = f.languages.map((c) => (c === 'ber' ? t.berber : nameOf(lang, 'language', c))).filter((n): n is string => !!n);
  const money = nameOf(lang, 'currency', f.money)?.replace(/ (BCEAO|BEAC)$/, '').replace('Swazimaan', 'Eswatinin');
  return [
    [t.people, t.peopleShort(f.people)],
    [t.areaName, t.area(f.area)],
    ...(languages.length ? [[languages.length > 1 ? t.languages : t.language, t.several(languages.slice(0, SHOWN), languages.length > SHOWN)] as [string, string]] : []),
    ...(money ? [[t.money, money] as [string, string]] : []),
  ];
}
/** With a capital letter, as a name on its own. */
export function languageName(code: string): string {
  const n = code === 'ber' ? t.berber : nameOf(t.lang, 'language', code) ?? code;
  return n[0]!.toUpperCase() + n.slice(1);
}
/** A claim by its id, such as FI or FI2; a country's id gives its first one. */
export const triviaOf = (claim: string): string => trivia[t.lang][claim.slice(0, 2)]?.[Number(claim.slice(2) || 1) - 1] ?? '';
/** What a claim left open, such as which two countries it meant, told once the answer is known. Makes sense without the claim. Empty when there is nothing to add. */
export const moreOf = (claim: string): string => (triviaMore as Record<string, string[]>)[claim]?.[t.lang === 'fi' ? 0 : 1] ?? '';
