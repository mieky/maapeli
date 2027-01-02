import { useMemo } from 'react';
import { country } from '../data';
import { language } from '../data/hello';
import { countryName, t } from '../i18n';
import { languageName } from '../i18n/facts';
import { layout } from './geo';

/** The language on the easy level, unless its name gives the country away (Greek, Greece): then the continent. */
export function helloHint(id: string, at: string): string {
  const name = languageName(language(id).code);
  return name.slice(0, 2).toLowerCase() === countryName(at).slice(0, 2).toLowerCase() ? t.regions[country(at).region] : name;
}

/** Someone says hello: the question. */
export function Bubble({ id, say }: { id: string; say: boolean }) {
  const l = language(id);
  return (
    <div className="bubble">
      <p lang={l.code} dir="auto" className={l.hello.length > 11 ? 'long' : undefined}>{l.hello}</p>
      {say && <small>{t.saidAs(l.say[t.lang])}</small>}
    </div>
  );
}

const W = 400;
/** The part of the map with all these countries and some room around them, from 4:3 to twice as wide as high. */
function frame(boxes: [[number, number], [number, number]][], H: number, world: boolean) {
  const x0 = Math.min(...boxes.map((b) => b[0][0])), x1 = Math.max(...boxes.map((b) => b[1][0]));
  const y0 = Math.min(...boxes.map((b) => b[0][1])), y1 = Math.max(...boxes.map((b) => b[1][1]));
  const w = Math.min(Math.max((x1 - x0) * 1.3, (y1 - y0) * 1.7, 110), W);
  const h = Math.min(Math.max(w / 2, Math.min((y1 - y0) * 1.3, w * 0.75), w === W ? 0 : w * 0.7), H);
  // A continent goes on past its edges, the world does not
  const within = (mid: number, size: number, all: number) => !world ? mid - size / 2 : Math.max(0, Math.min(mid - size / 2, all - size));
  return { x: within((x0 + x1) / 2, w, W), y: within((y0 + y1) / 2, h, H), w, h };
}

/** The language and everywhere it is official, shown after an answer. */
export function HelloCard({ id, at }: { id: string; at: string }) {
  const l = language(id);
  const region = country(at).region;
  const map = l.countries.every((c) => country(c).region === region) && at !== 'RU' ? region : 'world';
  const H = map === 'world' ? 210 : 300;
  const { paths, spots } = useMemo(() => layout(map, W, H, 4), [map, H]);
  const places = l.countries.map((c) => spots.get(c)!);
  const { x, y, w, h } = frame(places.map((s) => s.box), H, map === 'world');
  const few = places.length <= 6;  // with many, rings around all the small ones would cover the map
  const others = l.countries.filter((c) => c !== at).sort((a, b) => Number(country(b).easy) - Number(country(a).easy));
  const shown = others.slice(0, others.length === 3 ? 3 : 2);
  return (
    <div className="card place spoken">
      <svg className="around" viewBox={`${x} ${y} ${w} ${h}`} style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label={t.map}>
        {paths.map((p, i) => <path key={i} d={p.d} className={p.id === at ? 'here' : l.countries.includes(p.id) ? 'near' : undefined} />)}
        {places.map((s) => s.size < w / (few ? 22 : 70) && <circle key={s.id} cx={s.x} cy={s.y} r={w / (few ? 26 : 60)} />)}
      </svg>
      <div>
        <strong>{languageName(l.code)}</strong>
        <span><b lang={l.code} dir="auto">{l.hello}</b> {t.saidAs(l.say[t.lang])}</span>
        {l.means[t.lang] && <span>{t.inYourWords(...(l.means[t.lang].split(' = ') as [string, string?]))}</span>}
        <span>{t.officialIn([at, ...shown].map(countryName), others.length - shown.length)}</span>
      </div>
    </div>
  );
}
