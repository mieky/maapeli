// Map projections and shapes. The same data can later be drawn on a globe (geoOrthographic).
import { geoCentroid, geoContains, geoDistance, geoAlbersUsa, geoAzimuthalEqualArea, geoNaturalEarth1, geoPath, geoArea, type GeoProjection } from 'd3-geo';
import { feature, merge } from 'topojson-client';
import type { Topology, GeometryCollection, MultiPolygon, Polygon as TopoPolygon } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry, MultiPoint, Polygon } from 'geojson';
import us from '../data/us.json';
import world from '../data/world.json';
import { isInset, place, states } from '../data/states';
import type { Where } from '../data/islands';
import { naturalThing } from '../data/nature';
import { countries, GREENLAND, regions, type RegionId } from '../data';

export type MapId = RegionId | 'world' | 'us';

const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
export const shapes: { id: string; geo: Feature<Geometry> }[] =
  feature(topo, topo.objects.countries).features.map((f) => ({ id: String(f.id ?? ''), geo: f }));
const usTopo = us as unknown as Topology<{ states: GeometryCollection }>;
const usShapes = feature(usTopo, usTopo.objects.states) as FeatureCollection<Geometry>;
const stateOf = new Map(usShapes.features.filter((f) => f.id).map((f) => [String(f.id), f]));
export const shapeOf = new Map(shapes.filter((s) => s.id).map((s) => [s.id, s.geo]));

/** Largest single polygon: overseas parts must not affect a country's size on the map. */
function mainPart(geo: Feature<Geometry>): Polygon | null {
  const g = geo.geometry;
  if (g.type === 'Polygon') return g;
  if (g.type !== 'MultiPolygon') return null;
  let best: Polygon | null = null;
  let bestArea = -1;
  for (const coordinates of g.coordinates) {
    const p: Polygon = { type: 'Polygon', coordinates };
    const a = geoArea(p);
    if (a > bestArea) { bestArea = a; best = p; }
  }
  return best;
}
const mainParts = new Map(countries.map((c) => {
  const s = shapeOf.get(c.id);
  return [c.id, s ? mainPart(s) : null] as const;
}));

/** Drawn in this space. */
export const SHAPE_W = 240, SHAPE_H = 180;
const silhouettes = new Map<string, string>();
const scales = new Map<string, number>();
/** The outline alone, as it is on a globe seen from above. Overseas parts are left out, the islands of an island country are not. */
export function silhouette(id: string): string {
  const ready = silhouettes.get(id);
  if (ready !== undefined) return ready;
  const geo = shapeOf.get(id)!.geometry;
  const main = mainParts.get(id)!;
  const parts = geo.type === 'MultiPolygon' ? geo.coordinates.map((coordinates): Polygon => ({ type: 'Polygon', coordinates })) : [main];
  const mid = geoCentroid(main);
  const reach = Math.max(...main.coordinates[0]!.map((p) => geoDistance(mid, p as [number, number])));
  const scattered = geoArea(main) < 0.7 * geoArea(geo);
  const near = parts.filter((p) => geoDistance(mid, geoCentroid(p)) < (scattered ? 0.55 : reach * 1.3));
  const of = (ps: Polygon[]): Geometry => ({ type: 'MultiPolygon', coordinates: ps.map((p) => p.coordinates) });
  // Specks far from the rest would only make everything smaller: the picture is fitted to the larger parts
  const large = of(near.filter((p) => geoArea(p) > geoArea(main) * 0.02));
  const [x, y] = geoCentroid(large);
  const projection = geoAzimuthalEqualArea().rotate([-x, -y]).fitExtent([[8, 8], [SHAPE_W - 8, SHAPE_H - 8]], large);
  scales.set(id, projection.scale());
  const path = geoPath(projection).digits(1);
  const [[x0, y0], [x1, y1]] = path.bounds(large);
  const d = path(of(near.filter((p) => { const [px, py] = path.centroid(p); return px >= x0 && px <= x1 && py >= y0 && py <= y1; }))) ?? '';
  silhouettes.set(id, d);
  return d;
}
/** How large the outline is drawn compared to the earth: divide by this to compare countries. */
export function magnified(id: string): number { silhouette(id); return scales.get(id)!; }

