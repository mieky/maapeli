import { round } from './round';
import type { RegionId } from '../data';
import type { Feat } from '../engine/trophies';
import type { Clue, Direction } from '../ui/geo';
import type { Mode } from '../data/modes';
import capitalNames from './capitals.fi.json';
import landmarkTexts from './landmarks.fi.json';
import stateNames from './states.fi.json';
import countryNames from './countries.fi.json';

// All text shown in the game, in Finnish. To add a language: copy this file, translate it,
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
const modeNames: Record<Mode, string> = { find: 'Kartta', flags: 'Liput', capitals: 'Pääkaupungit', landmarks: 'Tietovisa' };
const number = (n: number, decimals = 0) => n.toLocaleString('fi-FI', { maximumFractionDigits: decimals });
const easyTexts: Record<Mode, string> = {
  find: 'Tutuimmat maat ensin, kaksi yritystä ja vihje',
  flags: 'Tutuimmat maat ensin, kolme vaihtoehtoa',
  capitals: 'Tutuimmat maat ensin, kolme vaihtoehtoa',
  landmarks: 'Kuvia ja väitteitä, tutuimmat maat ensin',
};
const hardTexts: Record<Mode, string> = {
  find: 'Kaikki maat, yksi yritys',
  flags: 'Kaikki maat, samannäköisiä lippuja',
  capitals: 'Kaikki maat, kuusi vaihtoehtoa',
  landmarks: 'Kaikki maat, kuusi vaihtoehtoa',
};

const feats: Record<Feat, { name: string; text: string }> = {
  rounds: { name: 'Ahkera pelaaja', text: 'Pelaa kierroksia loppuun' },
  perfect: { name: 'Virheetön', text: 'Kaikki oikein ensimmäisellä' },
  bestStreak: { name: 'Putki päällä', text: 'Oikeita vastauksia peräkkäin' },
  comebacks: { name: 'Sisukas', text: 'Opi maa, joka meni väärin' },
  longest: { name: 'Kestävyys', text: 'Vastaa moneen yhdessä Monta!-pelissä' },
  known: { name: 'Maailman tuntija', text: 'Osaa maita kaikissa peleissä' },
  small: { name: 'Kääpiövaltioiden tuntija', text: 'Opi pienimpiä valtioita' },
};

const brutalTexts: Record<Mode, string> = {
  find: 'Kartta ilman rajoja, yksi yritys',
  flags: 'Kirjoita maan nimi itse',
  capitals: 'Kirjoita vastaus itse',
  landmarks: 'Kirjoita maan nimi itse',
};
/** Also right when typed. */
const otherNames: { countries: Record<string, string[]>; capitals: Record<string, string[]> } = {
  countries: {
    GB: ['Britannia', 'Yhdistynyt kuningaskunta', 'UK'], US: ['USA', 'Amerikan yhdysvallat', 'Amerikka'], NL: ['Hollanti'],
    AE: ['Yhdistyneet arabiemiirikunnat', 'Arabiemiraatit', 'Emiraatit'], CZ: ['Tšekin tasavalta'], BY: ['Belarus'], CD: ['Kongo-Kinshasa'],
    CG: ['Kongo-Brazzaville', 'Kongo'], SZ: ['Swazimaa'], MM: ['Burma'], VA: ['Vatikaanivaltio', 'Vatikaanin kaupunkivaltio'], BA: ['Bosnia'],
    MK: ['Makedonia'], CV: ['Cabo Verde'], TL: ['Timor-Leste'], BS: ['Bahamasaaret', 'Bahamas'], CI: ['Côte d’Ivoire'], ST: ['São Tomé'],
  },
  capitals: {
    BO: ['La Paz'], ZA: ['Kapkaupunki', 'Bloemfontein'], LK: ['Kotte', 'Colombo'], MX: ['Mexico City', 'Ciudad de México'], GT: ['Guatemala City'],
    US: ['Washington D.C.'], UA: ['Kiev', 'Kyiv'], CN: ['Beijing'], KW: ['Kuwait City'], VA: ['Vatikaanivaltio'],
    MN: ['Ulaanbaatar'], PA: ['Panama City'], IN: ['Delhi'],
  },
};

