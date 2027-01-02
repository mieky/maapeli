import type { Lang } from '../i18n';
import { islands, type Where } from './islands';
import drawn from './nature.json';

type Natural = 'river' | 'lake' | 'range' | 'peak';
export type Kind = Natural | 'island' | 'area';
/** A river, a lake or a mountain, or in a game of its own an island, asked by its place on the map. Its id starts with `N-` or `I-`, so it is never mixed up with a country. */
export interface Nature {
  id: string; easy: boolean; kind: Kind;
  point: [number, number];
  /** How it is drawn, lines or rings of longitudes and latitudes; a peak has only its point. */
  lines: [number, number][][];
  /** Open water on the map of countries: drawn roughly under the land, which covers what is too much. */
  under?: boolean;
  /** How wide a part of the world is shown around a small one, km. Less near a border, so that its side can be told. */
  wide?: number;
  /** An island or an area is a part of the map of countries. */
  where?: Where[];
  name: Record<Lang, string>; fact: Record<Lang, string>;
}

// Id, which never changes (* easy) | name and a fact told after the answer, in Finnish and in English | where a peak is, and how wide its map, km
// A soft hyphen tells where a long name may be split. Only the best known and the most important. Checked against the articles in scripts/nature-sources.json
const LIST: Record<Natural, string> = {
  river: `
NI*|Niili|Nile|Niili virtaa aavikon halki Välimereen. Se on maailman pisimpiä jokia.|The Nile flows through a desert to the Mediterranean. It is one of the longest rivers in the world.
AM*|Amazon|Amazon|Amazonissa virtaa enemmän vettä kuin missään muussa joessa.|The Amazon carries more water than any other river.
MI*|Mississippi|Mississippi|Mississippi virtaa Yhdysvaltain halki pohjoisesta etelään.|The Mississippi flows through the United States from north to south.
DA*|Tonava|Danube|Tonava kulkee kymmenen maan kautta, useamman kuin mikään muu joki.|The Danube passes through ten countries, more than any other river.
RH*|Rein|Rhine|Rein alkaa Sveitsin Alpeilta ja laskee Pohjanmereen.|The Rhine begins in the Swiss Alps and flows into the North Sea.
VO*|Volga|Volga|Volga on Euroopan pisin joki. Se laskee Kaspianmereen.|The Volga is the longest river in Europe. It flows into the Caspian Sea.
YA*|Jangtse|Yangtze|Jangtse on Aasian pisin joki.|The Yangtze is the longest river in Asia.
HU|Keltainen\u00adjoki|Yellow River|Joen vesi on keltaista lietteestä, jota se kuljettaa.|The river is yellow from the silt that it carries.
GA*|Ganges|Ganges|Ganges on hinduille pyhä joki.|The Ganges is a sacred river to Hindus.
ME|Mekong|Mekong|Mekong virtaa kuuden maan kautta. Viimeinen niistä on Vietnam.|The Mekong flows through six countries. The last one is Vietnam.
CO*|Kongo|Congo|Kongo on maailman syvin joki. Se ylittää päiväntasaajan kahdesti.|The Congo is the deepest river in the world. It crosses the equator twice.
NG|Niger|Niger|Niger kaartaa kuin bumerangi ja laskee mereen Nigeriassa.|The Niger curves like a boomerang and meets the sea in Nigeria.`,
  lake: `
CA*|Kaspian\u00admeri|Caspian Sea|Nimestään huolimatta sitä pidetään maailman suurimpana järvenä.|In spite of its name it is often called the largest lake in the world.
SU*|Yläjärvi|Lake Superior|Yläjärvi on pinta-alaltaan maailman suurin makean veden järvi.|Lake Superior has the largest area of all freshwater lakes.
MC|Michigan\u00adjärvi|Lake Michigan|Viidestä Suuresta järvestä vain tämä on kokonaan Yhdysvalloissa.|It is the only one of the five Great Lakes that is wholly in the United States.
VI*|Victoria\u00adjärvi|Lake Victoria|Victoriajärvi on Afrikan suurin järvi.|Lake Victoria is the largest lake in Africa.
TA|Tanganjika\u00adjärvi|Lake Tanganyika|Tanganjikajärvi on maailman pisin makean veden järvi.|Lake Tanganyika is the longest freshwater lake in the world.
BA*|Baikal|Lake Baikal|Baikal on maailman syvin järvi, yli 1 600 metriä.|Lake Baikal is the deepest lake in the world, over 1,600 metres.
TI*|Titicaca\u00adjärvi|Lake Titicaca|Titicacajärvellä asutaan kaisloista tehdyillä saarilla.|People live on Lake Titicaca on islands made of reeds.
LA*|Laatokka|Lake Ladoga|Laatokka on Euroopan suurin järvi.|Lake Ladoga is the largest lake in Europe.
SA*|Saimaa|Saimaa|Saimaa on Suomen suurin järvi. Siellä elää saimaannorppa.|Saimaa is the largest lake in Finland. It is home to the Saimaa ringed seal.
MR|Maracaibo\u00adjärvi|Lake Maracaibo|Maracaibojärvellä salamoi enemmän kuin missään muualla.|Lake Maracaibo has more lightning than anywhere else.`,
  range: `
HI*|Himalaja|Himalayas|Himalaja on maailman korkein vuoristo.|The Himalayas are the highest mountains in the world.
AL*|Alpit|Alps|Alpit ulottuvat kahdeksan maan alueelle.|The Alps stretch across eight countries.
AN*|Andit|Andes|Andit on maailman pisin vuoristo, jos merten alaisia ei lasketa.|The Andes are the longest mountain range on land.
RO*|Kallio\u00advuoret|Rocky Mountains|Kalliovuorilla elää harmaakarhuja.|Grizzly bears live in the Rocky Mountains.
UR*|Ural|Ural Mountains|Uralin sanotaan erottavan Euroopan ja Aasian.|The Urals are said to divide Europe from Asia.
AT|Atlas\u00advuoret|Atlas Mountains|Atlasvuoret erottavat Saharan Välimeren rannikosta.|The Atlas Mountains separate the Sahara from the Mediterranean coast.
PY*|Pyreneet|Pyrenees|Pyreneet ovat Ranskan ja Espanjan rajalla. Niiden keskellä on Andorra.|The Pyrenees are on the border of France and Spain, with Andorra in the middle.
CU|Kaukasus|Caucasus|Kaukasus on Mustanmeren ja Kaspianmeren välissä.|The Caucasus is between the Black Sea and the Caspian Sea.
KA|Karpaatit|Carpathians|Karpaateilla elää paljon karhuja, etenkin Romaniassa.|Many bears live in the Carpathians, most of all in Romania.
SC*|Skandit|Scandinavian Mountains|Skandit kulkevat Norjan ja Ruotsin rajaa pitkin.|The mountains run along the border of Norway and Sweden.`,
  peak: `
EV*|Mount Everest|Mount Everest|Mount Everest on maailman korkein vuori, 8 849 metriä.|Mount Everest is the highest mountain in the world, 8,849 metres.|86.925,27.988
KK|K2|K2|K2 on maailman toiseksi korkein vuori, 8 611 metriä.|K2 is the second highest mountain in the world, 8,611 metres.|76.513,35.881
KI*|Kilimanjaro|Kilimanjaro|Kilimanjaro on Afrikan korkein vuori, 5 895 metriä.|Kilimanjaro is the highest mountain in Africa, 5,895 metres.|37.355,-3.076
MB*|Mont Blanc|Mont Blanc|Mont Blanc on Alppien korkein vuori. Nimi tarkoittaa valkoista vuorta.|Mont Blanc is the highest mountain in the Alps. Its name means white mountain.|6.865,45.833,2200
EL|Elbrus|Mount Elbrus|Elbrusta pidetään usein Euroopan korkeimpana vuorena.|Mount Elbrus is often called the highest mountain in Europe.|42.439,43.355
ET*|Etna|Mount Etna|Etna on yksi maailman vilkkaimmista tulivuorista.|Mount Etna is one of the most active volcanoes in the world.|14.993,37.751
VE|Vesuvius|Mount Vesuvius|Vesuvius hautasi Pompejin kaupungin tuhkaan vuonna 79.|Mount Vesuvius buried the city of Pompeii in ash in the year 79.|14.426,40.821
OL*|Olympos|Mount Olympus|Tarujen mukaan Kreikan jumalat asuivat Olymposvuorella.|In the myths the gods of Greece lived on Mount Olympus.|22.35,40.085
FU*|Fuji|Mount Fuji|Fuji on Japanin korkein vuori ja samalla tulivuori.|Mount Fuji is the highest mountain in Japan, and a volcano.|138.73,35.36
PO|Popocatépetl|Popocatépetl|Popocatépetl on tulivuori. Sen nimi tarkoittaa savuavaa vuorta.|Popocatépetl is a volcano. Its name means smoking mountain.|-98.623,19.023
AC*|Aconcagua|Aconcagua|Aconcagua on Amerikan korkein vuori, 6 961 metriä.|Aconcagua is the highest mountain in the Americas, 6,961 metres.|-70.011,-32.653
MK*|Mauna Kea|Mauna Kea|Merenpohjasta mitattuna Mauna Kea on Mount Everestiäkin korkeampi.|Measured from the sea floor, Mauna Kea is taller than Mount Everest.|-155.468,19.821
UL*|Uluru|Uluru|Uluru on valtava punainen kallio ja pyhä paikka alkuperäiskansalle.|Uluru is a huge red rock, sacred to the Aboriginal people of the area.|131.036,-25.345
HA*|Halti|Halti|Suomen korkein kohta, 1 324 metriä, on Haltin rinteellä.|The highest point of Finland, 1,324 metres, is on the slope of Halti.|21.265,69.308,1400
AR|Ararat|Mount Ararat|Ararat on Turkin korkein vuori. Tarinan mukaan Nooan arkki jäi sinne.|Mount Ararat is the highest in Turkey. In the story Noah's Ark came to rest there.|44.298,39.702
TE|Teide|Teide|Teide on tulivuori Teneriffan saarella ja Espanjan korkein vuori.|Teide is a volcano on the island of Tenerife, and the highest mountain in Spain.|-16.642,28.272
TB*|Pöytävuori|Table Mountain|Pöytävuoren huippu on tasainen kuin pöytä. Se on Kapkaupungissa.|The top of Table Mountain is flat like a table. It is in Cape Town.|18.403,-33.957`,
};

const shapes = drawn as unknown as Record<string, { point: [number, number]; lines: [number, number][][]; under?: boolean }>;
export const nature: Nature[] = (Object.keys(LIST) as Natural[]).flatMap((kind) => LIST[kind].trim().split('\n').map((line): Nature => {
  const [key, fi, en, factFi, factEn, at] = line.split('|') as [string, string, string, string, string, string?];
  const code = key.replace('*', '');
  const [lon, lat, wide] = at?.split(',').map(Number) ?? [];
  const shape = lon !== undefined && lat !== undefined ? { point: [lon, lat] as [number, number], lines: [], ...(wide ? { wide } : {}) } : shapes[code]!;
  return { id: `N-${code}`, easy: key !== code, kind, ...shape, name: { fi, en }, fact: { fi: factFi, en: factEn } };
}));
const index = new Map([...nature, ...islands].map((x) => [x.id, x]));
export const naturalThing = (id: string): Nature | undefined => index.get(id);