/** The part of the world around a river, a lake or a mountain, with the borders of countries. */
export const NATURE_W = 400, NATURE_H = 300;
/** A small one is shown from far enough for what is around it to tell where it is, km. */
const WIDE = 4000;
const EARTH = 6371;
/** An island or an area cut out of the map of countries. */
function partOf(where: Where[]): Geometry {
  const coordinates = where.flatMap(([of, a, b, c, d]) => {
    const g = shapeOf.get(of)!.geometry;
    const all = g.type === 'MultiPolygon' ? g.coordinates : [(g as Polygon).coordinates];
    return a === undefined || b === undefined ? all : all.filter((p) => {
      const piece: Polygon = { type: 'Polygon', coordinates: p };
      if (c === undefined || d === undefined) return geoContains(piece, [a, b]);
      const [x, y] = geoCentroid(piece);
      return x > a && x < c && y > b && y < d;
    });
  });
  return { type: 'MultiPolygon', coordinates };
}
/** Smaller than this on the map it gets a ring around it. */
const HARD_TO_SEE = 26;
export function natureMap(id: string): { lands: string; it: string; at: [number, number]; ring: boolean } {
  const { point, lines, kind, where, wide = WIDE } = naturalThing(id)!;
  const closest = (NATURE_W * EARTH) / wide;
  const shape: Geometry = where ? partOf(where) : kind === 'river' ? { type: 'MultiLineString', coordinates: lines } : { type: 'MultiPolygon', coordinates: lines.map((l) => [l]) };
  const projection = geoAzimuthalEqualArea().rotate([-point[0], -point[1]]).clipAngle(90).clipExtent([[-5, -5], [NATURE_W + 5, NATURE_H + 5]]);
  if (lines.length > 0 || where) projection.fitExtent([[70, 50], [NATURE_W - 70, NATURE_H - 50]], shape);
  if ((lines.length === 0 && !where) || projection.scale() > closest) projection.scale(closest).translate([NATURE_W / 2, NATURE_H / 2]);
  const path = geoPath(projection).digits(1);
  const [[x0, y0], [x1, y1]] = where ? path.bounds(shape) : [[0, 0], [0, 0]];
  return { lands: shapes.map((s) => path(s.geo) ?? '').join(''), it: lines.length > 0 || where ? path(shape) ?? '' : '', at: where ? path.centroid(shape) : projection(point)!, ring: !!where && Math.max(x1 - x0, y1 - y0) < HARD_TO_SEE };
}

/** A US state alone; null for anything else. */
export function stateOutline(id: string): { d: string; box: string } | null {
  const geo = stateOf.get(id);
  if (!geo) return null;
  const main = mainPart(geo)!;
  const [x, y] = geoCentroid(main);
  const path = geoPath(geoAzimuthalEqualArea().rotate([-x, -y]).fitExtent([[4, 4], [96, 76]], geoArea(main) < 0.7 * geoArea(geo) ? geo : main)).digits(1);  // Hawaii is all of its islands
  return { d: path(geo) ?? '', box: '0 0 100 80' };
}

export type Direction = 'north' | 'south' | 'east' | 'west';
export interface Clue { direction: Direction | null; size: 'bigger' | 'smaller' | null }

const areaOf = (id: string) => { const s = shapeOf.get(id) ?? stateOf.get(id); return s ? geoArea(s) : 0; };

/** Where the right country is compared to the wrong pick, and whether it is clearly bigger or smaller. */
export function clue(picked: string, target: string): Clue {
  const [x0, y0] = place(picked).point;
  const [x1, y1] = place(target).point;
  const north = y1 - y0;
  const wrapped = ((x1 - x0 + 540) % 360) - 180;  // the short way across the date line
  const east = wrapped * Math.cos(((y0 + y1) / 2) * Math.PI / 180);
  const direction = isInset(picked) || isInset(target) ? null : Math.abs(north) > Math.abs(east) ? (north > 0 ? 'north' : 'south') : east > 0 ? 'east' : 'west';
  const a = areaOf(picked);
  const b = areaOf(target);
  return { direction, size: b > a * 1.5 ? 'bigger' : a > b * 1.5 ? 'smaller' : null };
}

