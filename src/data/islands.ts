import type { Nature } from './nature';

/** A part of the map of countries: a country or an area as a whole, the piece of it at a point, or its pieces inside a box from west and south to east and north. */
export type Where = [of: string] | [of: string, lon: number, lat: number] | [of: string, west: number, south: number, east: number, north: number];

// Id, which never changes (* easy) | name and a fact told after the answer, in Finnish and in English | where it is on the map of countries, + between parts | a point in it | how wide its map is, km
// Islands that are countries are asked in the ordinary games. Checked against the articles in scripts/island-sources.json. Nothing whose owner is disputed, unless the fact leaves that alone
const LIST = {
  island: `
GL*|Grönlanti|Greenland|Grönlanti on maailman suurin saari. Se kuuluu Tanskaan.|Greenland is the largest island in the world. It belongs to Denmark.|GL|-41,73
NG*|Uusi-Guinea|New Guinea|Uusi-Guinea on maailman toiseksi suurin saari. Sen jakaa kaksi maata.|New Guinea is the second largest island in the world. Two countries share it.|ID,138,-4+PG,143,-6|141,-5.5
BO*|Borneo|Borneo|Borneo on maailman kolmanneksi suurin saari. Sen jakaa kolme maata.|Borneo is the third largest island in the world. Three countries share it.|ID,114,-1+MY,115,4+BN,114.6,4.6|114,1
SU*|Sumatra|Sumatra|Sumatralla elää tiikereitä ja orankeja. Saari kuuluu Indonesiaan.|Tigers and orangutans live on Sumatra. The island belongs to Indonesia.|ID,102,-1|102,-0.5
JA*|Jaava|Java|Jaavalla asuu enemmän ihmisiä kuin millään muulla saarella.|More people live on Java than on any other island.|ID,110,-7.3|110,-7.3
SW|Sulawesi|Sulawesi|Sulawesi on Borneon itäpuolella. Se kuuluu Indonesiaan.|Sulawesi is east of Borneo. It belongs to Indonesia.|ID,120,-2|121,-2
HI|Hainan|Hainan|Hainan on Kiinan eteläisin maakunta.|Hainan is the southernmost province of China.|CN,109.8,19.2|109.8,19.2
BA|Baffinin\u00adsaari|Baffin Island|Baffininsaari on Kanadan suurin saari.|Baffin Island is the largest island in Canada.|CA,-70,67|-71,69
VA|Vancouverin\u00adsaari|Vancouver Island|Vancouverinsaari on Kanadan länsirannikolla.|Vancouver Island is by the west coast of Canada.|CA,-125.5,49.6|-125.5,49.6
HO*|Honshu|Honshu|Honshu on Japanin suurin saari. Siellä on pääkaupunki Tokio.|Honshu is the largest island of Japan. The capital, Tokyo, is there.|JP,138,36|138,36.5
HK|Hokkaido|Hokkaido|Hokkaido on Japanin neljästä pääsaaresta pohjoisin.|Hokkaido is the northernmost of the four main islands of Japan.|JP,143,43.4|143,43.4
TA*|Tasmania|Tasmania|Tasmaniassa elää pussipeto, jonka nimi on tasmaniantuholainen.|The Tasmanian devil lives in the wild only in Tasmania.|AU,146.6,-42|146.6,-42
SI*|Sisilia|Sicily|Sisilia on Välimeren suurin saari. Se kuuluu Italiaan.|Sicily is the largest island in the Mediterranean. It belongs to Italy.|IT,14,37.5|14,37.5
SA*|Sardinia|Sardinia|Sardinian laguuneissa elää flamingoja. Saari kuuluu Italiaan.|Flamingos live in the lagoons of Sardinia. The island belongs to Italy.|IT,9,40|9,40
CO|Korsika|Corsica|Ranskan keisari Napoleon syntyi Korsikassa.|Napoleon, the emperor of France, was born in Corsica.|FR,9.1,42.1|9.1,42.1
CR*|Kreeta|Crete|Kreeta on Kreikan suurin saari.|Crete is the largest island of Greece.|GR,24.9,35.2|24.9,35.2
GO*|Gotlanti|Gotland|Gotlanti on Ruotsin suurin saari. Sieltä on löytynyt viikinkien hopea-aarre.|Gotland is the largest island of Sweden. A Viking silver treasure was found there.|SE,18.5,57.4|18.5,57.4
SM*|Saaren\u00admaa|Saaremaa|Saarenmaa on Viron suurin saari.|Saaremaa is the largest island of Estonia.|EE,22.5,58.4|22.5,58.4
IM|Mansaari|Isle of Man|Mansaarelta tulee kissa, jolla on hyvin lyhyt häntä tai ei häntää ollenkaan.|The Manx cat is from here. It has a very short tail or none at all.|IM|-4.5,54.2
TF|Tulimaa|Tierra del Fuego|Tulimaa on Etelä-Amerikan eteläkärjessä. Sen jakavat Argentiina ja Chile.|Tierra del Fuego is at the southern tip of South America. Argentina and Chile share it.|AR,-67.5,-54.3+CL,-69.5,-53.8|-68.8,-54
PR*|Puerto Rico|Puerto Rico|Puerto Ricossa elää pieni coquí-sammakko. Saari kuuluu Yhdysvaltoihin.|A small frog called the coquí lives in Puerto Rico. It belongs to the United States.|PR|-66.5,18.2|3000
CW|Curaçao|Curaçao|Curaçao on Karibianmerellä, lähellä Venezuelaa. Se kuuluu Alankomaihin.|Curaçao is in the Caribbean Sea, near Venezuela. It belongs to the Netherlands.|CW|-69,12.2|2600
BM|Bermuda|Bermuda|Bermudalla on rantoja, joiden hiekka on vaaleanpunaista.|Some of the beaches of Bermuda have pink sand.|BM|-64.8,32.3|4500
ZA*|Sansibar|Zanzibar|Sansibarissa kasvatetaan mausteita, kuten neilikkaa. Se kuuluu Tansaniaan.|Spices such as cloves are grown in Zanzibar. It belongs to Tanzania.|TZ,39.35,-6.1|39.35,-6.1|2200
RE|Réunion|Réunion|Réunionilla on toimiva tulivuori. Saari kuuluu Ranskaan.|There is an active volcano on Réunion. The island belongs to France.|FR,55.5,-21.1|55.5,-21.1|3600
SO|Sokotra|Socotra|Sokotralla kasvaa lohikäärmepuita, joiden mahla on punaista. Se kuuluu Jemeniin.|Dragon's blood trees with red sap grow on Socotra. It belongs to Yemen.|YE,53.8,12.5|53.8,12.5|3000
PA*|Pääsiäis\u00adsaari|Easter Island|Pääsiäissaarella on lähes tuhat suurta kivipatsasta. Saari kuuluu Chileen.|There are almost a thousand big stone statues on Easter Island. It belongs to Chile.|CL,-110,-28,-108,-26|-109.3,-27.1|9000
GU|Guam|Guam|Guam on Mikronesian suurin saari. Se kuuluu Yhdysvaltoihin.|Guam is the largest island in Micronesia. It belongs to the United States.|GU|144.8,13.4|6500
NI|Niue|Niue|Niue on yksi maailman suurimmista korallisaarista.|Niue is one of the largest coral islands in the world.|NU|-169.9,-19|8000`,
  area: `
AK*|Alaska|Alaska|Alaska on Yhdysvaltain suurin osavaltio. Se ostettiin Venäjältä.|Alaska is the largest state of the United States. It was bought from Russia.|US,-152,65|-152,64
HA*|Havaiji|Hawaii|Havaijin saaret ovat tulivuoria. Ne ovat yksi Yhdysvaltain osavaltioista.|The islands of Hawaii are volcanoes. They are one of the states of the United States.|US,-161,18,-154,23|-157,20.5|9000
GF*|Ranskan Guayana|French Guiana|Täältä laukaistaan avaruusraketteja. Alue kuuluu Ranskaan.|Space rockets are launched here. The area belongs to France.|FR,-53,4|-53,4
KG*|Kaliningrad|Kaliningrad|Kaliningrad kuuluu Venäjään, mutta sen naapurit ovat Puola ja Liettua.|Kaliningrad belongs to Russia, but its neighbours are Poland and Lithuania.|RU,21.5,54.7|21.5,54.7|1800
HG*|Hongkong|Hong Kong|Täällä on enemmän pilvenpiirtäjiä kuin missään muussa kaupungissa.|There are more skyscrapers here than in any other city.|HK|114.1,22.4|3000
AX*|Ahvenan\u00admaa|Åland|Ahvenanmaa kuuluu Suomeen. Siellä puhutaan ruotsia.|Åland belongs to Finland. People there speak Swedish.|FI,19,59.8,21,60.6|20,60.2|1300
SV*|Huippu\u00advuoret|Svalbard|Huippuvuorilla elää jääkarhuja. Saaret kuuluvat Norjaan.|Polar bears live in Svalbard. The islands belong to Norway.|NO,8,76,35,81|18,78.8
FO*|Färsaaret|Faroe Islands|Täällä on 18 isompaa saarta. Ne kuuluvat Tanskaan.|There are 18 larger islands here. They belong to Denmark.|FO|-6.9,62.1|2600
SH|Shetlanti|Shetland|Shetlannista tulee pieni ja pörröinen poni. Saaret kuuluvat Iso-Britanniaan.|A small and shaggy pony is from Shetland. The islands belong to the United Kingdom.|GB,-2.6,59.8,0,61|-1.3,60.3|1800
CN*|Kanarian\u00adsaaret|Canary Islands|Kanariansaarista suurin on Teneriffa. Ne kuuluvat Espanjaan.|The largest of the Canary Islands is Tenerife. They belong to Spain.|ES,-19,27,-13,30|-15.7,28.3|2800
BL*|Baleaarit|Balearic Islands|Mallorca ja Ibiza ovat Baleaareja. Saaret kuuluvat Espanjaan.|Majorca and Ibiza are two of the Balearic Islands. They belong to Spain.|ES,1,38,5,41|3,39.5|1900
AZ|Azorit|Azores|Azoreilla on yhdeksän saarta keskellä Atlanttia. Ne kuuluvat Portugaliin.|The Azores are nine islands in the middle of the Atlantic. They belong to Portugal.|PT,-32,36,-24,40|-27.5,38.4|4600
GA*|Galápagos\u00adsaaret|Galápagos Islands|Täällä elää jättiläiskilpikonnia. Saaret kuuluvat Ecuadoriin.|Giant tortoises live here. The islands belong to Ecuador.|EC,-93,-2,-88,2|-90.7,-0.5|3600
FK*|Falklandin\u00adsaaret|Falkland Islands|Falklandinsaarilla elää viisi eri pingviinilajia.|Five kinds of penguins live in the Falkland Islands.|FK|-59.4,-51.7|2600
KY|Cayman\u00adsaaret|Cayman Islands|Täällä voi uida rauskujen kanssa. Saaret kuuluvat Iso-Britanniaan.|You can swim with stingrays here. The islands belong to the United Kingdom.|KY|-80.9,19.4|2600
NC|Uusi-Kaledonia|New Caledonia|Täällä elää kagu, lintu joka ei osaa lentää. Saaret kuuluvat Ranskaan.|The kagu lives here, a bird that cannot fly. The islands belong to France.|NC|165.7,-21.3|4600
PF|Ranskan Polynesia|French Polynesia|Täällä on yli sata saarta. Suurin niistä on Tahiti.|There are over a hundred islands here. The largest is Tahiti.|PF|-149.4,-17.6|11000
CK|Cookin\u00adsaaret|Cook Islands|Täällä on 15 saarta keskellä Tyyntämerta.|There are 15 islands here in the middle of the Pacific.|CK|-159.8,-21.2|8500`,
} as const;

export const islands: Nature[] = (Object.keys(LIST) as (keyof typeof LIST)[]).flatMap((kind) => LIST[kind].trim().split('\n').map((line): Nature => {
  const [key, fi, en, factFi, factEn, where, at, wide] = line.split('|') as [string, string, string, string, string, string, string, string?];
  const code = key.replace('*', '');
  return {
    id: `I-${code}`, easy: key !== code, kind, lines: [], point: at.split(',').map(Number) as [number, number], ...(wide ? { wide: Number(wide) } : {}),
    where: where.split('+').map((x) => { const [of, ...n] = x.split(','); return [of, ...n.map(Number)] as Where; }),
    name: { fi, en }, fact: { fi: factFi, en: factEn },
  };
}));
