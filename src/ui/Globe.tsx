import { geoArea, geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { useEffect, useRef } from 'react';
import drawn from '../data/globe.json';
import type { Level } from '../engine/round';
import { t } from '../i18n';
import { playCheer } from './sound';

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

const gently = (x: number) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const atOnce = (x: number) => 1 - (1 - x) ** 3;

/** It turns once around to greet when the game is opened, not every time one comes back to the home page. */
let greeted = false;

/** A tap turns it around with a small cheer. Taps in a row add to the speed. */
export function Globe() {
  const svg = useRef<SVGSVGElement>(null);
  const now = useRef({ turn: 0, goal: 0, frame: 0 });
  function turnAround(ms: number, ease: (x: number) => number, wait = 0, onDone?: () => void) {
    const s = now.current;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(s.frame);
    const from = s.turn;
    s.goal += 360;
    const start = performance.now() + wait;
    const step = (time: number) => {
      const done = Math.min(1, Math.max(0, (time - start) / ms));
      // The way the Earth turns: from left to right
      s.turn = from + (s.goal - from) * ease(done);
      if (done === 1) { s.turn = s.goal = 0; onDone?.(); }
      const ds = s.turn ? at(s.turn % 360) : facing;
      svg.current!.querySelectorAll('path').forEach((x, i) => x.setAttribute('d', ds[i]!));
      if (done < 1) s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }
  useEffect(() => {
    const s = now.current;
    if (!greeted) turnAround(1300, gently, 250, () => { greeted = true; });
    return () => { cancelAnimationFrame(s.frame); s.turn = s.goal = 0; };
  }, []);
  function onTap() {
    greeted = true;
    playCheer();
    turnAround(1000, atOnce);
  }
  return (
    <button className="logo" aria-label={t.spinGlobe} onClick={onTap}>
      <svg ref={svg} className="globert" viewBox="-13.2 -13.2 26.4 26.4" aria-hidden="true">
        <circle r="13.2" />
        {parts.map((x, i) => <path key={i} className={x.look} d={facing[i]} />)}
      </svg>
    </button>
  );
}

/** The same globe in the mood of a level: happy, thinking, and eager with its mouth open. The eyes are always plain, as the face is only 24 px wide. */
const MOODS = {
  easy: parts.map((x, i) => x.look !== 'land' && x.look !== 'cheek' && <path key={i} className={x.look} d={facing[i]} />),
  hard: <><circle className="dot" cx="-5" cy="-.2" r="1.8" /><circle className="dot" cx="5.400" cy="-.2" r="1.8" /><path className="eye" d="M2.900-4.800C4.300-6 6.300-6 7.700-4.900M-2 4.600 2.600 4.100" /></>,
  brutal: <><circle className="dot" cx="-5.200" cy="-.8" r="2" /><circle className="dot" cx="5.200" cy="-.8" r="2" /><path className="mouth" d="M-3.600 2.800h7.200c.3 4.300-1.300 6.300-3.600 6.300s-3.900-2-3.600-6.300z" /><ellipse className="cheek" cy="7.700" rx="2" ry="1.200" /></>,
};
export const Mood = ({ of }: { of: Level }) => (
  <svg className={`globert mood mood-${of}`} viewBox="-13.2 -13.2 26.4 26.4" aria-hidden="true">
    <circle r="13.2" />
    {parts.map((x, i) => (x.look === 'land' || x.look === 'cheek') && <path key={i} className={x.look} d={facing[i]} />)}
    {MOODS[of]}
  </svg>
);