// Centre of the projection and the points that must fit on screen
const views: Record<Exclude<MapId, 'us'>, { rotate: [number, number]; points: [number, number][] }> = {
  europe: { rotate: [-14, -52], points: [[-24, 65], [-10, 36], [15, 34.5], [34, 34.5], [45, 47], [28, 71.5], [47, 60]] },
  asia: { rotate: [-88, -28], points: [[27, 38], [43, 12], [95, -9], [140, -10], [146, 44], [65, 55], [120, 54]] },
  africa: { rotate: [-17, -2], points: [[-25, 16], [10, 37.5], [58, -20], [20, -35], [51, 12]] },
  'north-america': { rotate: [94, -40], points: [[-165, 62], [-53, 47], [-81, 7], [-59.5, 13], [-100, 76], [-65, 72]] },
  'south-america': { rotate: [60, 22], points: [[-81.5, -4], [-34.5, -8], [-70, -55.5], [-72, 12.5]] },
  oceania: { rotate: [-165, 17], points: [[113, -25], [146, -44], [170, -47], [134, 9], [171, 12], [-171, -14], [-173, -21]] },
  world: { rotate: [-11, 0], points: [[-168, 0], [190, 0], [11, 80], [11, -56]] },
};

export interface Placed { id: string; d: string }
export interface Spot { id: string; x: number; y: number; size: number; box: [[number, number], [number, number]] }
export interface Layout { paths: Placed[]; spots: Map<string, Spot>; /** Which place on the Earth is at a point of the map. */ placeAt: (x: number, y: number) => [number, number] | null }

function projectionFor(map: MapId, width: number, height: number, pad: number): GeoProjection {
  // Alaska and Hawaii in the corner, as on American maps
  if (map === 'us') return geoAlbersUsa().fitExtent([[pad, pad], [Math.max(width - pad, pad + 1), Math.max(height - pad, pad + 1)]], usShapes);
  const v = views[map];
  const projection: GeoProjection = map === 'world' ? geoNaturalEarth1() : geoAzimuthalEqualArea().clipAngle(100);
  const fit: MultiPoint = { type: 'MultiPoint', coordinates: v.points };
  return projection.rotate(v.rotate).fitExtent([[pad, pad], [Math.max(width - pad, pad + 1), Math.max(height - pad, pad + 1)]], fit);
}

/** Where a place falls on a map made with the same measures by layout(). */
export const project = (map: MapId, width: number, height: number, pad: number, point: [number, number]) => projectionFor(map, width, height, pad)(point);

type Shape = TopoPolygon | MultiPolygon;
const isShape = (g: { type?: string | null }): g is Shape => /Polygon$/.test(g.type ?? '');
/** The countries of a continent, as they are in the data. */
function piecesOf(region: RegionId, from = topo, greenland = true): Shape[] {
  const ids = new Set(countries.filter((c) => c.region === region).map((c) => c.id));
  if (greenland && GREENLAND.region === region) ids.add(GREENLAND.id);
  return from.objects.countries.geometries.filter((g): g is Shape => ids.has(String(g.id)) && isShape(g));
}

const outlines = new Map<RegionId, string>();
/**
 * A continent as one small, simplified shape for the trophies, 64 x 60. Computed once: the full
 * layout draws the whole world in detail, which made the trophy page slow to open.
 */
export function continentOutline(region: RegionId): string {
  const ready = outlines.get(region);
  if (ready !== undefined) return ready;
  const path = geoPath(projectionFor(region, 64, 60, 2)).digits(1);
  // Without the borders between countries, which cannot be seen at this size
  const d = simplify(path(merge(topo, piecesOf(region, topo, false))) ?? '');
  outlines.set(region, d);
  return d;
}

/** Leaves out points closer than about half a unit to the previous one, and islands that shrink to nothing. */
function simplify(d: string): string {
  return d.split('M').slice(1).map((ring) => {
    const kept: [number, number][] = [];
    for (const pair of ring.replace('Z', '').split('L')) {
      const [x, y] = pair.split(',').map(Number) as [number, number];
      const last = kept[kept.length - 1];
      if (!last || Math.hypot(x - last[0], y - last[1]) >= 0.5) kept.push([x, y]);
    }
    return kept.length < 3 ? '' : `M${kept.map((p) => p.join(',')).join('L')}Z`;
  }).join('');
}

/** Exact to a hundredth for a close view, which can be 40 times larger; that many points are slow to draw all at once. */
export function layout(map: MapId, width: number, height: number, pad = 14, near = false): Layout {
  const projection = projectionFor(map, width, height, pad);
  const path = geoPath(projection).digits(near ? 2 : 1);
  const paths: Placed[] = [];
  for (const s of map === 'us' ? usShapes.features.map((f) => ({ id: String(f.id ?? ''), geo: f as Feature<Geometry> })) : shapes) {
    const d = path(s.geo);
    if (d) paths.push({ id: s.id, d });
  }
  const spots = new Map<string, Spot>();
  for (const c of map === 'us' ? states : countries) {
    const p = projection(c.point);
    if (!p) continue;
    const main = map === 'us' ? mainPart(stateOf.get(c.id)!) : mainParts.get(c.id);
    const box = main ? path.bounds(main) : null;
    const ok = box && Number.isFinite(box[0][0]);
    spots.set(c.id, {
      id: c.id, x: p[0], y: p[1],
      size: main && ok ? Math.sqrt(path.area(main)) : 0,
      box: ok ? box : [[p[0], p[1]], [p[0], p[1]]],
    });
  }
  return { paths, spots, placeAt: (x, y) => projection.invert?.([x, y]) ?? null };
}

