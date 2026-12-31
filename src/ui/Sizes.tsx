import { useMemo, useState } from 'react';
import { areaOf, measure } from '../data/sizes';
import { inOrder, type Round } from '../engine/round';
import { countryName, t } from '../i18n';
import { Flag } from './Country';
import { magnified, silhouette, SHAPE_H, SHAPE_W } from './geo';

/**
 * Countries to compare. They are drawn equally large until the answer is known, so that the picture does not
 * give it away, and then take their true sizes next to each other. The number of people is told with flags,
 * as the shape would only lead to think of the area.
 */
export function Sizes({ round: r, done, cls, disabled, onPick }: { round: Round; done: boolean; cls: (id: string) => string; disabled: (id: string) => boolean; onPick: (id: string) => void }) {
  const { options } = r;
  const by = r.by ?? 'area';
  const [row, setRow] = useState<string[]>([]);  // tapped so far, when all are put in order
  const right = useMemo(() => inOrder(r), [r]);
  const least = useMemo(() => Math.min(...options.map(magnified)), [options]);
  const most = Math.max(...options.map(measure(by)));
  const scale = (id: string) => (!done ? 1 : by === 'area' ? least / magnified(id) : Math.sqrt(measure(by)(id) / most));
  const tap = (id: string) => {
    if (!r.order) { onPick(id); return; }
    // A second tap takes it back, and those after it
    const now = row.includes(id) ? row.slice(0, row.indexOf(id)) : [...row, id];
    setRow(now);
    if (now.length === options.length) onPick(now.join(' '));
  };
  const look = (id: string) => (!r.order ? cls(id) : !done ? (row.includes(id) ? 'placed' : '') : row.indexOf(id) === right.indexOf(id) ? 'right' : 'wrong');
  const place = (id: string) => (done ? right : row).indexOf(id) + 1;
  return (
    <div className={`choices sizes of-${options.length}${r.order ? ' in-order' : ''}`}>
      {options.map((id) => (
        <button key={id} className={look(id)} disabled={disabled(id)} aria-pressed={r.order ? row.includes(id) : undefined} onClick={() => tap(id)}>
          {by === 'area'
            ? <svg viewBox={`0 0 ${SHAPE_W} ${SHAPE_H}`} aria-hidden="true"><path d={silhouette(id)} style={{ transform: `scale(${scale(id)})` }} /></svg>
            : <span className="folk" style={{ transform: `scale(${scale(id)})` }}><Flag id={id} alt="" /></span>}
          <span><strong>{countryName(id)}</strong><small aria-hidden={!done}>{done ? (by === 'area' ? t.area(areaOf(id)) : t.peopleShort(measure(by)(id))) : '\u00a0'}</small></span>
          {r.order && <b className="place-no">{place(id) || ''}</b>}
        </button>
      ))}
    </div>
  );
}
