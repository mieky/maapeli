import { geoArea, geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { useEffect, useRef, useState } from 'react';
import drawn from '../data/globe.json';
import { t } from '../i18n';
import { calm } from './motion';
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

/** The eyes are arcs: in a blink they sink to a line and rise again. */
const BLINK = 190;
const lids = [1, .55, .1].map((open) => {
  const path = geoPath(ball.rotate([0, 0]));
  return drawn.eye.map((p) => path({ type: 'LineString', coordinates: p.map(([x, y]) => [x!, y! * open]) }) ?? '');
});
/** Seldom enough to be a small surprise. */
const untilBlink = () => 7000 + Math.random() * 11000;
/** Left alone for this long, it falls asleep until the player does anything at all. */
const UNTIL_SLEEP = 60_000;
const SIGNS_OF_LIFE = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll'] as const;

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
    if (calm()) return;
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
  const [asleep, setAsleep] = useState(false);
  useEffect(() => {
    let timer = 0;
    let frame = 0;
    let bedtime = 0;
    let sleeping = false;
    const eyes = svg.current!.querySelectorAll('.eye');
    const draw = (lid: string[]) => eyes.forEach((x, i) => x.setAttribute('d', lid[i]!));
    const blink = () => {
      const start = performance.now();
      const step = (time: number) => {
        // A globe that turns has its eyes drawn by the turning
        if (now.current.goal) return next();
        const done = Math.min(1, Math.max(0, (time - start) / BLINK));
        draw(lids[Math.round(2 * Math.sin(done * Math.PI))]!);
        if (done < 1) frame = requestAnimationFrame(step);
        else next();
      };
      frame = requestAnimationFrame(step);
    };
    const next = () => { if (!calm()) timer = window.setTimeout(blink, untilBlink()); };
    const still = () => { clearTimeout(timer); cancelAnimationFrame(frame); };
    const sleep = () => {
      still();
      sleeping = true;
      setAsleep(true);
      draw(lids[1]!);
      timer = window.setTimeout(() => draw(lids[2]!), 300);
    };
    const stir = () => {
      clearTimeout(bedtime);
      bedtime = window.setTimeout(sleep, UNTIL_SLEEP);
      if (!sleeping) return;
      still();
      sleeping = false;
      setAsleep(false);
      draw(lids[0]!);
      next();
    };
    next();
    stir();
    // Also what happens in a sheet or is stopped on its way
    for (const x of SIGNS_OF_LIFE) addEventListener(x, stir, { capture: true, passive: true });
    return () => {
      still();
      clearTimeout(bedtime);
      for (const x of SIGNS_OF_LIFE) removeEventListener(x, stir, { capture: true });
    };
  }, []);
  function onTap() {
    greeted = true;
    playCheer();
    turnAround(1000, atOnce);
  }
  return (
    <button className={`logo${asleep ? ' asleep' : ''}`} aria-label={t.spinGlobe} onClick={onTap}>
      <svg ref={svg} viewBox="-13.2 -13.2 26.4 26.4" aria-hidden="true">
        <circle r="13.2" />
        {parts.map((x, i) => <path key={i} className={x.look} d={facing[i]} />)}
      </svg>
      {asleep && <span className="snore" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>}
    </button>
  );
}
