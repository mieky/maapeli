// Places on the map that are not countries of the game. They are never asked and count for nothing, but the map tells what they are.
import { countryName, t } from './index';

type Both = [fi: string, en: string];
interface Area { name: Both; /** The country it belongs to, or how it is governed. */ of: string | Both; fact: Both }

const CROWN: Both = ['Britannian kruunu, mutta ei Iso-Britannia', 'The British Crown, but not the United Kingdom'];
const DISPUTED: Both = ['Kiistelty alue', 'A disputed area'];
const FREE: Both = ['Itsehallinto, yhteistyössä Uuden-Seelannin kanssa', 'Governs itself, in association with New Zealand'];

export const AREAS: Record<string, Area> = {
  GL: { name: ['Grönlanti', 'Greenland'], of: 'DK', fact: ['Maailman suurin saari. Suurin osa siitä on jään peitossa.', 'The largest island in the world. Most of it is covered with ice.'] },
  EH: { name: ['Länsi-Sahara', 'Western Sahara'], of: DISPUTED, fact: ['Melkein koko alue on aavikkoa, ja siellä asuu hyvin vähän ihmisiä.', 'Nearly all of it is desert, and very few people live there.'] },
  FO: { name: ['Färsaaret', 'Faroe Islands'], of: 'DK', fact: ['Täällä on 18 isompaa saarta. Niiden välillä kuljetaan siltoja ja tunneleita pitkin.', 'There are 18 larger islands here. Bridges and tunnels join the main ones.'] },
  PR: { name: ['Puerto Rico', 'Puerto Rico'], of: 'US', fact: ['Täällä elää pieni coquí-sammakko. Se on saanut nimensä omasta äänestään.', 'A small frog called the coquí lives here. It is named after the sound it makes.'] },
  VI: { name: ['Yhdysvaltain Neitsytsaaret', 'U.S. Virgin Islands'], of: 'US', fact: ['Yhdysvallat osti nämä saaret Tanskalta vuonna 1917.', 'The United States bought these islands from Denmark in 1917.'] },
  GU: { name: ['Guam', 'Guam'], of: 'US', fact: ['Mikronesian suurin saari.', 'The largest island in Micronesia.'] },
  MP: { name: ['Pohjois-Mariaanit', 'Northern Mariana Islands'], of: 'US', fact: ['Saarten itäpuolella on Mariaanien hauta, maailman merien syvin kohta.', 'East of the islands is the Mariana Trench, the deepest place in the sea.'] },
  AS: { name: ['Amerikan Samoa', 'American Samoa'], of: 'US', fact: ['Yhdysvaltain eteläisin alue. Se on päiväntasaajan eteläpuolella.', 'The southernmost part of the United States. It is south of the Equator.'] },
  BM: { name: ['Bermuda', 'Bermuda'], of: 'GB', fact: ['Täällä on rantoja, joiden hiekka on vaaleanpunaista.', 'Some of the beaches here have pink sand.'] },
  KY: { name: ['Caymansaaret', 'Cayman Islands'], of: 'GB', fact: ['Täällä voi uida rauskujen kanssa.', 'You can swim with stingrays here.'] },
  TC: { name: ['Turks- ja Caicossaaret', 'Turks and Caicos Islands'], of: 'GB', fact: ['Saarijono Bahaman kaakkoispuolella.', 'A chain of islands southeast of the Bahamas.'] },
  VG: { name: ['Brittiläiset Neitsytsaaret', 'British Virgin Islands'], of: 'GB', fact: ['Täällä on noin 60 saarta, mutta vain noin 16 saarella asutaan.', 'There are about 60 islands here, but people live on only about 16 of them.'] },
  AI: { name: ['Anguilla', 'Anguilla'], of: 'GB', fact: ['Nimi tarkoittaa ankeriasta, sillä saari on pitkä ja kapea.', 'The name means an eel, as the island is long and narrow.'] },
  MS: { name: ['Montserrat', 'Montserrat'], of: 'GB', fact: ['Täällä on toimiva tulivuori. Pääkaupunki jouduttiin jättämään sen takia tyhjäksi.', 'There is an active volcano here. The capital had to be left empty because of it.'] },
  FK: { name: ['Falklandinsaaret', 'Falkland Islands'], of: 'GB', fact: ['Täällä elää viisi eri pingviinilajia. Myös Argentiina pitää saaria ominaan.', 'Five kinds of penguins live here. Argentina says the islands are its own too.'] },
  GS: { name: ['Etelä-Georgia ja Eteläiset Sandwichsaaret', 'South Georgia and the South Sandwich Islands'], of: 'GB', fact: ['Täällä ei asu kukaan pysyvästi. Myös Argentiina pitää saaria ominaan.', 'Nobody lives here for good. Argentina says the islands are its own too.'] },
  SH: { name: ['Saint Helena, Ascension ja Tristan da Cunha', 'Saint Helena, Ascension and Tristan da Cunha'], of: 'GB', fact: ['Ranskan keisari Napoleon lähetettiin Saint Helenalle, ja hän eli siellä elämänsä loppuun.', 'Napoleon, the emperor of France, was sent to Saint Helena and lived there for the rest of his life.'] },
  PN: { name: ['Pitcairninsaaret', 'Pitcairn Islands'], of: 'GB', fact: ['Täällä asuu vain muutama kymmenen ihmistä.', 'Only a few dozen people live here.'] },
  IO: { name: ['Chagossaaret', 'Chagos Islands'], of: DISPUTED, fact: ['Täällä on yli tuhat saarta, mutta useimmat niistä ovat hyvin pieniä.', 'There are over a thousand islands here, but most of them are very small.'] },
  JE: { name: ['Jersey', 'Jersey'], of: CROWN, fact: ['Saari on lähempänä Ranskaa kuin Englantia.', 'The island is closer to France than to England.'] },
  GG: { name: ['Guernsey', 'Guernsey'], of: CROWN, fact: ['Saari tunnetaan omasta lehmärodustaan.', 'The island is known for its own breed of cows.'] },
  IM: { name: ['Mansaari', 'Isle of Man'], of: CROWN, fact: ['Täältä tulee manx-kissa, jolla on hyvin lyhyt häntä tai ei häntää ollenkaan.', 'The Manx cat is from here. It has a very short tail or none at all.'] },
  AW: { name: ['Aruba', 'Aruba'], of: 'NL', fact: ['Saari on Karibianmerellä, lähellä Venezuelaa.', 'The island is in the Caribbean Sea, near Venezuela.'] },
  CW: { name: ['Curaçao', 'Curaçao'], of: 'NL', fact: ['Saari on Karibianmerellä, lähellä Venezuelaa.', 'The island is in the Caribbean Sea, near Venezuela.'] },
  SX: { name: ['Sint Maarten', 'Sint Maarten'], of: 'NL', fact: ['Saaren eteläosa kuuluu Alankomaihin ja pohjoisosa Ranskaan.', 'The south of the island belongs to the Netherlands and the north to France.'] },
  MF: { name: ['Saint-Martin', 'Saint-Martin'], of: 'FR', fact: ['Saaren pohjoisosa kuuluu Ranskaan ja eteläosa Alankomaihin.', 'The north of the island belongs to France and the south to the Netherlands.'] },
  BL: { name: ['Saint-Barthélemy', 'Saint-Barthélemy'], of: 'FR', fact: ['Saari kuului lähes sata vuotta Ruotsille.', 'The island belonged to Sweden for almost a hundred years.'] },
  PM: { name: ['Saint-Pierre ja Miquelon', 'Saint-Pierre and Miquelon'], of: 'FR', fact: ['Pala Ranskaa aivan Kanadan rannikon vieressä.', 'A piece of France right by the coast of Canada.'] },
  PF: { name: ['Ranskan Polynesia', 'French Polynesia'], of: 'FR', fact: ['Täällä on yli sata saarta. Suurin niistä on Tahiti.', 'There are over a hundred islands here. The largest is Tahiti.'] },
  NC: { name: ['Uusi-Kaledonia', 'New Caledonia'], of: 'FR', fact: ['Täällä elää kagu, lintu joka ei osaa lentää.', 'The kagu lives here, a bird that cannot fly.'] },
  WF: { name: ['Wallis ja Futuna', 'Wallis and Futuna'], of: 'FR', fact: ['Täällä on kolme perinteistä kuningaskuntaa.', 'There are three traditional kingdoms here.'] },
  TF: { name: ['Ranskan eteläiset alueet', 'French Southern Lands'], of: 'FR', fact: ['Täällä ei asu kukaan pysyvästi, mutta tutkijoita käy töissä.', 'Nobody lives here for good, but scientists come to work.'] },
  HK: { name: ['Hongkong', 'Hong Kong'], of: 'CN', fact: ['Täällä on enemmän pilvenpiirtäjiä kuin missään muussa kaupungissa.', 'There are more skyscrapers here than in any other city.'] },
  MO: { name: ['Macao', 'Macao'], of: 'CN', fact: ['Alue kuului Portugalille vuoteen 1999 asti.', 'The area was ruled by Portugal until 1999.'] },
  CX: { name: ['Joulusaari ja Kookossaaret', 'Christmas Island and Cocos Islands'], of: 'AU', fact: ['Joulusaarella punaiset ravut vaeltavat joka vuosi suurina joukkoina mereen.', 'Every year great crowds of red crabs walk to the sea on Christmas Island.'] },
  HM: { name: ['Heard ja McDonaldinsaaret', 'Heard and McDonald Islands'], of: 'AU', fact: ['Täällä on toimivia tulivuoria, mutta ei yhtään asukasta.', 'There are active volcanoes here, but nobody lives here.'] },
  NF: { name: ['Norfolkinsaari', 'Norfolk Island'], of: 'AU', fact: ['Saaren lipussa on puu, joka kasvaa täällä luonnostaan.', 'The flag of the island has a tree on it that is native here.'] },
  CK: { name: ['Cookinsaaret', 'Cook Islands'], of: FREE, fact: ['Täällä on 15 saarta keskellä Tyyntämerta.', 'There are 15 islands here in the middle of the Pacific.'] },
  NU: { name: ['Niue', 'Niue'], of: FREE, fact: ['Yksi maailman suurimmista korallisaarista.', 'One of the largest coral islands in the world.'] },
};