const masses = new Map<MapId, Geometry>();
/** A continent, or the United States, without the borders inside it. */
function massOf(of: RegionId | 'us'): Geometry {
  const ready = masses.get(of);
  if (ready) return ready;
  const mass = of === 'us' ? merge(usTopo, usTopo.objects.states.geometries.filter(isShape)) : merge(topo, piecesOf(of));
  masses.set(of, mass);
  return mass;
}
export interface Edge { of: RegionId | 'us'; pieces: string[] }
const PIECE = 60;
/** Points closer than this to the one before make no difference under a line this wide, px. */
const CLOSE = 0.25;
/** A long line in short pieces: Safari takes seconds to draw a wide line of thousands of points, but not many short ones. */
export function inPieces(d: string, close = CLOSE): string[] {
  const out: string[] = [];
  let piece = '';
  let n = 0;
  const end = () => { if (piece) out.push(piece); piece = ''; n = 0; };
  for (const ring of d.split('M').slice(1)) {
    const points: string[] = [];
    let [px, py] = [Infinity, Infinity];
    for (const point of ring.replace('Z', '').split('L')) {
      const [x, y] = point.split(',').map(Number) as [number, number];
      if (Math.hypot(x - px, y - py) < close) continue;
      points.push(point);
      [px, py] = [x, y];
    }
    if (points.length > 1) points.push(points[0]!);  // closed
    for (let i = 0; i < points.length - 1; i += PIECE) {
      const part = points.slice(i, i + PIECE + 1);
      piece += `M${part.join('L')}`;
      n += part.length;
      if (n >= PIECE) end();
    }
  }
  end();
  return out;
}
/** The outer edges of what is on a map, to be drawn as a strong line under the countries. Every point only for a close view: all of them at once are slow to draw. */
export function edges(map: MapId, width: number, height: number, near = false): Edge[] {
  const path = geoPath(projectionFor(map, width, height, 14)).digits(near ? 2 : 1);
  return (map === 'world' ? regions : [map]).map((of) => ({ of, pieces: inPieces(path(massOf(of)) ?? '', near ? 0.005 : CLOSE) }));
}

/** Points closer than this to the previous one are left out of the small world map, degrees. */
const COARSE = 1.1;
/** The same world with rounder borders. Neighbours share their borders in the data, so no gaps appear between them. */
function coarse(): Topology<{ countries: GeometryCollection }> {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform!;
  const arcs = topo.arcs.map((arc) => {
    let [x, y] = [0, 0];
    const points = arc.map(([dx, dy]) => { x += dx!; y += dy!; return [x * sx + tx, y * sy + ty]; });
    const kept = [points[0]!];
    for (const p of points.slice(1, -1)) {
      const last = kept[kept.length - 1]!;
      if (Math.hypot((p[0]! - last[0]!) * Math.cos(p[1]! * Math.PI / 180), p[1]! - last[1]!) >= COARSE) kept.push(p);
    }
    return [...kept, points[points.length - 1]!];
  });
  return { type: 'Topology', objects: topo.objects, arcs };
}

export interface Continent { region: RegionId; outline: string; countries: Placed[] }
/** The world as a picture, a continent at a time: simple enough to be clear when it is small. Specks of islands are left out. */
export function worldPicture(width: number, height: number, pad: number): Continent[] {
  const simple = coarse();
  const path = geoPath(projectionFor('world', width, height, pad)).digits(1);
  // An island that has shrunk to a line or a dot
  const clean = (d: string | null) => (d ?? '').split('M').filter((ring) => new Set(ring.replace('Z', '').split('L')).size > 3).map((ring) => `M${ring}`).join('');
  return regions.map((region) => {
    const parts = piecesOf(region, simple);
    return { region, outline: clean(path(merge(simple, parts))), countries: parts.map((g) => ({ id: String(g.id), d: clean(path(feature(simple, g))) })) };
  });
}
