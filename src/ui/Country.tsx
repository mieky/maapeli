import { neighboursOf } from '../data/borders';
import { moreOf, triviaOf } from '../i18n/facts';
import { useMemo, useState, type CSSProperties } from 'react';
import { country } from '../data';
import ratios from '../data/flags.json';
import { landmark } from '../data/landmarks';
import { capitalName, countryName, landmarkFact, landmarkName, t } from '../i18n';
import { layout, project, SHAPE_H, SHAPE_W, silhouette } from './geo';

export const flagUrl = (id: string) => `${import.meta.env.BASE_URL}flags/${id.toLowerCase()}.svg`;
/** alt must not give the answer away, so it is generic unless a name is passed. */
export function Flag({ id, alt = t.flag }: { id: string; alt?: string }) {
  // Each flag has its own proportions, fitted in a box that is the same for all, so that nothing moves between questions
  const ratio = (ratios as Record<string, number>)[id]!;
  return (
    <span className={`flag${ratio < 1 ? ' pennant' : ''}`} style={{ '--ratio': ratio } as CSSProperties}>
      <i><img src={flagUrl(id)} alt={alt} draggable={false} /></i>
    </span>
  );
}

const W = 180;
const H = 135;

const hasRoom = () => matchMedia('(min-width: 700px) and (min-height: 600px)').matches;

/** Where the country is: the whole continent in a small picture, or where there is room a closer look at that side of it. */
function Locator({ id, point }: { id: string; point?: [number, number] }) {
  const { paths, spots } = useMemo(() => layout(country(id).region, W, H, 4), [id]);
  const s = spots.get(id);
  const dot = point && project(country(id).region, W, H, 4, point);
  const [near] = useState(hasRoom);
  const [[x0, y0], [x1, y1]] = s?.box ?? [[0, 0], [W, H]];
  const side = near ? Math.min(H, Math.max(H * 0.6, (x1 - x0) * 1.3, (y1 - y0) * 1.5)) : H;
  const within = (mid: number, most: number) => Math.max(0, Math.min(most - side, mid - side / 2));
  const box = near ? `${within((x0 + x1) / 2, W)} ${within((y0 + y1) / 2, H)} ${side} ${side}` : `0 0 ${W} ${H}`;
  const k = side / H;
  return (
    <svg className="locator" viewBox={box} aria-hidden="true">
      {paths.map((p, i) => <path key={i} d={p.d} className={p.id === id ? 'here' : undefined} />)}
      {dot && <circle className="dot" cx={dot[0]} cy={dot[1]} r={5 * k} />}
      {!dot && s && s.size < 9 * k && <circle cx={s.x} cy={s.y} r={7 * k} />}
    </svg>
  );
}

/** Everything about a country at a glance, shown after an answer. */
export function CountryCard({ id }: { id: string }) {
  const capital = capitalName(id);
  return (
    <div className="card">
      <Flag id={id} alt="" />
      <div>
        <strong>{countryName(id)}</strong>
        {capital && <span>{t.capital}: {capital}</span>}
      </div>
      <Locator id={id} />
    </div>
  );
}

export function Photo({ id, alt = t.landmark }: { id: string; alt?: string }) {
  return <img className="photo" src={`${import.meta.env.BASE_URL}landmarks/${id}.webp`} alt={alt} draggable={false} />;
}

/** The place, its country and one fact, shown after an answer. */
export function LandmarkCard({ id }: { id: string }) {
  const l = landmark(id);
  return (
    <div className="card place">
      <Photo id={id} alt="" />
      <div>
        <strong>{landmarkName(id)}</strong>
        <span className="where-is"><Flag id={l.country} alt="" />{countryName(l.country)}</span>
        <span>{landmarkFact(id)}</span>
      </div>
      <Locator id={l.country} point={l.point} />
    </div>
  );
}

/** The claim and the country it was about, shown after an answer. */
export function ClaimCard({ id, claim }: { id: string; claim: string }) {
  return (
    <div className="card place told">
      <Flag id={id} alt="" />
      <div>
        <strong>{countryName(id)}</strong>
        <span className={moreOf(claim) && 'more'}>{moreOf(claim) || triviaOf(claim)}</span>
      </div>
      <Locator id={id} />
    </div>
  );
}

const AROUND = 400;
/** The country and what is around it, without names. The neighbours are told apart once they have been asked about. */
export function Around({ id, neighbours = [] }: { id: string; neighbours?: string[] }) {
  const { paths, spots } = useMemo(() => layout(id === 'RU' ? 'asia' : country(id).region, AROUND, AROUND, 10), [id]);  // most of Russia is in Asia
  const s = spots.get(id)!;
  const [[x0, y0], [x1, y1]] = s.box;
  // Room on every side for the neighbours; a tiny country does not fill the picture
  const own = Math.max(x1 - x0, (y1 - y0) * 4 / 3);
  const w = Math.max(46, own * 1.25, Math.min(own * 2, AROUND * 0.7));
  const h = w * 3 / 4;
  return (
    <svg className="around" viewBox={`${(x0 + x1 - w) / 2} ${(y0 + y1 - h) / 2} ${w} ${h}`} role="img" aria-label={t.map}>
      {paths.map((p, i) => <path key={i} d={p.d} className={p.id === id ? 'here' : neighbours.includes(p.id) ? 'near' : undefined} />)}
      {s.size < w / 25 && <circle cx={s.x} cy={s.y} r={w / 28} />}
    </svg>
  );
}

/** All the neighbours, on the map and by name, shown after an answer. */
export function NeighbourCard({ id }: { id: string }) {
  const ids = neighboursOf(id);
  return (
    <div className="card place doors">
      <Around id={id} neighbours={ids} />
      <div>
        <strong>{countryName(id)}</strong>
        <span>{t.neighbourList(ids.map(countryName).sort((a, b) => a.localeCompare(b)))}</span>
      </div>
    </div>
  );
}

/** Nothing but the outline: the question. */
export const Silhouette = ({ id }: { id: string }) => (
  <svg className="silhouette" viewBox={`0 0 ${SHAPE_W} ${SHAPE_H}`} role="img" aria-label={t.shape}><path d={silhouette(id)} /></svg>
);

/** The same outline in its place on the map, shown after an answer. */
export function ShapeCard({ id }: { id: string }) {
  return (
    <div className="card place doors">
      <Around id={id} />
      <div>
        <strong>{countryName(id)}</strong>
        <span>{t.regions[country(id).region]}</span>
        <Flag id={id} />
      </div>
    </div>
  );
}
