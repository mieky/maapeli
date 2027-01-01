import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { areaOf, measure } from '../data/sizes';
import { inOrder, type Round } from '../engine/round';
import { countryName, t } from '../i18n';
import { Flag } from './Country';
import { magnified, silhouette, SHAPE_H, SHAPE_W } from './geo';

/** A finger moving less than this is tapping. */
const DRAG_FROM = 7;

/**
 * Countries to compare. They are drawn equally large until the answer is known, so that the picture does not
 * give it away, and then take their true sizes next to each other. The number of people is told with flags,
 * as the shape would only lead to think of the area.
 */
export function Sizes({ round: r, done, cls, disabled, onPick, onArranged }: { round: Round; /** Put in order by dragging: still to be confirmed, unlike by tapping, which ends with the last one. */ onArranged: (ids: string[]) => void; done: boolean; cls: (id: string) => string; disabled: (id: string) => boolean; onPick: (id: string) => void }) {
  // Where the cards are. They move when dragged; a tap only numbers them
  const [options, setOptions] = useState(r.options);
  const [arranged, setArranged] = useState(false);
  const by = r.by ?? 'area';
  const [row, setRow] = useState<string[]>([]);  // tapped so far, when all are put in order
  const right = useMemo(() => inOrder(r), [r]);
  const least = useMemo(() => Math.min(...options.map(magnified)), [options]);
  const most = Math.max(...options.map(measure(by)));
  const scale = (id: string) => (!done ? 1 : by === 'area' ? least / magnified(id) : Math.sqrt(measure(by)(id) / most));
  const box = useRef<HTMLDivElement>(null);
  const grip = useRef<{ id: string; pointer: number; x: number; y: number; slots: DOMRect[] } | null>(null);
  const moved = useRef(false);  // the click that ends a drag is no tap
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; to: number } | null>(null);
  const grab = (id: string) => (e: PointerEvent<HTMLButtonElement>) => {
    moved.current = false;
    if (!r.order || done || !e.isPrimary || e.button !== 0) return;
    grip.current = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, slots: [...box.current!.children].map((x) => x.getBoundingClientRect()) };
  };
  const pull = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g || e.pointerId !== g.pointer) return;
    const [dx, dy] = [e.clientX - g.x, e.clientY - g.y];
    if (!moved.current && Math.hypot(dx, dy) < DRAG_FROM) return;
    if (!moved.current) { moved.current = true; e.currentTarget.setPointerCapture(e.pointerId); setRow([]); }
    const own = g.slots[options.indexOf(g.id)]!;
    const far = (s: DOMRect) => Math.hypot(s.left - own.left - dx, s.top - own.top - dy);
    const to = g.slots.reduce((best, s, i) => (far(s) < far(g.slots[best]!) ? i : best), 0);
    setDrag({ id: g.id, dx, dy, to });
  };
  const moveTo = (id: string, to: number) => { const rest = options.filter((x) => x !== id); return [...rest.slice(0, to), id, ...rest.slice(to)]; };
  const drop = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    grip.current = null;
    if (!g || !drag) return;
    setDrag(null);
    if (e.type === 'pointercancel') return;
    const now = moveTo(drag.id, drag.to);
    const [from, to] = [g.slots[options.indexOf(drag.id)]!, g.slots[drag.to]!];
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      e.currentTarget.animate([{ transform: `translate(${from.left + drag.dx - to.left}px, ${from.top + drag.dy - to.top}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
    }
    setOptions(now);
    setArranged(true);
    onArranged(now);
  };
  /** The others make room while one is being dragged. */
  const shift = (id: string) => {
    if (!drag || !grip.current) return undefined;
    if (id === drag.id) return { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.03)` };
    const { slots } = grip.current;
    const [from, to] = [slots[options.indexOf(id)]!, slots[moveTo(drag.id, drag.to).indexOf(id)]!];
    return { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)` };
  };
  const tap = (id: string) => {
    if (moved.current) { moved.current = false; return; }
    if (!r.order) { onPick(id); return; }
    if (arranged) return;
    // A second tap takes it back, and those after it
    const now = row.includes(id) ? row.slice(0, row.indexOf(id)) : [...row, id];
    setRow(now);
    if (now.length === options.length) onPick(now.join(' '));
  };
  const chosen = arranged ? options : row;
  // While dragging, the numbers tell the places the cards would get
  const shown = done ? right : drag ? moveTo(drag.id, drag.to) : chosen;
  const look = (id: string) => (!r.order ? cls(id) : !done ? `${shown.includes(id) ? 'placed' : ''}${drag?.id === id ? ' held' : ''}` : chosen.indexOf(id) === right.indexOf(id) ? 'right' : 'wrong');
  const place = (id: string) => shown.indexOf(id) + 1;
  return (
    <div className={`choices sizes of-${options.length}${r.order ? ' in-order' : ''}${drag ? ' dragging' : ''}`} ref={box}>
      {options.map((id) => (
        <button key={id} className={look(id)} disabled={disabled(id)} aria-pressed={r.order ? row.includes(id) : undefined} style={shift(id)}
          onPointerDown={grab(id)} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} onClick={() => tap(id)}>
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
