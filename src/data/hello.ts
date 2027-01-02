import { countries } from '.';
import facts from './facts.json';

/** A language, asked by its greeting. Its id starts with `L-`, so it is never mixed up with a country. */
export interface Language {
  id: string; code: string; hello: string; say: { fi: string; en: string }; means: { fi: string; en: string }; easy: boolean;
  countries: string[];  // where it is an official language
  avoid: Set<string>;   // where it is also understood, or people greet much the same way: never a wrong answer there
}

const official = facts as unknown as Record<string, { languages: string[] }>;
const where = (code: string) => countries.filter((c) => official[c.id]?.languages.includes(code)).map((c) => c.id);

// Code (* easy) | greeting | said in Finnish | said in English | languages with a similar greeting, and countries to avoid
// Checked against the phrasebooks of Wikivoyage
const LIST = `
en*|Hello!|helou|heh-LOH|bi
es*|¡Hola!|oola|OH-la|ca US PH MA BZ
fr*|Bonjour!|bonžuur|bon-ZHOOR|ht crs DZ TN MA LB MU AD LA VN KH GB
ar*|مرحبا|marhaba|MAR-ha-ba|dv ber fa ur so tr ER IL SN TD
pt*|Olá!|olaa|oh-LAH|es tet
de*|Guten Tag!|guuten taak|GOO-ten tahk|nl lb DK NA IT FR
nl*|Goedemorgen!|huudemorhen|KHOO-duh-mor-khun|de lb ID ZA
ru*|Привет!|privjet|pree-VYET|uk be bg EE LV LT MD GE AM AZ UZ TM TJ MN IL
it*|Ciao!|tšau|chow|rm MT AL SI HR ME BA AR
sw*|Jambo!|džambo|JAM-bo|BI CD MZ SO KM MW ZM
el*|Γεια σου!|ja suu|YAH soo|AL
tr*|Merhaba!|merhaba|mehr-ha-BAH|ar az BG MK XK DE
sv*|Hej!|hei|hay|da no fi
no*|Hei!|hei|hay|sv da fi IS
da*|Godmorgen!|gomoorn|goh-MORN|no sv is DE
fi*|Moi!|moi|moy|sv no et da
is*|Góðan daginn!|gouðan daijin|GOH-than DIE-in|da no
zh*|你好!|ni hau|nee how|MY
ja*|こんにちは!|konnitšiwa|kon-nee-chee-wah|
ko*|안녕하세요!|annjong hasejo|an-nyong ha-se-yo|
hi*|नमस्ते|namaste|nuh-muh-STAY|ne hif BT LK BD PK MU
he*|שלום!|šalom|shah-LOHM|
pl*|Cześć!|tšešts|cheshch|cs sk
uk*|Привіт!|pryvit|prih-VEET|ru be bg PL MD
et|Tere!|tere|TEH-reh|fi
lv|Sveiki!|sveiki|SVAY-kee|lt
lt|Labas!|laabas|LAH-bahs|lv
be|Добры дзень!|dobry dzjen|DOB-ry dzyen|ru uk bg mk sr
bg|Здравей!|zdravei|zdrah-VAY|mk sr ru uk be
mk|Здраво!|zdravo|ZDRAH-voh|sr bg bs hr sl cnr
sr|Здраво!|zdravo|ZDRAH-voh|mk bg bs hr sl cnr
bs|Dobar dan!|dobar dan|DOH-bar dahn|sr hr cnr sl mk
hr|Bok!|bok|bohk|sr bs cnr sl
sl|Živjo!|živjo|ZHEE-vyoh|hr sr bs cnr
cs|Dobrý den!|dobrii den|DOH-bree den|sk pl
sk|Dobrý deň!|dobrii den|DOH-bree dyen|cs pl
hu|Szia!|sia|SEE-ah|RO SK RS
ro|Bună ziua!|buna ziua|BOO-nuh ZEE-wah|UA
sq|Përshëndetje!|pershendetje|pur-shun-DET-yeh|ME GR
ga|Dia dhuit!|diia ghit|DEE-a GHWIT|GB
mt|Bonġu!|bondžu|BON-ju|it fr
lb|Moien!|moien|MOY-en|de nl
rm|Allegra!|allegra|ah-LEG-rah|it
hy|Բարև!|barev|bah-REV|GE
ka|გამარჯობა!|gamardžoba|gah-mar-JOH-bah|
az|Salam!|salam|sah-LAHM|tr fa ar uz kk ky tk tg ps prs ur dv
kk|Сәлем!|sälem|sah-LEM|az uz ky tk tg MN
uz|Salom!|salom|sah-LOHM|az kk ky tk tg prs fa
fa|سلام|salaam|sah-LAHM|prs ps tg ar ur az ku IQ
ur|السلام علیکم|as-salaamu alaikum|as-sah-LAHM ah-LAY-kum|ar fa ps prs dv IN BD
ne|नमस्ते|namaste|nuh-muh-STAY|hi hif BT
si|ආයුබෝවන්|ajubovan|ah-yu-BOH-wan|
ta|வணக்கம்|vanakkam|vuh-NUK-kum|IN MY MU
dz|Kuzuzangpo la!|kuzuzangpo la|koo-zoo-ZANG-po la|
my|မင်္ဂလာပါ|mingalaba|ming-gah-lah-BAH|
th|สวัสดี|sawatdii|sah-wat-DEE|lo km
lo|ສະບາຍດີ|sabaidii|sah-bye-DEE|th
km|សួស្តី|suosdei|soo-uh-s'DAY|th
vi|Xin chào!|sin tšau|sin chow|
id|Selamat pagi!|selamat pagi|suh-LAH-mat PAH-gee|ms TL
fil|Kumusta!|kumusta|koo-moos-TAH|
mn|Сайн байна уу?|sain bain uu|sain BAIN oo|
am|ሰላም!|selam|suh-LAHM|ti SO DJ
so|Subax wanaagsan!|subah wanaagsan|SOO-bah wa-NAHG-san|ET KE
ber|Azul!|azul|ah-ZOOL|TN LY ML NE EG
tn|Dumela!|dumela|doo-MEH-lah|st ZA NA ZW
zu|Sawubona!|sawubona|sah-woo-BOH-nah|ss st ZW
rw|Muraho!|muraho|moo-RAH-ho|rn CD UG
mg|Salama!|salama|sah-LAH-mah|KM
ha|Sannu!|sannu|SAHN-noo|NG GH CM BJ TD
bm|I ni ce!|i ni tše|ee nee CHEH|BF CI GN SN
sg|Balao!|balao|bah-LAH-oh|CG CD CM TD
ht|Bonjou!|bonžuu|bon-ZHOO|fr crs LC DM
ay|Kamisaraki!|kamisaraki|kah-mee-sah-RAH-kee|CL
mi|Kia ora!|kia ora|KEE-ah OR-ah|
fj|Bula!|bula|BOO-lah|
sm|Talofa!|talofa|tah-LOH-fah|tvl
to|Mālō e lelei!|maaloo e lelei|MAH-loh eh leh-LAY|sm tvl
mh|Iakwe!|jokwe|YAWK-way|FM
tpi|Gude!|gude|goo-DAY|SB VU
`;

