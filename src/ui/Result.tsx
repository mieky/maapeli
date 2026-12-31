import type { ReactNode } from 'react';
import { countryName, t } from '../i18n';
import type { Round } from '../engine/round';

interface Props { round: Round; won: ReactNode; near?: ReactNode; onAgain: () => void; onPractise: (ids: string[]) => void; onHome: () => void }

export function Result({ round: r, won, near, onAgain, onPractise, onHome }: Props) {
  const first = r.outcomes.filter((o) => o === 'first').length;
  const found = r.outcomes.filter((o) => o !== 'missed').length;
  const total = r.questions.length;
  // An endless round may ask the same country several times
  const retry = [...new Set(r.questions.filter((_, i) => r.outcomes[i] !== 'first'))];
  // One or two make no round of their own. They come back in new rounds, so it is enough to name them
  const worthRound = retry.length >= 3;
  const title = first === total ? t.perfect : found >= total * 0.7 ? t.great : t.goodPractice;
  return (
    <main className="home result">
      <h1>{title}</h1>
      <p className="score"><strong>{found}/{total}</strong> {r.special === 'states' ? t.statesFound : r.mode === 'find' && !r.mix && !r.special ? t.countriesFound : t.answersRight}{r.level === 'easy' && first < found ? `, ${t.onFirstTry(first)}` : ''}.</p>
      {won}
      {retry.length > 0 && (
        <section className="retry">
          <h2>{worthRound ? t.worthPractising : t.worthRemembering(retry.length)}</h2>
          <ul className="names">{retry.map((id) => <li key={id}>{countryName(id)}</li>)}</ul>
        </section>
      )}
      {near}
      <div className="stack">
        {worthRound && <button className="primary" onClick={() => onPractise(retry)}>{t.practiseThese}</button>}
        {!worthRound && <button className="primary" onClick={onAgain}>{t.newRound}</button>}
        <div className="pair">
          {worthRound && <button className="secondary" onClick={onAgain}>{t.newRound}</button>}
          <button className="secondary" onClick={onHome}>{t.home}</button>
        </div>
      </div>
    </main>
  );
}