const inLang = (b: Both): string => b[t.lang === 'fi' ? 0 : 1];
export const isArea = (id: string): boolean => id in AREAS;
export const areaName = (id: string): string => inLang(AREAS[id]!.name);
export const areaFact = (id: string): string => inLang(AREAS[id]!.fact);
export function areaOf(id: string): string {
  const { of } = AREAS[id]!;
  return typeof of === 'string' ? countryName(of) : inLang(of);
}
/** Why it is not asked. */
export const areaWhy = (id: string): string => (AREAS[id]!.of === DISPUTED ? t.disputed : t.noCountry);

/** Parts of countries far from the rest of them, which the map tells by their own name: the country, a box around it from west and south to east and north, and the name. */
export const PARTS: [of: string, box: [number, number, number, number], name: Both][] = [
  ['FR', [-55, 2, -51, 6], ['Ranskan Guayana', 'French Guiana']],
  ['FR', [-62, 15.7, -60.9, 16.7], ['Guadeloupe', 'Guadeloupe']],
  ['FR', [-61.4, 14.2, -60.7, 15], ['Martinique', 'Martinique']],
  ['FR', [55, -21.6, 56, -20.7], ['Réunion', 'Réunion']],
  ['FR', [44.8, -13.2, 45.5, -12.5], ['Mayotte', 'Mayotte']],
  ['US', [-180, 51, -129.9, 72], ['Alaska', 'Alaska']],
  ['US', [-161, 18, -154, 23], ['Havaiji', 'Hawaii']],
  ['NL', [-68.6, 11.9, -68, 12.5], ['Bonaire', 'Bonaire']],
  ['ES', [-19, 27, -13, 30], ['Kanariansaaret', 'Canary Islands']],
  ['PT', [-32, 36, -24, 40], ['Azorit', 'Azores']],
  ['PT', [-17.6, 32, -16, 33.3], ['Madeira', 'Madeira']],
  ['NO', [8, 76, 35, 81], ['Huippuvuoret', 'Svalbard']],
  ['RU', [19, 54, 23, 55.4], ['Kaliningrad', 'Kaliningrad']],
  ['AO', [11.8, -5.9, 13.3, -4.2], ['Kabinda', 'Cabinda']],
  ['YE', [52, 11.8, 55, 13], ['Sokotra', 'Socotra']],
  ['IN', [92, 6.5, 94.5, 14], ['Andamaanit ja Nikobaarit', 'Andaman and Nicobar Islands']],
  ['EC', [-92.5, -2, -88.5, 2], ['Galápagossaaret', 'Galápagos Islands']],
];
/** The name of the part of a country at this place, if it has one of its own. */
export function partName(of: string, [lon, lat]: [number, number]): string | null {
  const part = PARTS.find(([c, [w, s, e, n]]) => c === of && lon >= w && lon <= e && lat >= s && lat <= n);
  return part ? inLang(part[2]) : null;
}