// Code | what the greeting is in Finnish | and in English, after = what it says word for word. Left out in the language itself
// Checked against the articles of Wiktionary
const MEANS = `
en|Hei!|
es|Hei!|Hello!
fr|Hyvää päivää!|Good day!
ar|Hei!|Hello!
pt|Hei!|Hello!
de|Hyvää päivää!|Good day!
nl|Hyvää huomenta!|Good morning!
ru|Hei!|Hi!
it|Hei! = palvelijasi|Hi! = your servant
sw|Hei!|Hello!
el|Hei! = terveyttä sinulle|Hello! = health to you
tr|Hei!|Hello!
sv|Hei!|Hi!
no|Hei!|Hi!
da|Hyvää huomenta!|Good morning!
fi||Hi!
is|Hyvää päivää!|Good day!
zh|Hei! = sinä hyvä|Hello! = you good
ja|Hyvää päivää!|Good afternoon!
ko|Hei! = oletko rauhassa|Hello! = are you at peace
hi|Hei! = kumarrus sinulle|Hello! = a bow to you
he|Hei! = rauha|Hello! = peace
pl|Hei!|Hi!
uk|Hei!|Hi!
et|Hei!|Hello!
lv|Hei!|Hello!
lt|Hei! = hyvä|Hi! = good
be|Hyvää päivää!|Good day!
bg|Hei! = ole terve|Hello! = be healthy
mk|Terve!|Hi!
sr|Terve!|Hi!
bs|Hyvää päivää!|Good day!
hr|Hei!|Hi!
sl|Hei!|Hi!
cs|Hyvää päivää!|Good day!
sk|Hyvää päivää!|Good day!
hu|Hei!|Hi!
ro|Hyvää päivää!|Good day!
sq|Hei!|Hello!
ga|Hei! = Jumala sinulle|Hello! = God to you
mt|Hyvää huomenta!|Good morning!
lb|Hei!|Hi!
rm|Hei!|Hello!
hy|Hei!|Hello!
ka|Hei! Sana tulee voitosta.|Hello! The word comes from victory.
az|Hei! = rauha|Hello! = peace
kk|Hei! = rauha|Hello! = peace
uz|Hei! = rauha|Hello! = peace
fa|Hei! = rauha|Hello! = peace
ur|Rauha olkoon kanssanne!|Peace be upon you!
ne|Hei! = kumarrus sinulle|Hello! = a bow to you
si|Hei! = elä pitkään|Hello! = may you live long
ta|Hei!|Hello!
dz|Hei!|Hello!
my|Hei!|Hello!
th|Hei!|Hello!
lo|Hei! = voi hyvin|Hello! = be well
km|Hei!|Hello!
vi|Hei!|Hello!
id|Hyvää huomenta!|Good morning!
fil|Mitä kuuluu?|How are you?
mn|Hei! = voitko hyvin|Hello! = are you well
am|Hei! = rauha|Hello! = peace
so|Hyvää huomenta!|Good morning!
ber|Hei!|Hello!
tn|Hei!|Hello!
zu|Hei! = me näemme sinut|Hello! = we see you
rw|Hei!|Hello!
mg|Hei!|Hello!
ha|Hei!|Hello!
bm|Hei!|Hello!
sg|Hei!|Hello!
ht|Hyvää päivää!|Good day!
ay|Hei!|Hello!
mi|Hei! = ole terve|Hello! = be healthy
fj|Hei!|Hello!
sm|Hei!|Hello!
to|Hei!|Hello!
mh|Hei!|Hello!
tpi|Hyvää päivää!|Good day!
`;
const means = new Map(MEANS.trim().split('\n').map((line) => { const [code, fi, en] = line.split('|') as [string, string, string]; return [code, { fi, en }] as const; }));

const SHORT: Record<string, string> = { ber: 'ZG', fil: 'TL', tpi: 'TP' };  // ids of two letters, as in the transfer link

export const languages: Language[] = LIST.trim().split('\n').map((line) => {
  const [name, hello, fi, en, near] = line.split('|') as [string, string, string, string, string];
  const code = name.replace('*', '');
  const at = where(code);
  const avoid = near.split(' ').filter(Boolean).flatMap((x) => (/^[A-Z]{2}$/.test(x) ? [x] : where(x)));
  return { id: `L-${SHORT[code] ?? code.toUpperCase()}`, code, hello, say: { fi, en }, means: means.get(code)!, easy: name !== code, countries: at, avoid: new Set([...at, ...avoid]) };
});
const index = new Map(languages.map((l) => [l.id, l]));
export const language = (id: string): Language => index.get(id)!;
export const isLanguage = (id: string) => index.has(id);
