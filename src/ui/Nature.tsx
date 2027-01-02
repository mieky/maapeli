import { useMemo } from 'react';
import { naturalThing } from '../data/nature';
import { t } from '../i18n';
import { NATURE_H, NATURE_W, natureMap } from './geo';

export const natureName = (id: string) => naturalThing(id)!.name[t.lang];

/** Where it is, without a name: the question. */
export function NatureMap({ id, small = false }: { id: string; /** As a picture beside its name. */ small?: boolean }) {
  const { kind, under } = naturalThing(id)!;
  const { lands, it, at, ring } = useMemo(() => natureMap(id), [id]);
  return (
    <svg className={`around nature-map is-${kind}${small ? ' small' : ''}`} viewBox={`0 0 ${NATURE_W} ${NATURE_H}`} role="img" aria-label={t.map} preserveAspectRatio="xMidYMid slice">
      {under && <path className="it" d={it} />}
      <path className="lands" d={lands} />
      {it && !under && <path className="it" d={it} />}
      {ring && <circle className="around-it" cx={at[0]} cy={at[1]} r={small ? 48 : 20} />}
      {kind === 'peak' && <path className="it" d={small ? 'M0-44 46 34H-46Z' : 'M0-12 12 9H-12Z'} transform={`translate(${at[0]} ${at[1]})`} />}
    </svg>
  );
}

/** What it is called and one fact, shown after an answer. */
export function NatureCard({ id }: { id: string }) {
  return (
    <div className="card place spoken">
      <NatureMap id={id} />
      <div><strong>{natureName(id)}</strong><span>{naturalThing(id)!.fact[t.lang]}</span></div>
    </div>
  );
}
