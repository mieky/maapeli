import { t } from '../i18n';
import { streak, type Round } from '../engine/round';

interface Props { round: Round; label: string; title: string; onExit: () => void }

export function RoundHeader({ round: r, label, title, onExit }: Props) {
  return (
    <header>
      <button className="round-btn" onClick={onExit} aria-label={t.quit}>✕</button>
      <div className="ask">
        <span>{label}</span>
        <h1>{title}</h1>
      </div>
      {r.endless ? (
        <p className="tally">{t.tally(r.outcomes.filter((o) => o !== 'missed').length, streak(r))}</p>
      ) : (
        <ol className="dots" aria-label={t.questionOf(r.index + 1, r.questions.length)}>
          {r.questions.map((q, i) => <li key={q} className={r.outcomes[i] ?? (i === r.index ? 'now' : '')} />)}
        </ol>
      )}
    </header>
  );
}

export function NextButton({ round: r, onNext }: { round: Round; onNext: () => void }) {
  return <button className="primary" onClick={onNext} autoFocus>{r.endless || r.index + 1 < r.questions.length ? t.next : t.results}</button>;
}
