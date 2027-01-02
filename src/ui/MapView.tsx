import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { select } from 'd3-selection';
import { calm } from './motion';
import 'd3-transition';
import { zoom, zoomIdentity, zoomTransform, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { country, GREENLAND } from '../data';
import { place } from '../data/states';
import type { Outcome } from '../engine/round';
import { countryName, t as text } from '../i18n';
import { areaName, areaOf, isArea, partName } from '../i18n/areas';
import { Sign } from './Sign';
import { edges, layout, type Edge, type Layout, type MapId } from './geo';

const RING = 9;            // marker radius on screen, px
const LABEL = 20;          // country name on screen, px
const TOUCH = 24;          // a tap this close to a marker counts, px
/** The strong line around a continent, px, half of it under the countries: thin from afar, where it would cover islands and fjords, and stronger closer up. */
const edgeAt = (zoom: number) => Math.min(2.3, 1.6 + 0.3 * zoom);
/** The borders between countries likewise, px. */
const borderAt = (zoom: number) => Math.min(1.7, 0.6 + 0.2 * zoom);
/** On the map of what is known the lines grow with the map, as on the home page: px on a map a thousand wide, and the most. */
const LANDS = { edge: [3.5, 4.2], border: [0.9, 1.2] } as const;
const SMALL = 13;          // countries smaller than this on screen get a marker, px
const TINY = 6000;  // an outline longer than this is of a large place, easy to hit as it is
const REACH = 20;  // the line around a small place, px
const MAX_ZOOM = 40;
const NEAR = 2.5;  // from here on the map is drawn with all its points, and until half of this on the way back
const BACK_MS = 800;       // gliding back to the whole map
const MOVE_MS = [700, 2000] as const; // to the right answer, by how far it is
const LOOK_MS = 350;       // at a wrong pick before a long way
const WORLD_RING_ZOOM = 3; // on the world map markers would cover everything before this

export type Mark = `was-${Outcome}` | 'ok' | 'bad' | 'reveal' | 'known' | 'learning' | 'unseen' | 'selected';
interface Props {
  map: MapId;
  /** Countries that can be tapped; others are drawn grey. */
  active: Set<string>;
  marks: Record<string, Mark>;
  /** Borders only, without colours or markers for the small ones: the player has to know where countries are. */
  blank?: boolean;
  /** Which colour each of the map's colours is drawn with. */
  colours?: number[] | undefined;
  /** Write the names of these countries on the map (at most two). */
  labels?: string[];
  /** Zoom to this country (when the correct answer is revealed). */
  focus: string | null;
  /** The view returns to the start when this changes. */
  resetKey: number;
  /** Everything under the finger: a small country's marker and the country beneath it. */
  onTap: (ids: string[]) => void;
  /** Draw Greenland in colour like the countries around it. */
  greenland?: boolean;
  /** A tap on a place that is not asked. */
  onAside?: (id: string) => void;
  /** Each country in the colour of its continent, the fuller the better it is known. */
  lands?: boolean;
  /** Show the name of the country under the mouse. Never in a game: it would give the answer. */
  hoverNames?: boolean;
  /** Places that are not countries can be tapped too. */
  areas?: boolean;
  /** Answered already: nothing on the map looks like it could be picked. */
  done?: boolean;
}

const Shapes = memo(function Shapes({ data, around, active, marks, blank, greenland, colours, lands, areas }: { data: Layout; around: Edge[]; active: Set<string>; marks: Record<string, Mark>; blank: boolean; greenland: boolean; colours?: number[] | undefined; lands: boolean; areas: boolean }) {
  const shade = (c: number) => `c${colours?.[c] ?? c}`;
  const cls = (id: string) => (lands && id === GREENLAND.id ? `m-unseen land-${GREENLAND.region}` : marks[id] ? `m-${marks[id]}${lands ? ` land-${country(id).region}` : ''}` : id === GREENLAND.id ? (!greenland ? 'off' : blank ? 'blank' : shade(GREENLAND.color))
    : active.has(id) ? (blank ? 'blank' : shade(place(id).color)) : 'off');
  // What was just answered is drawn once more with a line around it: neighbours drawn later would cover parts of a line of its own
  const now = data.paths.filter((p) => /^(ok|bad|reveal)$/.test(marks[p.id] ?? ''));
  const told = now.length > 2 ? [] : now;  // not when the whole map turns green
  // What is grey comes first and what has been answered last, or the pale line of a neighbour would cover parts of a darker one
  const rank = (id: string) => (marks[id] ? 2 : cls(id) === 'off' ? 0 : 1);
  const inOrder = data.paths.map((p, at) => ({ ...p, at, rank: rank(p.id) })).sort((a, b) => a.rank - b.rank);
  return (
    <>
      {around.map((e) => <g key={e.of} className={`edge${lands ? ` land-${e.of}` : ''}`}>{e.pieces.map((d, i) => <path key={i} d={d} />)}</g>)}
      {/* Small islands are hard to hit: a wide line around them that is not seen, under everything else */}
      {areas && data.paths.filter((p) => isArea(p.id) && p.d.length < TINY).map((p) => <path key={p.id} d={p.d} data-id={p.id} className="reach" />)}
      {inOrder.map((p) => <path key={p.at} d={p.d} data-id={p.id || undefined} className={cls(p.id)} />)}
      {told.map((p) => <path key={p.id} d={p.d} className={`told-edge m-${marks[p.id]}`} />)}
      {[...data.spots.values()].filter((s) => (!blank && active.has(s.id)) || marks[s.id]).map((s) => (
        <circle key={s.id} cx={s.x} cy={s.y} data-spot={s.id} className={`ring ${cls(s.id)}`} />
      ))}
    </>
  );
});

const NO_LABELS: string[] = [];

/** The same view on a map drawn again for another size: nothing moves on screen. */
function sameView(t: ZoomTransform, from: Layout, to: Layout): ZoomTransform {
  // The two layouts differ only by scale and position, so two far-apart places tell the difference
  const xs = [...from.spots.values()].sort((a, b) => a.x - b.x);
  const [a, b] = [xs[0], xs[xs.length - 1]];
  const [a2, b2] = [a && to.spots.get(a.id), b && to.spots.get(b.id)];
  if (!a || !b || !a2 || !b2 || a.x === b.x) return zoomIdentity;
  const s = (b2.x - a2.x) / (b.x - a.x);
  return zoomIdentity.translate(t.x - (t.k / s) * (a2.x - s * a.x), t.y - (t.k / s) * (a2.y - s * a.y)).scale(t.k / s);
}

export function MapView({ map, active, marks, blank = false, colours, greenland = false, labels = NO_LABELS, lands = false, focus, resetKey, onTap, onAside, hoverNames = false, areas = false, done = false }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const g = useRef<SVGGElement>(null);
  const outline = useRef<SVGPathElement>(null);
  const under = useRef<SVGPathElement>(null);
  const halo = useRef<SVGCircleElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const zoomer = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const k = useRef(1);
  const drawn = useRef<{ map: MapId; data: Layout } | null>(null);
  const whole = useRef(true);  // the whole map is in view, or on its way there; false once the player or an answer has zoomed
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [near, setNear] = useState(false);

  useLayoutEffect(() => {
    const el = wrap.current!;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    measure();
    // At once: otherwise the map is seen for a moment in its old size, under what came beside it
    const ro = new ResizeObserver(() => flushSync(measure));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [w, h] = size;
  const data = useMemo(() => (w && h ? layout(map, w, h) : null), [map, w, h]);
  // Only the shapes are drawn again from near: the view and the places stay as they are
  const fine = useMemo(() => (data && near ? { ...data, paths: layout(map, w, h, undefined, true).paths } : data), [data, near, map, w, h]);
  // Only around what can be asked
  const around = useMemo(() => (w && h ? edges(map, w, h, near).filter((e) => e.of === 'us' || [...active].some((id) => country(id).region === e.of)) : []), [map, w, h, near, active]);

  // Lines and markers keep their size on screen while zooming
  const rescale = () => {
    if (!g.current || !data) return;
    const z = k.current;
    const closeness = map === 'world' ? Math.max(1, z / 4) : z;  // countries are about a quarter of their size on the map of a continent
    const grown = ([each, most]: readonly [number, number]) => (lands ? Math.min(most, (each * Math.min(w, 2 * h)) / 1000) : 0);
    g.current.setAttribute('stroke-width', String(Math.max(borderAt(closeness), grown(LANDS.border)) / z));
    const mark = lands ? 2.5 : 1.5;
    outline.current?.setAttribute('stroke-width', String(mark / z));
    under.current?.setAttribute('stroke-width', String((mark + 2.5) / z));
    halo.current?.setAttribute('stroke-width', String(mark / z));
    halo.current?.setAttribute('r', '0');
    g.current.querySelectorAll('.edge').forEach((n) => n.setAttribute('stroke-width', String(Math.max(edgeAt(closeness), grown(LANDS.edge)) / z)));
    g.current.querySelectorAll('.reach').forEach((n) => n.setAttribute('stroke-width', String(REACH / z)));
    g.current.style.setProperty('--told', String(Math.min(3.5, 2 + 0.5 * closeness) / z));
    g.current.querySelectorAll('.name').forEach((n) => {
      n.setAttribute('font-size', String(LABEL / z));
      n.setAttribute('stroke-width', String(5 / z));
    });
    g.current.querySelectorAll<SVGCircleElement>('[data-spot]').forEach((c) => {
      const s = data.spots.get(c.dataset.spot!);
      c.setAttribute('r', s && s.size * z < SMALL && (map !== 'world' || z >= WORLD_RING_ZOOM || marks[s.id] === 'reveal') ? String(RING / z) : '0');
    });
  };

  // Before the new shapes are painted, or they would flash in the old position
  useLayoutEffect(() => {
    if (!data) return;
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .extent([[0, 0], [w, h]])
      .translateExtent([[-w * 0.25, -h * 0.25], [w * 1.25, h * 1.25]])
      .clickDistance(8)
      .on('zoom', (e) => {
        if (e.sourceEvent) whole.current = false;
        g.current?.setAttribute('transform', e.transform.toString());
        showTip(null);  // the country under the mouse may have changed
        if (e.transform.k !== k.current) { k.current = e.transform.k; rescale(); }
      })
      // Not during the gesture, which would jerk
      .on('end', () => setNear((was) => k.current > (was ? NEAR / 2 : NEAR)));
    zoomer.current = z;
    const sel = select(svg.current!);
    // No double-tap zoom: quick taps are answers
    // The space for the map changes when the browser's bars move or the row below grows: the view must not jump then
    const before = drawn.current;
    drawn.current = { map, data };
    const view = before?.map === map ? sameView(zoomTransform(svg.current!), before.data, data) : zoomIdentity;
    if (before?.map !== map) whole.current = true;
    sel.call(z).on('dblclick.zoom', null).call(z.transform, view);
    if (whole.current && view !== zoomIdentity) sel.transition().duration(BACK_MS).call(z.transform, zoomIdentity);
    rescale();
    return () => { sel.interrupt(); sel.on('.zoom', null); };
  }, [data]);

  useLayoutEffect(rescale, [data, around, active, marks, labels]);

  useEffect(() => {
    if (!zoomer.current || !data) return;
    whole.current = true;
    select(svg.current!).transition().duration(BACK_MS).call(zoomer.current.transform, zoomIdentity);
  }, [resetKey]);

  useEffect(() => {
    const s = focus ? data?.spots.get(focus) : undefined;
    if (!s || !zoomer.current) return;
    // Keep the labelled wrong pick in view too, so that the two can be compared
    const otherId = labels.find((id) => id !== focus);
    const other = otherId ? data?.spots.get(otherId) : undefined;
    const boxes = other ? [s.box, other.box] : [s.box];
    const x0 = Math.min(...boxes.map((b) => b[0][0]));
    const y0 = Math.min(...boxes.map((b) => b[0][1]));
    const x1 = Math.max(...boxes.map((b) => b[1][0]));
    const y1 = Math.max(...boxes.map((b) => b[1][1]));
    const span = Math.max(x1 - x0, y1 - y0, 1);
    const scale = Math.min(12, Math.max(1, (Math.min(w, h) * (other ? 0.65 : 0.3)) / span));
    const [cx, cy] = other ? [(x0 + x1) / 2, (y0 + y1) / 2] : [s.x, s.y];
    whole.current = false;
    // Large countries are already in view
    const t = scale < 1.3 ? zoomIdentity : zoomIdentity.translate(w / 2, h / 2).scale(scale).translate(-cx, -cy);
    // A long way takes longer, so that one sees where it goes, and starts with a look at what was picked
    const seen = (v: ZoomTransform): [number, number, number] => [...v.invert([w / 2, h / 2]), Math.max(w, h) / v.k];
    const way = zoomer.current.interpolate()(seen(zoomTransform(svg.current!)), seen(t)) as { duration?: number };
    const ms = calm() ? 0 : Math.min(MOVE_MS[1], Math.max(MOVE_MS[0], (way.duration ?? 0) * 1.2));
    select(svg.current!).transition().delay(ms > 1000 ? LOOK_MS : 0).duration(ms).call(zoomer.current.transform, t);
  }, [focus, labels, data]);

  /** Active countries at a screen point, the most likely one first. */
  const hit = (e: MouseEvent<SVGSVGElement>): string[] => {
    const m = g.current?.getScreenCTM();
    if (!data || !m) return [];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const id = (e.target as Element).getAttribute('data-id');
    const under = id && (active.has(id) || (areas && isArea(id))) ? id : null;
    let near: string | null = null;
    let best = TOUCH / k.current;
    for (const s of data.spots.values()) {
      if (!active.has(s.id) || s.size * k.current >= SMALL) continue;
      const dist = Math.hypot(s.x - p.x, s.y - p.y);
      if (dist < best) { best = dist; near = s.id; }
    }
    // Inside the marker itself the small country wins, around it, and while markers are not shown, the one beneath
    const markers = map !== 'world' || k.current >= WORLD_RING_ZOOM;
    const order = markers && best <= RING / k.current ? [near, under] : [under, near];
    return [...new Set(order.filter((x) => x !== null))];
  };

  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const ids = hit(e);
    if (ids.length) onTap(ids);
    else onAside?.((e.target as Element).getAttribute('data-id') ?? '');
  };

  // Drawn on top of the map so that neighbours do not cover the outline.
  // Set directly on the elements: re-rendering 200+ shapes on every move would be slow.
  const highlight = (id: string | null) => {
    const s = id ? data?.spots.get(id) : undefined;
    const ring = s && s.size * k.current < SMALL;
    const d = (id && !ring && fine?.paths.find((p) => p.id === id)?.d) || '';
    outline.current?.setAttribute('d', d);
    under.current?.setAttribute('d', d);
    const c = halo.current;
    if (!c) return;
    c.setAttribute('r', ring ? String((RING + 2) / k.current) : '0');
    if (s) { c.setAttribute('cx', String(s.x)); c.setAttribute('cy', String(s.y)); }
  };
  /** Above the mouse, or below it at the top edge, and never over the side edges. */
  const showTip = (id: string | null, e?: PointerEvent) => {
    const el = tip.current;
    if (!el) return;
    el.hidden = !id || !e;
    if (!id || !e) return;
    const at = g.current?.getScreenCTM();
    const p = at && new DOMPoint(e.clientX, e.clientY).matrixTransform(at.inverse());
    const where = p && data?.placeAt(p.x, p.y);
    const part = where && partName(id, where);
    el.textContent = isArea(id) ? `${areaName(id)} (${areaOf(id)})` : part ? `${part} (${countryName(id)})` : countryName(id);
    const box = wrap.current!.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    const left = Math.max(6, Math.min(x - el.offsetWidth / 2, box.width - el.offsetWidth - 6));
    const above = y - el.offsetHeight - 14;
    el.style.transform = `translate(${Math.round(left)}px, ${Math.round(above < 4 ? y + 24 : above)}px)`;
  };
  const hover = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch' || blank || done) return;
    const id = e.buttons ? null : hit(e)[0] ?? null;
    highlight(id);
    showTip(id, e);
  };
  // The hovered country may no longer be tappable, or its shape may have changed
  useEffect(() => { highlight(null); showTip(null); }, [data, active, done]);

  const step = (f: number) => {
    whole.current = false;
    if (zoomer.current) select(svg.current!).transition().duration(250).call(zoomer.current.scaleBy, f);
  };

  const spots = labels.flatMap((id) => data?.spots.get(id) ?? []);
  const top = Math.min(...spots.map((p) => p.y));
  // Near the edges a name grows inwards so that it is not cut off
  const anchor = (x: number) => (x < 90 ? 'start' : x > w - 90 ? 'end' : 'middle');

  return (
    <div className="map" ref={wrap}>
      <svg ref={svg} width={w} height={h} onClick={tap} onPointerMove={hover} onPointerLeave={() => { highlight(null); showTip(null); }} role="img" aria-label={text.map}>
        <g ref={g}>
          {fine && <Shapes data={fine} around={around} active={active} marks={marks} blank={blank} greenland={greenland} colours={colours} lands={lands} areas={areas} />}
          {lands && <path ref={under} className="hover under" />}
          <path ref={outline} className="hover" />
          <circle ref={halo} className="hover" />
          {spots.map((p) => (
            // The upper name goes above its country and the lower one below, so neighbours' names do not collide
            <text key={p.id} className={`name ${marks[p.id] === 'bad' ? 'is-bad' : ''}`} x={p.x} y={p.y} dy={p.y === top ? '-0.7em' : '1.5em'} textAnchor={anchor(p.x)}>{marks[p.id] === 'bad' ? '✕ ' : marks[p.id] ? '✓ ' : ''}{countryName(p.id)}</text>
          ))}
        </g>
      </svg>
      {hoverNames && <div className="tip" ref={tip} aria-hidden="true" hidden />}
      <div className="zoom">
        <button onClick={() => step(2)} aria-label={text.zoomIn}><Sign of="plus" /></button>
        <button onClick={() => step(0.5)} aria-label={text.zoomOut}><Sign of="minus" /></button>
      </div>
    </div>
  );
}
