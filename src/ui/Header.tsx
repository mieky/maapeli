import { SectionIcon, type Section } from './SectionIcon';
import { Sign } from './Sign';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../i18n';
import { regions } from '../data';
import { happening } from '../data/history';
import { moreOf } from '../i18n/facts';
import { autoNext, cleared, clearedCount, streak, target, type Round } from '../engine/round';
import { Confetti } from './Confetti';
import { useKeys } from './keys';
import { Badge } from './Specials';
import { tint } from './theme';

/** "139/197 countries": the number first, and stronger than what it counts. */
export function Count({ children }: { children: string }) {
  const at = children.indexOf(' ');
  return <span><b>{children.slice(0, at)}</b>{children.slice(at)}</span>;
}

/** The top of a page with a way back: its name, and how much there is, as on the link that led to it. */
export const PageHeader = ({ icon, count, title, onBack, children }: { icon?: Section; count?: string; title: string; onBack: () => void; children?: ReactNode }) => {
  useEffect(() => { tint(); return tint; }, []);
  return (
    <header>
      <button className="round-btn" onClick={onBack} aria-label={t.back}><Sign of="back" /></button>
      {icon && <SectionIcon of={icon} />}
      <div className="ask"><h1>{title}</h1>{count && <Count>{count}</Count>}</div>
      {children}
    </header>
  );
};

/** The medal this round aims at. */
export interface Aim { tier: number; left: number; text: string }
interface Props { round: Round; label: string; title: string; goal?: Aim | undefined; onExit: () => void }

export function RoundHeader({ round: r, label, title, goal, onExit }: Props) {
  useKeys({ Escape: onExit });  // the same as the ✕
  const game = r.mix ? 'mix' : r.special ?? r.mode;
  const band = useRef<HTMLElement>(null);
  // The browser goes on with the colour of the band above the page
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--above', getComputedStyle(band.current!, '::before').backgroundColor);
    tint();
    return () => { root.removeProperty('--above'); tint(); };
  }, [game]);
  return (
    <header ref={band} className={`round of-${game}${r.mix ? ' mixed' : ''}`}>
      {/* Which game the question is from, in the same place on every device */}
      <Badge of={r.special ?? r.mode} />
      <div className="ask">
        {label && <span>{label}</span>}
        <h1>{title}</h1>
      </div>
      {/* How many are still needed, and then the medal itself */}
      {goal && <span className={`aim tier${goal.tier}${goal.left ? '' : ' won'}`} role="img" aria-label={goal.text} title={goal.text}>{goal.left || '✓'}</span>}
      {/* On the right, as in a sheet: it stops the round, it does not go back */}
      <button className="round-btn" onClick={onExit} aria-label={t.quit}><Sign of="close" /></button>
      {r.endless ? (
        <p className="tally">{t.tally(r.outcomes.filter((o) => o !== 'missed').length, streak(r))}</p>
      ) : (
        <ol className="dots" aria-label={t.questionOf(r.index + 1, r.questions.length)}>
          {r.questions.map((q, i) => <li key={`${i}${q}`} className={r.outcomes[i] ?? (i === r.index ? 'now' : '')} />)}
        </ol>
      )}
    </header>
  );
}

const PICTURE_WAIT = 10_000;
/** For one letter, at the pace of a child. */
const READING = 75;
/** Moves on by itself when its bar is full. Touching anything else stops the clock, so there is time to look around. */
export function NextButton({ round: r, auto, onNext }: { round: Round; auto: boolean; onNext: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const [stopped, setStopped] = useState(false);
  // An explanation takes the longer to read the longer it is
  const more = r.mode === 'landmarks' ? moreOf(r.landmark) : happening(target(r))?.more[t.lang] ?? '';
  const least = autoNext(r);
  const delay = least !== null && more ? Math.max(least, 4000 + more.length * READING) : least;
  // On a slow connection the clock waits for the pictures of the answer, but not for ever
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const missing = [...document.querySelectorAll<HTMLImageElement>('.stage img')].filter((x) => !x.complete);
    let here = true;
    const go = () => { if (here) setLoaded(true); };
    const longest = setTimeout(go, PICTURE_WAIT);
    void Promise.all(missing.map((x) => new Promise((done) => { x.addEventListener('load', done); x.addEventListener('error', done); }))).then(go);
    return () => { here = false; clearTimeout(longest); };
  }, []);
  useEffect(() => {
    const stop = (e: Event) => { if (!button.current?.contains(e.target as Node)) setStopped(true); };
    document.addEventListener('pointerdown', stop, true);
    document.addEventListener('wheel', stop, { capture: true, passive: true });
    // The button has the focus, but a click beside it takes that away
    const enter = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.repeat && document.activeElement === document.body) button.current?.click(); };
    document.addEventListener('keydown', enter);
    return () => {
      document.removeEventListener('pointerdown', stop, true);
      document.removeEventListener('wheel', stop, true);
      document.removeEventListener('keydown', enter);
    };
  }, []);
  return (
    <button className="primary next" ref={button} onClick={onNext} autoFocus>
      {/* The bar is the clock: no separate timer that could disagree with what is seen */}
      {auto && delay !== null && !stopped && loaded && <i style={{ animationDuration: `${delay}ms` }} onAnimationEnd={onNext} />}
      <span>{r.endless || (r.insist && r.outcomes[r.index] === 'missed') || r.index + 1 < r.questions.length ? t.next : t.results}</span>
    </button>
  );
}

/** Every country right on an endless round: time to celebrate, and then to go on or to stop. */
export function AllRight({ round: r, onNext, onExit }: { round: Round; onNext: () => void; onExit: () => void }) {
  const what = cleared(r);
  if (!what) return null;
  const where = what === 'all' ? r.regions : [what];
  const place = where.length === regions.length ? t.world : where.map((x) => t.regions[x]).join(', ');
  return (
    <div className="all-right">
      <Confetti count={90} />
      <p><strong>{t.allRight}</strong> {t.clearedAll(place, clearedCount(r, what))}</p>
      <div>
        <button className="primary" onClick={onNext} autoFocus>{t.goOn}</button>
        <button className="secondary" onClick={onExit}>{t.quit}</button>
      </div>
    </div>
  );
}
