import { useLayoutEffect, useRef, type ReactNode } from 'react';

interface Option<T> { id: T; content: ReactNode; locked?: boolean }
interface Props<T> { options: Option<T>[]; value: T; onPick: (id: T) => void; label?: string; className?: string }

const SLIDE: KeyframeAnimationOptions = { duration: 280, easing: 'cubic-bezier(.3, .8, .3, 1)' };

/**
 * One choice out of a few. The highlight slides to the new choice. At rest everything is plain
 * CSS layout; only the way from the old layout to the new one is animated, from where things
 * are on screen at the moment of the tap, so quick taps do not make it jump.
 */
export function Switch<T extends string | number>({ options, value, onPick, label, className = '' }: Props<T>) {
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<{ thumb: DOMRect; labels: DOMRect[]; texts: boolean[] } | null>(null);
  const labels = () => [...root.current!.querySelectorAll<HTMLElement>('.label')];
  const thumb = () => root.current!.querySelector<HTMLElement>('.thumb');

  const pick = (id: T) => {
    const t = thumb();
    before.current = t && id !== value ? { thumb: t.getBoundingClientRect(), labels: labels().map((l) => l.getBoundingClientRect()), texts: labels().map((l) => (l.querySelector<HTMLElement>('.text')?.offsetWidth ?? 2) > 1) } : null;
    onPick(id);
  };

  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    const t = thumb();
    if (!from || !t || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const all = labels();
    for (const el of [t, ...all, ...root.current!.querySelectorAll('.text')]) el.getAnimations().forEach((a) => a.cancel());
    const to = t.getBoundingClientRect();
    t.animate([
      { left: `${from.thumb.left - to.left}px`, width: `${from.thumb.width}px` },
      { left: '0px', width: `${to.width}px` },
    ], SLIDE);
    all.forEach((el, i) => {
      const a = from.labels[i];
      const b = el.getBoundingClientRect();
      // By the left edge: that is where the icon stays when the text beside it appears or goes
      const dx = a ? a.left - b.left : 0;
      if (Math.abs(dx) > 0.5) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], SLIDE);
    });
    // Where only the chosen one shows its text, the text fades in as the highlight opens
    const text = t.parentElement?.querySelector<HTMLElement>('.text');
    if (text && from.texts[all.indexOf(text.parentElement as HTMLElement)] === false) text.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], SLIDE);
  }, [value]);

  return (
    <div className={`switch ${className}`} role="group" aria-label={label} ref={root}>
      {options.map((o) => (
        <button key={o.id} aria-pressed={o.id === value} aria-disabled={o.locked || undefined} onClick={() => pick(o.id)}>
          {o.id === value && <i className="thumb" />}
          <span className="label">{o.content}</span>
        </button>
      ))}
    </div>
  );
}
