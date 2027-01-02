import { naturalThing } from '../data/nature';
import { NatureMap, natureName } from './Nature';
import { stateOutline } from './geo';
import { useState, type ReactNode } from 'react';
import { countryName, t } from '../i18n';
import { isLanguage, language } from '../data/hello';
import { languageName } from '../i18n/facts';
import type { Round } from '../engine/round';
import type { Mode } from '../data/modes';
import { countries } from '../data';
import { Flag } from './Country';
import { ICONS } from './ModeSwitch';
import { useKeys } from './keys';
import { Sign } from './Sign';
import type { Part } from '../engine/welcome';
import { verdict } from '../engine/verdict';

interface Props { round: Round; /** New on the home page. */ news: Part[]; /** How far the next game is. */ next?: { mode: Mode; left: number } | null; /** A game that just opened. */ newGame?: { mode: Mode; onPlay: () => void } | undefined; won: ReactNode; near?: ReactNode; onAgain: () => void; onHome: () => void }

/** Missed countries shown with their flags. */
const SHOWN = 6;
const isCountry = (id: string) => countries.some((c) => c.id === id);
const nameOf = (id: string) => (naturalThing(id) ? natureName(id) : isLanguage(id) ? languageName(language(id).code) : countryName(id));

/** What it looks like: a flag, a place on the map or an outline. A language has none, so its greeting is told. */
function Look({ id }: { id: string }) {
  if (isCountry(id)) return <Flag id={id} alt="" />;
  if (naturalThing(id)) return <NatureMap id={id} small />;
  const state = stateOutline(id);
  return state ? <svg className="outline" viewBox={state.box} aria-hidden="true"><path d={state.d} /></svg> : null;
}

export function Result({ round: r, news, next, newGame, won, near, onAgain, onHome }: Props) {
  const first = r.outcomes.filter((o) => o === 'first').length;
  const found = r.outcomes.filter((o) => o !== 'missed').length;
  const total = r.questions.length;
  // An endless round may ask the same country several times. What happened in history would be too long to list
  const retry = r.special === 'history' ? [] : [...new Set(r.questions.filter((_, i) => r.outcomes[i] !== 'first'))];
  const onward = newGame?.onPlay ?? onAgain;
  // Enter also brought this page, so one more in haste must not skip it
  const [since] = useState(() => performance.now());
  useKeys({ Escape: onHome, Enter: () => { if (performance.now() - since > 600) onward(); } });
  return (
    <main className="home result">
      <h1>{t.verdicts[verdict(r)]}</h1>
      <p className="score"><strong>{found}/{total}</strong> {r.special === 'states' ? t.statesFound : r.mode === 'find' && !r.mix && !r.special ? t.countriesFound : t.answersRight}{r.level === 'easy' && first < found ? `, ${t.onFirstTry(first)}` : ''}.</p>
      {won}
      {/* The first round was a taste of every game, so the one to begin with is nothing new */}
      {/* Only the name: what it is for is told on the home page, next to it */}
      {news.length > 0 && <p className={`news${newGame ? ` of-${newGame.mode}` : ''}`}>{newGame ? <><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[newGame.mode]}</svg><em>{r.taste ? t.firstGame : t.newGame}</em></> : <em>{t.newOnHome}</em>}{news.map((x) => <strong key={x}>{x === 'choices' ? t.ownChoices : t.newParts[x][0].replace(':', '')}</strong>)}</p>}
      {/* One thing to look forward to at a time */}
      {news.length === 0 && (next && next.left > 0 ? <p className="news">{t.toNextGame(next.left, next.mode)}</p> : !won && near)}
      {/* They come first in a new round. With medals on the page the names take just a line */}
      {retry.length > 0 && !newGame && (won ? (
        <p className="retry-line">{t.comeAgain}: <strong>{retry.map(nameOf).join(', ')}</strong></p>
      ) : (
        <section className="retry">
          <h2>{t.comeAgain}</h2>
          <ul>{retry.slice(0, SHOWN).map((id) => <li key={id}><Look id={id} /><span>{nameOf(id)}{isLanguage(id) && <small lang={language(id).code} dir="auto">{language(id).hello}</small>}</span></li>)}</ul>
          {/* A line about a single one would tell nothing */}
          {retry.length > SHOWN + 1 && <p>{t.andMore(retry.length - SHOWN)}</p>}
        </section>
      ))}
      <div className="leave">
        <button className="primary" onClick={onward}>{newGame ? <><Sign of="play" />{(r.taste ? t.playGame : t.tryGame)(t.modes[newGame.mode])}</> : <><Sign of="again" />{t.newRound}</>}</button>
        <button className="secondary" onClick={onHome}><Sign of="home" />{t.home}</button>
      </div>
    </main>
  );
}
