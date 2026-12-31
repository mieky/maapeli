import { triviaOf } from '../i18n/facts';
import { useMemo } from 'react';
import { country } from '../data';
import { landmark } from '../data/landmarks';
import { capitalName, countryName, landmarkFact, landmarkName, t } from '../i18n';
import { layout, project } from './geo';

/** alt must not give the answer away, so it is generic unless a name is passed. */
export function Flag({ id, alt = t.flag }: { id: string; alt?: string }) {
  // The wrapper keeps its size while the picture loads
  return (
    <span className="flag">
      <img src={`${import.meta.env.BASE_URL}flags/${id.toLowerCase()}.svg`} alt={alt} draggable={false} />
    </span>
  );
}

const W = 180;
const H = 135;

function Locator({ id, point }: { id: string; point?: [number, number] }) {
  const { paths, spots } = useMemo(() => layout(country(id).region, W, H, 4), [id]);
  const s = spots.get(id);
  const dot = point && project(country(id).region, W, H, 4, point);
  return (
    <svg className="locator" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {paths.map((p, i) => <path key={i} d={p.d} className={p.id === id ? 'here' : undefined} />)}
      {dot && <circle className="dot" cx={dot[0]} cy={dot[1]} r="5" />}
      {!dot && s && s.size < 9 && <circle cx={s.x} cy={s.y} r="7" />}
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
export function ClaimCard({ id }: { id: string }) {
  return (
    <div className="card place told">
      <Flag id={id} alt="" />
      <div>
        <strong>{countryName(id)}</strong>
        <span>{triviaOf(id)}</span>
      </div>
      <Locator id={id} />
    </div>
  );
}