const whereTo = (what: string, direction: Direction | null, size: Clue['size']) => {
  const parts = [direction && directions[direction], size && (size === 'bigger' ? 'isompi' : 'pienempi')].filter(Boolean);
  return `${parts.length ? `${what} on ${parts.join(' ja ')}. Se` : what} on yksi värillisistä.`;
};
const towards = ['', 'Pronssiin', 'Hopeaan', 'Kultaan', 'Platinaan'];

export const fi = {
  otherNames,
  countries: countryNames as Record<string, string>,
  stateNames: stateNames as Record<string, string>,
  capitals: capitalNames as Record<string, string>,
  /** Name and one fact for each. */
  landmarks: landmarkTexts as Record<string, string[]>,
  regions: regionNames,
  modes: modeNames,
  gameName: 'Maapeli',
  short: 'FI',
  otherLang: { id: 'en' as 'fi' | 'en', name: 'In English' },
  whatToPractise: 'Mitä harjoitellaan?',
  world: 'Koko maailma',
  toDark: 'Tumma ulkoasu',
  toLight: 'Vaalea ulkoasu',
  soundOn: 'Äänet päällä',
  soundOff: 'Äänet pois',
  myProgress: 'Osaamiseni',
  practiseHard: 'Treenaa vaikeita',
  hardWaiting: (n: number) => (n === 0 ? 'Ei vaikeita juuri nyt' : n === 1 ? '1 maa odottaa' : `${n} maata odottaa`),
  where: 'Missä pelataan?',
  level: 'Vaikeustaso',
  easy: 'Helppo',
  easyText: easyTexts,
  hard: 'Vaikea',
  hardText: hardTexts,
  brutal: 'Armoton',
  brutalText: brutalTexts,
  brutalLocked: (n: number, goal: number) => `Aukeaa, kun osaat vaikealla ${goal} maata. Nyt ${n}.`,
  smallOnes: 'Pienet valtiot',
  brutalOpened: (mode: string) => `Armoton taso aukesi: ${mode.toLowerCase()}!`,
  greenland: 'Grönlanti kuuluu Tanskaan, joten sitä ei kysytä. Kokeile toista kohtaa.',
  typeHelp: 'Pienet kirjoitusvirheet eivät haittaa.',
  typeCountry: 'Kirjoita maa',
  typeCapital: 'Kirjoita pääkaupunki',
  answer: 'Vastaa',
  dontKnow: 'En tiedä',
  howMany: 'Montako maata?',
  count: (n: number) => `${n} maata`,
  change: 'Muuta',
  done: 'Valmis',
  surprise: 'Sekoita!',
  play: 'Pelaa',
  endless: 'Monta!',
  endlessCount: 'monta maata',
  tally: (found: number, streak: number) => `Oikein ${found}${streak >= 3 ? ` · ${streak} putkeen!` : ''}`,
  version: 'versio',
  quit: 'Lopeta',
  goOn: 'Jatka',
  allRight: 'Onneksi olkoon, sait kaikki oikein!',
  clearedAll: (place: string, n: number) => `${place}: ${n} maata.`,
  confirmQuit: 'Lopetetaanko kierros?',
  findOnMap: 'Etsi kartalta',
  questionOf: (i: number, total: number) => `Kysymys ${i} / ${total}`,
  askHelp: 'Napauta oikeaa maata. Karttaa voi lähentää kahdella sormella.',
  thatIs: (name: string) => `Tuossa on ${name}.`,
  clue: ({ direction, size }: Clue) =>
    whereTo('Oikea maa', direction, size),
  stateClue: ({ direction, size }: Clue) => whereTo('Oikea osavaltio', direction, size),
  correct: 'Oikein!',
  wrong: 'Ei ihan.',
  correctSecond: 'Oikein, löysit sen!',
  shownInGreen: (name: string) => `${name} näkyy nyt vihreänä.`,
  flag: 'Lippu',
  capital: 'Pääkaupunki',
  landmark: 'Nähtävyys',
  claim: 'Tiesitkö?',
  whichCountry: 'Mistä maasta on kyse?',
  whereIsThis: 'Missä maassa tämä on?',
  about: 'Tietoa',
  options: 'Asetukset',
  people: (n: number) => (n >= 1e9 ? `${number(n / 1e9, 2)} miljardia asukasta` : n >= 1e6 ? `${number(n / 1e6, n < 1e7 ? 1 : 0)} miljoonaa asukasta` : `${number(n < 1e4 ? round(n, 2) : round(n, 3))} asukasta`),
  area: (n: number) => `${number(n < 10 ? n : round(n, 3), n < 10 ? 1 : 0)} km²`,
  languages: (names: string[], more: boolean) => `${names.length > 1 ? 'Kielet' : 'Kieli'}: ${names.join(', ')}${more ? ' ym.' : ''}`,
  money: (name: string) => `Raha: ${name}`,
  berber: 'berberi',
  facts: 'Maiden tiedot',
  languageSource: 'Kielet ja rahat:',
  factsText: 'Väkiluku ja pinta-ala, osin täydennettynä:',
  privacy: 'Yksityisyys',
  privacyText: 'Edistyminen tallentuu vain tähän laitteeseen, eikä mitään tietoja lähetetä minnekään.',
  madeBy: 'Vibetys',
  testedBy: 'Pelitestaus',
  thanksTo: 'Kiitokset',
  sources: 'Liput ja kartta',
  photos: 'Nähtävyyksien kuvat',
  photosText: 'Kuvat ovat Wikimedia Commonsista. Ne on pienennetty peliä varten.',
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
  trophies: 'Palkinnot',
  medals: (n: number, total: number) => `${n}/${total} mitalia`,
  playing: 'Pelaaminen',
  feats,
  tiers: ['', 'Pronssi', 'Hopea', 'Kulta', 'Platina'],
  /** For finishing a whole game, and all of Maapeli. */
  masters: { find: 'Kartan mestari', flags: 'Lippujen mestari', capitals: 'Pääkaupunkien mestari', landmarks: 'Tietovisan mestari', platinum: 'Maapelin mestari' } as Record<Mode | 'platinum', string>,
  finishing: 'Pelin läpäisy',
  finishGame: 'Läpäise peli: ansaitse siitä kultaa jokaisessa maanosassa.',
  finishAll: 'Läpäise koko Maapeli: ansaitse kultaa kaikista muista palkinnoista.',
  gameFinished: 'Olet läpäissyt tämän pelin. Hienoa!',
  allFinished: 'Olet läpäissyt koko Maapelin. Uskomatonta!',
  noMedal: 'Ei vielä',
  golds: (n: number, total: number) => `${n}/${total} kultaa`,
  nextTier: (tier: number, n: number, goal: number) => `${towards[tier]} ${n}/${goal}`,
  /** A trophy looked at up close: what counts, how much of it each medal takes, and what is missing. */
  trophyHow: {
    find: 'Löydä maat kartalta.', flags: 'Tunnista maat ja liput.', capitals: 'Yhdistä maat ja pääkaupungit.', landmarks: 'Tunnista maat kuvista ja väitteistä.',
    rounds: 'Pelaa kierroksia loppuun asti. Kierroksessa pitää olla vähintään viisi vastausta.',
    perfect: 'Vastaa koko kierros oikein ensimmäisellä yrityksellä. Kierroksessa pitää olla vähintään viisi vastausta.',
    bestStreak: 'Vastaa oikein monta kertaa peräkkäin saman kierroksen aikana. Toisella yrityksellä löytynyt maa käy myös.',
    comebacks: 'Opi maa, joka meni ensin väärin: vastaa siihen oikein kahdesti peräkkäin.',
    longest: 'Valitse maiden määräksi Monta! ja vastaa niin moneen kysymykseen kuin jaksat.',
    known: 'Opi maita kaikissa peleissä. Sama maa lasketaan jokaisessa pelissä erikseen.',
    small: 'Opi maailman 25 pienintä valtiota kartalla, lippuina ja pääkaupunkeina. Jokainen peli lasketaan erikseen.',
  } as Record<Mode | Feat, string>,
  countryRule: 'Maan osaa, kun vastaa oikein ensimmäisellä yrityksellä. Jos maa on joskus mennyt väärin, tarvitaan kaksi oikein peräkkäin.',
  trophyGoal: (what: Feat | 'region', n: number): string => ({
    region: n === 1 ? '1 osattu maa' : `${n} osattua maata`,
    rounds: `${n} pelattua kierrosta`,
    perfect: n === 1 ? '1 virheetön kierros' : `${n} virheetöntä kierrosta`,
    bestStreak: `${n} oikein peräkkäin`,
    comebacks: n === 1 ? '1 opittu maa' : `${n} opittua maata`,
    longest: `${n} vastausta samassa pelissä`,
    known: `${n} osattua maata`,
    small: `${n} osattua maata`,
  })[what],
  gotTrophy: ['Ei vielä mitalia', 'Sait pronssin!', 'Sait hopean!', 'Sait kullan!', 'Sait platinan!'],
  toNextTier: (tier: number, left: number) => `${towards[tier]} puuttuu vielä ${left}.`,
  bestSoFar: (tier: number, best: number, goal: number) => `${towards[tier]} tarvitaan ${goal}. Paras tuloksesi on ${best}.`,
  allTiers: 'Tämä on paras mitali. Hienoa!',
  states: 'Yhdysvaltain osavaltiot',
  askState: 'Napauta oikeaa osavaltiota. Karttaa voi lähentää kahdella sormella.',
  statesFound: 'osavaltiota löytyi',
  specials: 'Erikoispelit',
  specialOpened: (name: string) => `Erikoispeli aukesi: ${name}!`,
  tryNow: 'Kokeile heti',
  /** Until it opens only a hint is given. */
  special: {
    small: { hint: 'Pieni, pienempi, pienin', opens: (n: number, goal: number) => `Aukeaa ${goal} mitalilla. Nyt ${n}.`, known: (n: number, total: number) => `Osaat ${n}/${total} maata, lippua ja pääkaupunkia` },
    states: { hint: 'Yksi maa, monta palaa', opens: (n: number, goal: number) => `Aukeaa Pohjois- ja Väli-Amerikan kartan hopealla. Nyt ${n}/${goal} maata.`, known: (n: number, total: number) => `Osaat ${n}/${total}` },
  },
  aim: 'Tavoittele',
  aimAtThis: 'Pelaa tätä',
  goalLeft: (tier: number, left: number) => `${towards[tier]} enää ${left === 1 ? '1 maa' : `${left} maata`}!`,
  goalShort: (tier: number, left: number) => `${towards[tier]} enää ${left}`,
  goalReached: (tier: number) => ['', 'Pronssi', 'Hopea', 'Kulta', 'Platina'][tier] + ' saavutettu!',
  close: 'Sulje',
  newTrophy: 'Uusi palkinto!',
  newTrophies: 'Uusia palkintoja!',
  /** Bronze, silver and gold of one country. */
  mastery: ['', 'Osaat: pronssi', 'Osaat: hopea', 'Osaat: kulta'],
  nextMastery: ['', 'Hopean saa, kun vastaa oikein vaikealla.', 'Kullan saa, kun vastaa kolmesti putkeen oikein.', ''],
  status: { known: 'Osaat tämän!', learning: 'Harjoittelussa', unseen: 'Ei vielä kysytty' },
  legend: {
    known: (n: number) => `Osaan ${n}`,
    learning: (n: number) => `Harjoittelussa ${n}`,
    unseen: (n: number) => `Kysymättä ${n}`,
  },
};

export type Strings = typeof fi;
