import { useState, type CSSProperties } from 'react';

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** One short shower in the colours of the map. Falls once, over everything, and never takes a tap. */
export function Confetti({ count = 48 }: { count?: number }) {
  const [pieces] = useState(() => Array.from({ length: count }, (_, i) => ({
    left: `${between(0, 100)}%`,
    width: `${between(6, 10)}px`,
    height: `${between(9, 15)}px`,
    borderRadius: i % 4 === 0 ? '50%' : '2px',
    background: i % 6 === 5 ? 'var(--sun)' : `var(--c${i % 6})`,
    animationDuration: `${between(2.2, 3.8)}s`,
    animationDelay: `${between(0.25, 1.3)}s`,
    '--drift': `${between(-70, 70)}px`,
    '--turn': `${between(-900, 900)}deg`,
  } as CSSProperties)));
  return <div className="confetti" aria-hidden="true">{pieces.map((style, i) => <i key={i} style={style} />)}</div>;
}
