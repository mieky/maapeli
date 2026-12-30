import { useMemo } from 'react';
import { countries } from '../data';
import { countryName, t } from '../i18n';
import { mapOf, streak, target, type Round } from '../engine/round';
import { MapView, type Mark } from './MapView';

interface Props {
  round: Round;
  onPick: (id: string) => void;
  onNext: () => void;
  onExit: () => void;
}

export function Game({ round: r, onPick, onNext, onExit }: Props) {
  const asked = target(r);
  const map = mapOf(r);
  const outcome = r.phase === 'done' ? r.outcomes[r.index] : undefined;
  const lastWrong = r.wrong[r.wrong.length - 1];

  const active = useMemo(() => {
    if (r.phase === 'retry') return new Set(r.hint);
    return new Set(countries.filter((c) => map === 'world' ? r.regions.includes(c.region) : c.region === map).map((c) => c.id));
  }, [map, r.phase, r.hint, r.regions]);

  const marks = useMemo(() => {
    const m: Record<string, Mark> = {};
    if (lastWrong) m[lastWrong] = 'bad';
    if (outcome) m[asked] = outcome === 'missed' ? 'reveal' : 'ok';
    return m;
  }, [lastWrong, outcome, asked]);

  const tap = (ids: string[]) => {
    if (r.phase === 'done') return;
    // Be generous: if the right country is under the finger, it counts
    const pick = ids.includes(asked) ? asked : ids[0];
    if (pick) onPick(pick);
  };

  // The hard level gives no extra help: it does not name the wrong pick
  const named = r.level === 'easy' ? lastWrong : undefined;
  const wrongName = lastWrong ? countryName(lastWrong) : '';
  return (
    <main className="game">
      <header>
        <button className="round-btn" onClick={onExit} aria-label={t.quit}>✕</button>
        <div className="ask">
          <span>{t.findOnMap}</span>
          <h1>{countryName(asked)}</h1>
        </div>
        {r.endless ? <p className="tally">{t.tally(r.outcomes.filter((o) => o !== 'missed').length, streak(r))}</p> : <ol className="dots" aria-label={t.questionOf(r.index + 1, r.questions.length)}>
          {r.questions.map((q, i) => <li key={q} className={r.outcomes[i] ?? (i === r.index ? 'now' : '')} />)}
        </ol>}
      </header>
      <MapView map={map} active={active} marks={marks} label={outcome === 'second' ? null : named} focus={outcome === 'missed' ? asked : null} resetKey={r.index} onTap={tap} />
      <footer className={`is-${outcome ?? r.phase}`} aria-live="polite">
        {r.phase === 'ask' && <p>{t.askHelp}</p>}
        {r.phase === 'retry' && <p><strong>{t.thatIs(wrongName)}</strong> {t.tryAgain}</p>}
        {outcome === 'first' && <p><strong>{t.correct}</strong></p>}
        {outcome === 'second' && <p><strong>{t.correctSecond}</strong></p>}
        {outcome === 'missed' && <p><strong>{named ? t.thatIs(wrongName) : t.wrong}</strong> {t.shownInGreen(countryName(asked))}</p>}
        {outcome && <button className="primary" onClick={onNext} autoFocus>{r.endless || r.index + 1 < r.questions.length ? t.next : t.results}</button>}
      </footer>
    </main>
  );
}
