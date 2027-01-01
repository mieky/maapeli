import type { ReactNode } from 'react';
import { countryName, t } from '../i18n';
import { isLanguage, language } from '../data/hello';
import { languageName } from '../i18n/facts';
import type { Round } from '../engine/round';
import type { Mode } from '../data/modes';
import { ICONS } from './ModeSwitch';
import type { Part } from '../engine/welcome';
import { verdict } from '../engine/verdict';

interface Props { round: Round; /** New on the home page. */ news: Part[]; /** How far the next game is. */ next?: { mode: Mode; left: number } | null; /** A game that just opened. */ newGame?: { mode: Mode; onPlay: () => void } | undefined; won: ReactNode; near?: ReactNode; onAgain: () => void; onPractise: (ids: string[]) => void; /** The same ones once more, when one does not feel sure yet. */ onSame?: () => void; onHome: () => void }

const nameOf = (id: string) => (isLanguage(id) ? languageName(language(id).code) : countryName(id));

export function Result({ round: r, news, next, newGame, won, near, onAgain, onPractise, onSame, onHome }: Props) {
  const first = r.outcomes.filter((o) => o === 'first').length;
  const found = r.outcomes.filter((o) => o !== 'missed').length;
  const total = r.questions.length;
  // An endless round may ask the same country several times
  const retry = [...new Set(r.questions.filter((_, i) => r.outcomes[i] !== 'first'))];
  // One or two make no round of their own. They come back in new rounds, so it is enough to name them
  const worthRound = retry.length >= 3 && !newGame;
  return (
    <main className="home result">
      <h1>{t.verdicts[verdict(r)]}</h1>
      <p className="score"><strong>{found}/{total}</strong> {r.special === 'states' ? t.statesFound : r.mode === 'find' && !r.mix && !r.special ? t.countriesFound : t.answersRight}{r.level === 'easy' && first < found ? `, ${t.onFirstTry(first)}` : ''}.</p>
      {won}
      {/* With something new on the page the names take just a line */}
      {retry.length > 0 && (won ? (
        <p className="retry-line">{worthRound ? t.worthPractising : t.worthRemembering(retry.length)}: <strong>{retry.map(nameOf).join(', ')}</strong></p>
      ) : (
        <section className="retry">
          <h2>{worthRound ? t.worthPractising : t.worthRemembering(retry.length)}</h2>
          <ul className="names">{retry.map((id) => <li key={id}>{nameOf(id)}</li>)}</ul>
        </section>
      ))}
      {news.length > 0 && <p className="news">{newGame ? <><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[newGame.mode]}</svg><em>{t.newGame}</em></> : <em>{t.newOnHome}</em>}{news.map((x) => <span key={x}><strong>{t.newParts[x][0]}</strong> {t.newParts[x][1]}</span>)}</p>}
      {/* One thing to look forward to at a time */}
      {news.length === 0 && (next && next.left > 0 ? <p className="news">{t.toNextGame(next.left, next.mode)}</p> : !won && near)}
      <div className="stack">
        {worthRound && <button className="primary" onClick={() => onPractise(retry)}>{t.practiseThese}</button>}
        {newGame ? <button className="primary" onClick={newGame.onPlay}>{t.tryGame(t.modes[newGame.mode])}</button> : !worthRound && <button className="primary" onClick={onAgain}>{t.newRound}</button>}
        <div className="pair">
          {worthRound && <button className="secondary" onClick={onAgain}>{t.newRound}</button>}
          {!worthRound && !newGame && onSame && <button className="secondary" onClick={onSame}>{t.sameAgain}</button>}
          <button className="secondary" onClick={onHome}>{t.home}</button>
        </div>
      </div>
    </main>
  );
}
