import { useMemo } from 'react';
import { areaOf } from '../data/sizes';
import { countryName, t } from '../i18n';
import { magnified, silhouette, SHAPE_H, SHAPE_W } from './geo';

/**
 * Countries to compare. They are drawn equally large until the answer is known, so that the picture does not
 * give it away, and then take their true sizes next to each other.
 */
export function Sizes({ options, done, cls, disabled, onPick }: { options: string[]; done: boolean; cls: (id: string) => string; disabled: (id: string) => boolean; onPick: (id: string) => void }) {
  const least = useMemo(() => Math.min(...options.map(magnified)), [options]);
  return (
    <div className={`choices sizes of-${options.length}`}>
      {options.map((id) => (
        <button key={id} className={cls(id)} disabled={disabled(id)} onClick={() => onPick(id)}>
          <svg viewBox={`0 0 ${SHAPE_W} ${SHAPE_H}`} aria-hidden="true"><path d={silhouette(id)} style={{ transform: `scale(${done ? least / magnified(id) : 1})` }} /></svg>
          <span><strong>{countryName(id)}</strong><small aria-hidden={!done}>{done ? t.area(areaOf(id)) : '\u00a0'}</small></span>
        </button>
      ))}
    </div>
  );
}
