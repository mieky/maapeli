import { capitalName, countryName, t } from '../i18n';
import { target, type Round } from '../engine/round';
import { CountryCard, Flag } from './Country';
import { NextButton, RoundHeader } from './Header';

interface Props { round: Round; onPick: (id: string) => void; onNext: () => void; onExit: () => void }

/** Multiple choice for flags and capitals. `reverse` asks from the flag's or capital's name side. */
export function Quiz({ round: r, onPick, onNext, onExit }: Props) {
  const asked = target(r);
  const flags = r.mode === 'flags';
  const outcome = r.phase === 'done' ? r.outcomes[r.index] : undefined;
  const lastWrong = r.wrong[r.wrong.length - 1];
  const pickFlag = flags && r.reverse;
  const pickCapital = !flags && !r.reverse;
  const text = (id: string) => (pickCapital ? capitalName(id) : countryName(id));

  const [label, title] = flags
    ? r.reverse ? [t.pickFlag, countryName(asked)] : [t.flag, t.whoseFlag]
    : r.reverse ? [t.whoseCapital, capitalName(asked)] : [t.whatCapital, countryName(asked)];

  // As on the map, only the easy level tells what the wrong pick was
  const wrongText = !lastWrong ? '' : r.level === 'hard' ? t.wrong
    : pickFlag ? t.thatFlagIs(countryName(lastWrong))
    : pickCapital ? t.thatCapitalIs(capitalName(lastWrong), countryName(lastWrong))
    : t.notThat(countryName(lastWrong));

  const cls = (id: string) => (r.phase === 'done' && id === asked ? 'right' : r.wrong.includes(id) ? 'wrong' : r.phase === 'done' ? 'dim' : '');
  return (
    <main className="game quiz">
      <RoundHeader round={r} label={label} title={title} onExit={onExit} />
      <div className="board">
        {/* Fixed height, so the choices stay put when the card replaces the flag */}
        <div className="stage">
          {outcome ? <CountryCard id={asked} /> : r.reverse ? <span className="unknown" aria-hidden="true">?</span> : <Flag id={asked} />}
        </div>
        <div className={`choices ${pickFlag ? 'flags' : r.options.length > 3 ? 'many' : ''}`} key={r.index}>
          {r.options.map((id) => (
            <button key={id} className={cls(id)} disabled={r.phase === 'done' || r.wrong.includes(id)} onClick={() => onPick(id)}>
              {pickFlag ? <Flag id={id} /> : text(id)}
              {/* Takes up its space from the start; the name is revealed after the answer */}
              {pickFlag && r.level === 'easy' && <small aria-hidden={!outcome}>{outcome ? countryName(id) : '\u00a0'}</small>}
            </button>
          ))}
        </div>
      </div>
      <footer className={`is-${outcome ?? r.phase}`} aria-live="polite">
        {r.phase === 'ask' && <p>{t.chooseHelp}</p>}
        {r.phase === 'retry' && <p><strong>{wrongText}</strong> {t.oneMoreTry}</p>}
        {outcome === 'first' && <p><strong>{t.correct}</strong></p>}
        {outcome === 'second' && <p><strong>{t.correctSecond}</strong></p>}
        {outcome === 'missed' && <p><strong>{wrongText}</strong> {t.rightAnswer(pickFlag ? countryName(asked) : text(asked))}</p>}
        {outcome && <NextButton round={r} onNext={onNext} />}
      </footer>
    </main>
  );
}
