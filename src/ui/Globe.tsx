import { geoArea, geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { useEffect, useRef } from 'react';
import drawn from '../data/globe.json';

/** The happy globe of the icon as a ball: the same drawing (public/icons/favicon.svg) as places on it, and some land on the far side too. */
const ring = (p: number[][]): GeoPermissibleObjects => {
  const shape = { type: 'Polygon' as const, coordinates: [[...p, p[0]!]] };
  // The other way round it would be all the rest of the ball
  return geoArea(shape) > 2 * Math.PI ? { type: 'Polygon', coordinates: [[...p, p[0]!].reverse()] } : shape;
};
const parts: { look: string; shape: GeoPermissibleObjects }[] = [
  ...drawn.land.map((p) => ({ look: 'land', shape: ring(p) })),
  ...drawn.cheek.map((p) => ({ look: 'cheek', shape: ring(p) })),
  ...drawn.eye.map((p) => ({ look: 'eye', shape: { type: 'LineString' as const, coordinates: p } })),
  ...drawn.mouth.map((p) => ({ look: 'mouth', shape: ring(p) })),
];
const ball = geoOrthographic().translate([0, 0]).scale(13.2).clipAngle(90).precision(.2);
const at = (turn: number) => { const path = geoPath(ball.rotate([turn, 0])); return parts.map((x) => path(x.shape) ?? ''); };
const facing = at(0);

const TURN = 1300;
const WAIT = 250;
const ease = (x: number) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/** It turns once around to greet when the game is opened, not every time one comes back to the home page. */
let greeted = false;

export function Globe() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (greeted || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const paths = [...svg.current!.querySelectorAll('path')];
    const show = (ds: string[]) => paths.forEach((x, i) => x.setAttribute('d', ds[i]!));
    const start = performance.now() + WAIT;
    let frame = requestAnimationFrame(function turn(now) {
      const done = Math.min(1, Math.max(0, (now - start) / TURN));
      // The way the Earth turns: from left to right
      if (done < 1) { show(at(360 * ease(done))); frame = requestAnimationFrame(turn); } else { show(facing); greeted = true; }
    });
    return () => { cancelAnimationFrame(frame); show(facing); };
  }, []);
  return (
    <svg ref={svg} className="logo" viewBox="-13.2 -13.2 26.4 26.4" aria-hidden="true">
      <circle r="13.2" />
      {parts.map((x, i) => <path key={i} className={x.look} d={facing[i]} />)}
    </svg>
  );
}
