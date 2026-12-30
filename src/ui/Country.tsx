import { useMemo } from 'react';
import { country } from '../data';
import { capitalName, countryName, t } from '../i18n';
import { layout } from './geo';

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

function Locator({ id }: { id: string }) {
  const { paths, spots } = useMemo(() => layout(country(id).region, W, H, 4), [id]);
  const s = spots.get(id);
  return (
    <svg className="locator" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {paths.map((p, i) => <path key={i} d={p.d} className={p.id === id ? 'here' : undefined} />)}
      {s && s.size < 9 && <circle cx={s.x} cy={s.y} r="7" />}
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
