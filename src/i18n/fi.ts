import type { RegionId } from '../data';
import type { Feat } from '../engine/trophies';
import type { Clue, Direction } from '../ui/geo';
import type { Mode } from '../data/modes';
import capitalNames from './capitals.fi.json';
import countryNames from './countries.fi.json';

// All text shown in the game. To add a language: copy this file, translate it,
// generate its country names in scripts/build-data.mjs and pick it in index.ts.
const regionNames: Record<RegionId, string> = {
  europe: 'Eurooppa',
  asia: 'Aasia',
  africa: 'Afrikka',
  'north-america': 'Pohjois- ja Väli-Amerikka',
  'south-america': 'Etelä-Amerikka',
  oceania: 'Oseania',
};

const directions: Record<Direction, string> = { north: 'pohjoisempana', south: 'etelämpänä', east: 'idempänä', west: 'lännempänä' };
const modeNames: Record<Mode, string> = { find: 'Kartta', flags: 'Liput', capitals: 'Pääkaupungit' };
const easyTexts: Record<Mode, string> = {
  find: 'Tutuimmat maat ensin, kaksi yritystä ja vihje',
  flags: 'Tutuimmat maat ensin, kolme vaihtoehtoa',
  capitals: 'Tutuimmat maat ensin, kolme vaihtoehtoa',
};
const hardTexts: Record<Mode, string> = {
  find: 'Kaikki maat, yksi yritys',
  flags: 'Kaikki maat, samannäköisiä lippuja',
  capitals: 'Kaikki maat, kuusi vaihtoehtoa',
};

const feats: Record<Feat, { name: string; text: string }> = {
  rounds: { name: 'Ahkera pelaaja', text: 'Pelaa kierroksia loppuun' },
  perfect: { name: 'Virheetön', text: 'Kaikki oikein ensimmäisellä' },
  bestStreak: { name: 'Putki päällä', text: 'Oikeita vastauksia peräkkäin' },
  comebacks: { name: 'Sisukas', text: 'Opi maa, joka meni väärin' },
  longest: { name: 'Kestävyys', text: 'Vastauksia loputtomassa pelissä' },
  known: { name: 'Maailman tuntija', text: 'Osaa maita kaikissa peleissä' },
};

export const fi = {
  countries: countryNames as Record<string, string>,
  capitals: capitalNames as Record<string, string>,
  regions: regionNames,
  modes: modeNames,
  whatToPractise: 'Mitä harjoitellaan?',
  world: 'Koko maailma',
  soundOn: 'Äänet päällä',
  soundOff: 'Äänet pois',
  myProgress: 'Osaamiseni',
  practiseHard: 'Treenaa vaikeita',
  hardWaiting: (n: number) => (n === 1 ? '1 maa odottaa' : `${n} maata odottaa`),
  where: 'Missä pelataan?',
  level: 'Vaikeustaso',
  easy: 'Helppo',
  easyText: easyTexts,
  hard: 'Vaikea',
  hardText: hardTexts,
  howMany: 'Montako maata?',
  play: (n: number) => `Pelaa: ${n} maata`,
  playEndless: 'Pelaa',
  endless: 'Loputon',
  tally: (found: number, streak: number) => `Oikein ${found}${streak >= 3 ? ` · ${streak} putkeen!` : ''}`,
  version: 'versio',
  quit: 'Lopeta',
  confirmQuit: 'Lopetetaanko kierros?',
  findOnMap: 'Etsi kartalta',
  questionOf: (i: number, total: number) => `Kysymys ${i} / ${total}`,
  askHelp: 'Napauta oikeaa maata. Karttaa voi lähentää kahdella sormella.',
  thatIs: (name: string) => `Tuossa on ${name}.`,
  clue: ({ direction, size }: Clue) =>
    `Oikea maa on ${directions[direction]}${size ? ` ja ${size === 'bigger' ? 'isompi' : 'pienempi'}` : ''}. Se on yksi värillisistä.`,
  correct: 'Oikein!',
  wrong: 'Ei ihan.',
  correctSecond: 'Oikein, löysit sen!',
  shownInGreen: (name: string) => `${name} näkyy nyt vihreänä.`,
  flag: 'Lippu',
  capital: 'Pääkaupunki',
  whoseFlag: 'Minkä maan lippu?',
  pickFlag: 'Valitse oikea lippu',
  whatCapital: 'Mikä on pääkaupunki?',
  whoseCapital: 'Minkä maan pääkaupunki?',
  chooseHelp: 'Valitse oikea vaihtoehto.',
  oneMoreTry: 'Kokeile vielä kerran!',
  thatFlagIs: (name: string) => `Tuon lipun maa on ${name}.`,
  thatCapitalIs: (city: string, name: string) => `${city} on toisen maan pääkaupunki (${name}).`,
  notThat: (name: string) => `${name} ei ole oikein.`,
  rightAnswer: (name: string) => `Oikea vastaus on ${name}.`,
  answersRight: 'oikein',
  next: 'Seuraava',
  results: 'Tulokset',
  map: 'Kartta',
  zoomIn: 'Lähennä',
  zoomOut: 'Loitonna',
  perfect: 'Täydellistä!',
  great: 'Hienosti meni!',
  goodPractice: 'Hyvä harjoitus!',
  countriesFound: 'maata löytyi',
  onFirstTry: (n: number) => `${n} ensimmäisellä yrityksellä`,
  worthPractising: 'Näitä kannattaa harjoitella',
  practiseThese: 'Harjoittele näitä',
  newRound: 'Uusi kierros',
  home: 'Alkuun',
  back: 'Takaisin',
  countriesOf: (n: number, total: number) => `${n}/${total} maata`,
  trophies: 'Trofeet',
  medals: (n: number, total: number) => `${n}/${total} mitalia`,
  playing: 'Pelaaminen',
  feats,
  tiers: ['', 'Pronssi', 'Hopea', 'Kulta'],
  nextTier: (tier: number, n: number, goal: number) => `${['Pronssiin', 'Hopeaan', 'Kultaan'][tier]} ${n}/${goal}`,
  newTrophy: 'Uusi trofee!',
  newTrophies: 'Uusia trofeita!',
  status: { known: 'Osaat tämän!', learning: 'Harjoittelussa', unseen: 'Ei vielä kysytty' },
  legend: {
    known: (n: number) => `Osaan ${n}`,
    learning: (n: number) => `Harjoittelussa ${n}`,
    unseen: (n: number) => `Kysymättä ${n}`,
  },
};

export type Strings = typeof fi;
