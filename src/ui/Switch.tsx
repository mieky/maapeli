import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { calm } from './motion';

interface Option<T> { id: T; content: ReactNode; /** When the content is only a symbol or an abbreviation. */ name?: string }
interface Props<T> { options: Option<T>[]; value: T; onPick: (id: T) => void; label?: string; className?: string }

const SLIDE: KeyframeAnimationOptions = { duration: 240, easing: 'cubic-bezier(.3, .8, .3, 1)' };

/**
 * One choice out of a few. The highlight slides to the new choice. At rest everything is plain
 * CSS layout; only the way from the old layout to the new one is animated, from where things
 * are on screen at the moment of the tap, so quick taps do not make it jump. Only transforms
 * are animated: they need no new layout and keep running even while the page is being drawn.
 */
export function Switch<T extends string | number>({ options, value, onPick, label, className = '' }: Props<T>) {
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<{ thumb: DOMRect; labels: DOMRect[] } | null>(null);
  const labels = () => [...root.current!.querySelectorAll<HTMLElement>('.label')];
  const thumb = () => root.current!.querySelector<HTMLElement>('.thumb');

  const pick = (id: T) => {
    const t = thumb();
    before.current = t && id !== value ? { thumb: t.getBoundingClientRect(), labels: labels().map((l) => l.getBoundingClientRect()) } : null;
    onPick(id);
  };

  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    const t = thumb();
    if (!from || !t || calm()) return;
    const all = labels();
    for (const el of [t, ...all]) el.getAnimations().forEach((a) => a.cancel());
    const to = t.getBoundingClientRect();
    t.animate([
      { transform: `translateX(${from.thumb.left - to.left}px) scaleX(${from.thumb.width / to.width})` },
      { transform: 'none' },
    ], SLIDE);
    all.forEach((el, i) => {
      const a = from.labels[i];
      const b = el.getBoundingClientRect();
      const dx = a ? a.left + a.width / 2 - (b.left + b.width / 2) : 0;
      if (Math.abs(dx) > 0.5) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], SLIDE);
    });
  }, [value]);

  return (
    <div className={`switch ${className}`} role="group" aria-label={label} ref={root}>
      {options.map((o) => (
        <button key={o.id} aria-label={o.name} aria-pressed={o.id === value} onClick={() => pick(o.id)}>
          {o.id === value && <i className="thumb" />}
          <span className="label">{o.content}</span>
        </button>
      ))}
    </div>
  );
}
