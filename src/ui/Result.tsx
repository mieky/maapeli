import type { ReactNode } from 'react';
import { countryName, t } from '../i18n';
import { isLanguage, language } from '../data/hello';
import { languageName } from '../i18n/facts';
import type { Round } from '../engine/round';
import type { Mode } from '../data/modes';
import { ICONS } from './ModeSwitch';
import type { Part } from '../engine/welcome';
import { verdict } from '../engine/verdict';

interface Props { round: Round; /** New on the home page. */ news: Part[]; /** How far the next game is. */ next?: { mode: Mode; left: number } | null; /** A game that just opened. */ newGame?: { mode: Mode; onPlay: () => void } | undefined; won: ReactNode; near?: ReactNode; onAgain: () => void; onPractise: (ids: string[]) => void; onHome: () => void }

const nameOf = (id: string) => (isLanguage(id) ? languageName(language(id).code) : countryName(id));

export function Result({ round: r, news, next, newGame, won, near, onAgain, onPractise, onHome }: Props) {
  const first = r.outcomes.filter((o) => o === 'first').length;
  const found = r.outcomes.filter((o) => o !== 'missed').length;
  const total = r.questions.length;
  // An endless round may ask the same country several times
  const retry = [...new Set(r.questions.filter((_, i) => r.outcomes[i] !== 'first'))];
  // One or two make no round of their own. They come back in new rounds, so nothing is said of them
  const worthRound = retry.length >= 3 && !newGame;
  return (
    <main className="home result">
      <h1>{t.verdicts[verdict(r)]}</h1>
      <p className="score"><strong>{found}/{total}</strong> {r.special === 'states' ? t.statesFound : r.mode === 'find' && !r.mix && !r.special ? t.countriesFound : t.answersRight}{r.level === 'easy' && first < found ? `, ${t.onFirstTry(first)}` : ''}.</p>
      {won}
      {/* Only the name: what it is for is told on the home page, next to it */}
      {news.length > 0 && <p className="news">{newGame ? <><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[newGame.mode]}</svg><em>{t.newGame}</em></> : <em>{t.newOnHome}</em>}{news.map((x) => <strong key={x}>{x === 'choices' ? t.ownChoices : t.newParts[x][0].replace(':', '')}</strong>)}</p>}
      {/* One thing to look forward to at a time */}
      {news.length === 0 && (next && next.left > 0 ? <p className="news">{t.toNextGame(next.left, next.mode)}</p> : !won && !worthRound && near)}
      <div className="stack">
        {/* What to practise, right above its button. With something new on the page the names take just a line */}
        {worthRound && (won ? (
          <p className="retry-line">{t.worthPractising}: <strong>{retry.map(nameOf).join(', ')}</strong></p>
        ) : (
          <section className="retry">
            <h2>{t.worthPractising}</h2>
            <ul className="names">{retry.map((id) => <li key={id}>{nameOf(id)}</li>)}</ul>
          </section>
        ))}
        {worthRound && <button className="primary" onClick={() => onPractise(retry)}>{t.practiseThese}</button>}
        {newGame ? <button className="primary" onClick={newGame.onPlay}>{t.tryGame(t.modes[newGame.mode])}</button> : !worthRound && <button className="primary" onClick={onAgain}>{t.newRound}</button>}
        <div className="pair">
          {worthRound && <button className="secondary" onClick={onAgain}>{t.newRound}</button>}
          <button className="secondary" onClick={onHome}>{t.home}</button>
        </div>
      </div>
    </main>
  );
}
