import { useMemo } from 'react';
import { naturalThing } from '../data/nature';
import { t } from '../i18n';
import { NATURE_H, NATURE_W, natureMap } from './geo';

export const natureName = (id: string) => naturalThing(id)!.name[t.lang];

/** Where it is, without a name: the question. */
export function NatureMap({ id }: { id: string }) {
  const { kind, under } = naturalThing(id)!;
  const { lands, it, at } = useMemo(() => natureMap(id), [id]);
  return (
    <svg className={`around nature-map is-${kind}`} viewBox={`0 0 ${NATURE_W} ${NATURE_H}`} role="img" aria-label={t.map}>
      {under && <path className="it" d={it} />}
      <path className="lands" d={lands} />
      {it && !under && <path className="it" d={it} />}
      {kind === 'peak' && <path className="it" d="M0-17 17 13H-17Z" transform={`translate(${at[0]} ${at[1]})`} />}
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
