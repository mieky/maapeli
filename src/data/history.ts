import type { Lang } from '../i18n';

/** Something that happened, asked by where it was. Its id starts with `H-`, so it is never mixed up with a country. */
export interface Happening {
  id: string; easy: boolean;
  year: number;    // negative before the common era
  about: boolean;  // the year is not known exactly
  country: string; // the country of today where the place is
  what: Record<Lang, string>; more: Record<Lang, string>;
}

// Id, which never changes (* easy) | year (~ about) | country of today | what happened, and what is told after the answer, in Finnish and in English
// Checked against the articles in scripts/history-sources.json. What happened never names the country
const LIST = `
PO*|79|IT|Tulivuori hautasi Pompejin kaupungin|A volcano buried the city of Pompeii|Vesuvius peitti kaupungin tuhkaan. Sen kaduilla voi yhä kävellä.|Vesuvius covered the city in ash. You can still walk its streets.
OL*|-776|GR|Pidettiin ensimmäiset tunnetut olympialaiset|The first known Olympic Games were held|Kisat pidettiin Olympiassa. Aluksi ainoa laji oli juoksu.|The games were held in Olympia. At first the only event was a running race.
KP*|1783|FR|Ihmiset nousivat ensi kertaa ilmaan kuumailmapallolla|People first flew in a hot-air balloon|Montgolfierin veljesten pallo lensi Pariisin yllä.|The balloon of the Montgolfier brothers flew over Paris.
GU*|~1455|DE|Gutenberg painoi kuuluisan Raamattunsa|Gutenberg printed his famous Bible|Se oli Euroopan ensimmäisiä irtokirjaimilla painettuja kirjoja.|It was one of the first books in Europe printed with movable type.
BW*|1989|DE|Kaupungin kahtia jakanut muuri avattiin|The wall that split a city in two was opened|Muuri oli jakanut Berliiniä 28 vuotta.|The wall had divided Berlin for 28 years.
TI*|1912|GB|Titanic lähti ainoalle matkalleen|The Titanic set out on its only voyage|Laiva lähti Southamptonista. Se osui jäävuoreen neljä päivää myöhemmin.|The ship left Southampton. It hit an iceberg four days later.
FO*|1863|GB|Jalkapalloliitto sopi jalkapallon säännöt|The Football Association agreed on the rules of football|Ne sovittiin Lontoossa. Nykyiset säännöt ovat niiden perillisiä.|They were agreed in London. Today's rules grew out of them.
CO*|1492|ES|Kolumbus lähti purjehtimaan länteen|Columbus set sail to the west|Hän etsi reittiä Aasiaan mutta päätyi Amerikkaan.|He was looking for a way to Asia but ended up in America.
LE*|1932|DK|Puuseppä perusti leluyrityksen, josta tuli Lego|A carpenter started the toy company that became Lego|Nimi tulee tanskan sanoista "leg godt", leiki hyvin.|The name comes from the Danish words "leg godt", play well.
VA*|1628|SE|Hieno sotalaiva Vasa upposi heti ensimmäisellä matkallaan|The grand warship Vasa sank on its very first voyage|Laiva nostettiin merestä vuonna 1961. Se on nyt museossa Tukholmassa.|The ship was raised from the sea in 1961. It is now in a museum in Stockholm.
NA*|1907|FI|Naisia valittiin ensi kertaa maailmassa eduskuntaan|Women were elected to a parliament for the first time in the world|Eduskuntaan valittiin 19 naista.|Nineteen women were elected.
KA|1357|CZ|Kuuluisan Kaarlensillan rakentaminen alkoi|The building of the famous Charles Bridge began|Silta on Prahassa. Sitä reunustaa 30 patsasta.|The bridge is in Prague. It is lined with 30 statues.
CU|1867|PL|Tutkija Marie Curie syntyi|The scientist Marie Curie was born|Hän syntyi Varsovassa. Hän sai kaksi Nobelin palkintoa.|She was born in Warsaw. She won two Nobel Prizes.
AL*|930|IS|Viikingit perustivat kansankokouksen, joka toimii yhä|Vikings founded a parliament that still meets today|Althingi on maailman vanhimpia parlamentteja.|The Althing is one of the oldest parliaments in the world.
VG*|1497|PT|Vasco da Gama lähti etsimään meritietä Intiaan|Vasco da Gama set out to find the sea route to India|Hän lähti Lissabonista ja purjehti Afrikan ympäri.|He left from Lisbon and sailed around Africa.
PR*|1863|CH|Perustettiin Punainen Risti auttamaan haavoittuneita|The Red Cross was founded to help the wounded|Se perustettiin Genevessä. Sen merkki on maan lippu väärin päin väritettynä.|It was founded in Geneva. Its sign is the country's flag with the colours swapped.
TF|1791|AT|Mozartin ooppera Taikahuilu esitettiin ensi kerran|Mozart's opera The Magic Flute was first performed|Ensi-ilta oli Wienissä. Mozart johti orkesteria itse.|It opened in Vienna. Mozart himself conducted the orchestra.
RE|1642|NL|Rembrandt sai valmiiksi maalauksen Yövartio|Rembrandt finished his painting The Night Watch|Maalaus on Amsterdamissa. Se on yli neljä metriä leveä.|The painting is in Amsterdam. It is more than four metres wide.
WA|1815|BE|Napoleon hävisi viimeisen taistelunsa Waterloossa|Napoleon lost his last battle at Waterloo|Waterloo on lähellä Brysseliä.|Waterloo is close to Brussels.
RK|1974|HU|Ernő Rubik keksi värikkään pulmakuution|Ernő Rubik invented his colourful puzzle cube|Rubik oli opettaja Budapestissa.|Rubik was a teacher in Budapest.
NG|~-3200|IE|Rakennettiin Newgrangen suuri hautakumpu|The great mound of Newgrange was built|Talvipäivänseisauksen aamuna aurinko paistaa kummun sisään asti.|At sunrise on the shortest day, sunlight reaches deep inside it.
SV*|~-210|CN|Keisarin hautaan laitettiin tuhansia savisotilaita|Thousands of clay soldiers were placed by an emperor's tomb|Maanviljelijät löysivät sotilaat vahingossa vuonna 1974.|Farmers found the soldiers by accident in 1974.
PA*|105|CN|Cai Lun esitteli keisarille tavan tehdä paperia|Cai Lun showed the emperor a way to make paper|Hän käytti puunkuorta, hamppua, riepuja ja kalaverkkoja.|He used tree bark, hemp, rags and fishing nets.
TM*|~1632|IN|Hallitsija alkoi rakentaa Taj Mahalia vaimonsa muistoksi|A ruler began to build the Taj Mahal in memory of his wife|Valkoinen marmorihauta on Agran kaupungissa.|The white marble tomb is in the city of Agra.
SH*|1964|JP|Maailman ensimmäinen luotijuna lähti liikkeelle|The world's first bullet train started running|Juna kulki Tokion ja Osakan väliä 210 kilometriä tunnissa.|It ran between Tokyo and Osaka at 210 kilometres an hour.
CG*|1206|MN|Tšingis-kaanista tuli suuren valtakunnan hallitsija|Genghis Khan became the ruler of a great empire|Hän yhdisti aron heimot. Valtakunnasta tuli valtava.|He united the tribes of the steppe. The empire grew huge.
AK|~1150|KH|Angkor Vatin valtava temppeli valmistui|The huge temple of Angkor Wat was finished|Temppeli on maan lipussa.|The temple is on the country's flag.
TA|1815|ID|Tambora-tulivuori purkautui valtavalla voimalla|The volcano Tambora erupted with enormous force|Tuhka viilensi maapalloa, ja seuraavana vuonna jäi monin paikoin kesä väliin.|Its ash cooled the Earth, and many places had no summer the next year.
GT|~-9500|TR|Göbekli Tepeen alettiin pystyttää kivipylväitä|People began to raise stone pillars at Göbekli Tepe|Ne ovat tuhansia vuosia vanhempia kuin Egyptin pyramidit.|They are thousands of years older than the pyramids of Egypt.
KI*|~-3200|IQ|Urukin kaupungissa alettiin kirjoittaa savitauluihin|People in the city of Uruk began to write on clay tablets|Nuolenpääkirjoitus on maailman vanhimpia kirjoituksia.|Cuneiform is one of the oldest kinds of writing in the world.
MD|~-2500|PK|Rakennettiin Mohenjo-daron suuri kaupunki|The great city of Mohenjo-daro was built|Osassa taloista oli jo kylpyhuone, ja katujen varsilla oli viemärit.|Some houses already had a bathroom, and the streets had drains.
BK*|2010|AE|Avattiin maailman korkein rakennus, Burj Khalifa|The world's tallest building, the Burj Khalifa, was opened|Torni on Dubaissa. Se on 828 metriä korkea.|The tower is in Dubai. It is 828 metres tall.
SJ*|1443|KR|Kuningas Sejong kehitti kansalleen omat kirjaimet|King Sejong created an alphabet for his people|Ennen sitä kirjoitettiin vaikeilla kiinalaisilla merkeillä.|Before that, people wrote with difficult Chinese characters.
SB|1960|LK|Valittiin maailman ensimmäinen naispääministeri|The world's first woman prime minister was chosen|Hän oli Sirimavo Bandaranaike.|She was Sirimavo Bandaranaike.
MG|1521|PH|Magalhães kuoli kesken purjehduksen maailman ympäri|Magellan died during the voyage around the world|Hän kaatui taistelussa Mactanin saarella. Yksi laiva pääsi kotiin asti.|He fell in a battle on the island of Mactan. One ship made it all the way home.
GA|1961|KZ|Juri Gagarin lähti ensimmäisenä ihmisenä avaruuteen|Yuri Gagarin set off as the first human in space|Raketti nousi Baikonurista. Silloin paikka kuului Neuvostoliittoon.|The rocket took off from Baikonur, which was then in the Soviet Union.
PY*|~-2560|EG|Rakennettiin Gizan suuri pyramidi|The Great Pyramid of Giza was built|Se oli maailman korkein rakennus yli 3 700 vuotta.|It was the tallest building in the world for over 3,700 years.
TU*|1922|EG|Löytyi nuoren kuninkaan Tutankhamonin aarrehauta|The tomb of the young king Tutankhamun was found|Haudassa oli yli 5 000 esinettä ja kultainen naamio.|It held more than 5,000 objects and a golden mask.
SU|1869|EG|Avattiin Suezin kanava kahden meren väliin|The Suez Canal was opened between two seas|Sen ansiosta laivojen ei tarvitse kiertää Afrikkaa.|Thanks to it, ships need not go around Africa.
HT*|1967|ZA|Ihmiselle siirrettiin ensi kertaa toisen ihmisen sydän|A human heart was transplanted for the first time|Leikkaus tehtiin Kapkaupungissa.|The operation was done in Cape Town.
ND*|1994|ZA|Nelson Mandelasta tuli presidentti|Nelson Mandela became president|Hän oli ollut vankilassa 27 vuotta, koska vastusti rotusortoa.|He had spent 27 years in prison for fighting racial injustice.
DL|1974|ET|Löytyi Lucy, yli kolme miljoonaa vuotta vanha ihmisen sukulainen|Lucy was found, a relative of humans over three million years old|Tutkijat kuuntelivat leirissä Beatlesin laulua, ja luuranko sai nimensä siitä.|The team was playing a Beatles song at camp, and the skeleton was named after it.
LI|1871|TZ|Stanley löysi kadonneen tutkimusmatkailijan Livingstonen|Stanley found the missing explorer Livingstone|He tapasivat Ujijissa Tanganjikajärven rannalla.|They met in Ujiji on the shore of Lake Tanganyika.
QA|~859|MA|Fesiin perustettiin moskeija, josta kasvoi kuuluisa yliopisto|A mosque was founded in Fez that grew into a famous university|Sitä pidetään usein maailman vanhimpana yhä toimivana yliopistona.|It is often called the oldest university still working.
CA|~-814|TN|Perustettiin Karthago, josta tuli Rooman kilpailija|Carthage was founded, later a rival of Rome|Karthagon Hannibal vei norsuja Alppien yli.|Hannibal of Carthage took elephants across the Alps.
DJ|~1327|ML|Timbuktuun rakennettiin suuri savimoskeija|A great mud mosque was built in Timbuktu|Sen rakennutti Mansa Musa, yksi historian rikkaimmista ihmisistä.|It was built for Mansa Musa, one of the richest people in history.
NK|1957|GH|Kultarannikosta tuli itsenäinen valtio|The Gold Coast became an independent country|Maa sai uuden nimen vanhan afrikkalaisen valtakunnan mukaan.|It took its new name from an old African empire.
MT|1977|KE|Wangari Maathai alkoi istuttaa puita naisten kanssa|Wangari Maathai began to plant trees with other women|Puita on istutettu kymmeniä miljoonia. Maathai sai Nobelin rauhanpalkinnon.|Tens of millions of trees have been planted. Maathai won the Nobel Peace Prize.
DR|1979|SN|Ensimmäinen Dakar-ralli tuli maaliin|The first Dakar Rally reached the finish|Ralli lähti Pariisista ja kulki Saharan läpi.|The rally started in Paris and crossed the Sahara.
AP*|1969|US|Apollo 11 lähti kohti Kuuta|Apollo 11 set off for the Moon|Neil Armstrong astui Kuuhun neljä päivää myöhemmin.|Neil Armstrong stepped onto the Moon four days later.
WR*|1903|US|Wrightin veljekset lensivät lentokoneella|The Wright brothers flew an aeroplane|Ensimmäinen lento kesti vain 12 sekuntia.|The first flight lasted only 12 seconds.
DI*|1955|US|Avattiin maailman ensimmäinen Disneyland|The world's first Disneyland was opened|Huvipuisto on Kaliforniassa.|The park is in California.
VI*|~1021|CA|Viikingit asuivat Amerikassa kauan ennen Kolumbusta|Vikings lived in America long before Columbus|Viikinkien talojen jäänteet löytyivät Newfoundlandin saarelta.|The remains of their houses were found on the island of Newfoundland.
IN|1921|CA|Löydettiin insuliini, joka pelastaa diabetesta sairastavia|Insulin was discovered, which saves people with diabetes|Löytö tehtiin Torontossa.|The discovery was made in Toronto.
AZ*|~1325|MX|Atsteekit perustivat kaupungin keskelle järveä|The Aztecs founded a city in the middle of a lake|Tarinan mukaan paikan näytti kotka kaktuksen päällä. Se on maan lipussa.|In the story, an eagle on a cactus showed the place. It is on the country's flag.
KN*|1914|PA|Kanava yhdisti Atlantin ja Tyynenmeren|A canal joined the Atlantic and the Pacific|Ennen sitä laivat kiersivät koko Etelä-Amerikan.|Before it, ships had to go all the way around South America.
HA|1804|HT|Orjuudesta vapautuneet ihmiset perustivat oman valtion|People who had freed themselves from slavery founded a country|Se oli toinen itsenäinen valtio Amerikassa Yhdysvaltojen jälkeen.|It was the second independent country in the Americas, after the United States.
BS|1492|BS|Kolumbus nousi ensi kertaa maihin Amerikassa|Columbus first set foot in the Americas|Hän luuli tulleensa Aasian lähelle.|He thought he was close to Asia.
TK|~732|GT|Mayat rakensivat Tikaliin suuren jaguaaritemppelin|The Maya built a great jaguar temple in Tikal|Temppeli on sademetsän keskellä. Se on 47 metriä korkea.|The temple is in the middle of a rainforest. It is 47 metres high.
AR|1948|CR|Maa päätti luopua armeijastaan kokonaan|The country decided to give up its army completely|Costa Ricalla ei ole armeijaa vieläkään.|Costa Rica still has no army.
BM*|1945|JM|Reggaen tähti Bob Marley syntyi|The reggae star Bob Marley was born|Hän syntyi Nine Milen kylässä.|He was born in the village of Nine Mile.
MP*|~1450|PE|Inkat rakensivat Machu Picchun korkealle vuorille|The Incas built Machu Picchu high in the mountains|Kaupunki hylättiin noin sata vuotta myöhemmin.|The city was abandoned about a hundred years later.
WC*|1930|UY|Pelattiin ensimmäiset jalkapallon MM-kisat|The first football World Cup was played|Kotijoukkue voitti finaalissa Argentiinan 4–2.|The home team beat Argentina 4–2 in the final.
BR*|1960|BR|Maa sai aivan uuden pääkaupungin keskelle ylänköä|The country got a brand new capital in the highlands|Brasília rakennettiin alle neljässä vuodessa.|Brasília was built in less than four years.
DA*|1835|EC|Charles Darwin tutki Galápagossaarten eläimiä|Charles Darwin studied the animals of the Galápagos Islands|Hän huomasi, että eri saarilla eli erilaisia matkijalintuja.|He noticed that different islands had different mockingbirds.
MJ*|1960|CL|Sattui voimakkain koskaan mitattu maanjäristys|The strongest earthquake ever measured struck|Hyökyaalto ylitti koko Tyynenmeren Japaniin asti.|A tsunami crossed the whole Pacific to Japan.
PF*|1936|AR|Syntyi poika, josta tuli paavi Franciscus|A boy was born who became Pope Francis|Hän oli ensimmäinen paavi, joka tuli Amerikasta.|He was the first pope from the Americas.
HO|1545|BO|Vuoresta löytyi valtavasti hopeaa|A mountain full of silver was found|Potosín kaupungista tuli yksi maailman suurimmista ja rikkaimmista.|The city of Potosí became one of the largest and richest in the world.
SI|1819|CO|Simón Bolívar voitti Boyacán taistelun|Simón Bolívar won the Battle of Boyacá|Voitto toi maalle vapauden Espanjan vallasta.|The victory freed the country from Spanish rule.
JA|1933|VE|Jimmie Angel lensi maailman korkeimman putouksen yli|Jimmie Angel flew over the world's highest waterfall|Putous sai nimensä lentäjältä. Se on lähes kilometrin korkea.|The falls were named after the pilot. They are almost a kilometre high.
WZ*|1893|NZ|Kaikki naiset saivat ensi kertaa äänestää koko maan vaaleissa|All women could vote in a national election for the first time|Äänioikeutta vaativat kymmenet tuhannet allekirjoittajat.|Tens of thousands of people had signed a petition for it.
OP*|1973|AU|Avattiin oopperatalo, jonka katto näyttää purjeilta|An opera house with a roof like sails was opened|Sydneyn oopperatalon rakentaminen kesti 14 vuotta.|The Sydney Opera House took 14 years to build.
SA|2011|WS|Kalenterista hypättiin kokonainen päivä yli|A whole day was skipped in the calendar|Maa siirtyi päivämäärärajan toiselle puolelle, joten 30. joulukuuta jäi pois.|The country moved across the date line, so there was no 30 December.
HI|2009|PW|Perustettiin maailman ensimmäinen haiden suojelualue|The world's first shark sanctuary was created|Palaun vesillä haita ei saa kalastaa.|Sharks may not be fished in the waters of Palau.
`;

export const happenings: Happening[] = LIST.trim().split('\n').map((line) => {
  const [name, year, country, fi, en, moreFi, moreEn] = line.split('|') as [string, string, string, string, string, string, string];
  const code = name.replace('*', '');
  return { id: `H-${code}`, easy: name !== code, year: Number(year.replace('~', '')), about: year.startsWith('~'), country, what: { fi, en }, more: { fi: moreFi, en: moreEn } };
});
const index = new Map(happenings.map((h) => [h.id, h]));
export const happening = (id: string): Happening | undefined => index.get(id);
