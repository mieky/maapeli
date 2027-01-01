import { Sign } from './Sign';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { t } from '../i18n';
import { playTap } from './sound';

interface Props { label: string; className?: string; onClose: () => void; /** The button the sheet is for, always in sight at the lower edge. */ action?: ReactNode; children: ReactNode }

/** Pulled this far down, or this fast all the way (px / ms), a sheet closes. */
const FAR = 110;
const FAST = 0.4;

/** Follows a finger that pulls it down by its title row. Anywhere else a finger scrolls. */
function pullable(d: HTMLDialogElement): () => void {
  let from: { x: number; y: number; at: number } | null = null;
  let down = 0;
  let moved = false;
  const start = (e: TouchEvent) => {
    const at = e.touches[0]!;
    from = e.touches.length === 1 && (e.target as Element).closest('.sheet-head') ? { x: at.clientX, y: at.clientY, at: e.timeStamp } : null;
    down = 0;
    moved = false;
  };
  const move = (e: TouchEvent) => {
    if (!from) return;
    const { clientX: x, clientY: y } = e.touches[0]!;
    if (!moved && Math.hypot(x - from.x, y - from.y) < 4) return;
    moved = true;
    e.preventDefault();  // or the page would scroll too
    down = Math.max(0, y - from.y);  // upwards it stays where it is
    d.style.transform = `translateY(${down}px)`;
  };
  const end = (e: TouchEvent) => {
    if (!from || !moved) return;
    e.preventDefault();  // no tap on what was under the finger
    const away = e.type === 'touchend' && (down > FAR || down / (e.timeStamp - from.at) > FAST);
    const now = d.style.transform;
    from = null;
    d.style.transform = '';
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (away) playTap(d.querySelector('.sheet-head button') ?? undefined);
    if (still) { if (away) d.close(); return; }
    const going = d.animate([{ transform: now }, { transform: away ? `translateY(${innerHeight}px)` : 'none' }], { duration: 200, easing: 'ease-out', fill: away ? 'forwards' : 'none' });
    if (away) going.onfinish = () => d.close();
  };
  d.addEventListener('touchstart', start, { passive: true });
  d.addEventListener('touchmove', move, { passive: false });
  d.addEventListener('touchend', end);
  d.addEventListener('touchcancel', end);
  return () => { d.removeEventListener('touchstart', start); d.removeEventListener('touchmove', move); d.removeEventListener('touchend', end); d.removeEventListener('touchcancel', end); };
}

/** A panel from the bottom edge, with its title and a cross in the same place in all of them. Esc, a tap outside and a pull down by the title row close it too. */
export function Sheet({ label, className = '', onClose, action, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const outside = useRef(false);  // the press began outside: a drag that only ends there is no tap
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.focus();  // otherwise the first button inside gets the focus ring
    d.scrollTop = 0;  // and may already have been scrolled to
    // Slides up only once it has been drawn: on a phone drawing took the first steps of the slide
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => d.classList.add('drawn')); });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => pullable(ref.current!), []);
  return (
    <dialog className={`sheet ${className}`} aria-label={label} tabIndex={-1} ref={ref} onClose={onClose} onPointerDown={(e) => { outside.current = e.target === ref.current; }} onClick={(e) => { if (outside.current && e.target === ref.current) ref.current.close(); }}>
      <div className="sheet-body">
        <div className="sheet-head"><h2>{label}</h2><button className="round-btn" onClick={() => ref.current!.close()} aria-label={t.close}><Sign of="close" /></button></div>
        {children}
        {action && <div className="sheet-foot">{action}</div>}
      </div>
    </dialog>
  );
}
