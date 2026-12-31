import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { regions } from '../data';
import { autoNext, cleared, clearedCount, streak, type Round } from '../engine/round';
import { Confetti } from './Confetti';

interface Props { round: Round; label: string; title: string; goal?: string | undefined; onExit: () => void }

export function RoundHeader({ round: r, label, title, goal, onExit }: Props) {
  return (
    <header>
      <button className="round-btn" onClick={onExit} aria-label={t.quit}>✕</button>
      <div className="ask">
        <span>{label}{goal && <em>{goal}</em>}</span>
        <h1>{title}</h1>
      </div>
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

/** Moves on by itself when its bar is full. Touching anything else stops the clock, so there is time to look around. */
export function NextButton({ round: r, onNext }: { round: Round; onNext: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const [stopped, setStopped] = useState(false);
  const delay = autoNext(r);
  useEffect(() => {
    const stop = (e: Event) => { if (!button.current?.contains(e.target as Node)) setStopped(true); };
    document.addEventListener('pointerdown', stop, true);
    document.addEventListener('wheel', stop, { capture: true, passive: true });
    return () => {
      document.removeEventListener('pointerdown', stop, true);
      document.removeEventListener('wheel', stop, true);
    };
  }, []);
  return (
    <button className="primary next" ref={button} onClick={onNext} autoFocus>
      {/* The bar is the clock: no separate timer that could disagree with what is seen */}
      {delay !== null && !stopped && <i style={{ animationDuration: `${delay}ms` }} onAnimationEnd={onNext} />}
      <span>{r.endless || r.index + 1 < r.questions.length ? t.next : t.results}</span>
    </button>
  );
}

/** Every country right on an endless round: time to celebrate, and then to go on or to stop. */
export function AllRight({ round: r, onNext, onExit }: { round: Round; onNext: () => void; onExit: () => void }) {
  const what = cleared(r);
  if (!what) return null;
  const where = what === 'all' ? r.regions : [what];
  const place = r.small ? t.smallOnes : where.length === regions.length ? t.world : where.map((x) => t.regions[x]).join(', ');
  return (
    <div className="all-right">
      <Confetti count={90} />
      <p><strong>{t.allRight}</strong> {t.clearedAll(place, clearedCount(r, what))}</p>
      <div>
        <button className="primary" onClick={onNext}>{t.goOn}</button>
        <button className="secondary" onClick={onExit}>{t.quit}</button>
      </div>
    </div>
  );
}
