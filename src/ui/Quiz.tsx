import { country } from '../data';
import { isLanguage } from '../data/hello';
import { isClaim } from '../data/modes';
import { triviaOf } from '../i18n/facts';
import { useEffect, useState, type FormEvent } from 'react';
import { meaning } from '../engine/spelling';
import { capitalName, countryName, t } from '../i18n';
import { cleared, target, type Round } from '../engine/round';
import { Around, ClaimCard, NeighbourCard, ShapeCard, Silhouette, CountryCard, Flag, flagUrl, LandmarkCard, Photo } from './Country';
import { Bubble, HelloCard, helloHint } from './Hello';
import { NatureCard, NatureMap, natureName } from './Nature';
import { naturalThing } from '../data/nature';
import { Sizes } from './Sizes';
import { AllRight, NextButton, RoundHeader, type Aim } from './Header';

/** Brutal level: no options, the answer is typed. */
function TypedAnswer({ round: r, onPick }: { round: Round; onPick: (id: string) => void }) {
  const [text, setText] = useState('');
  const kind = r.mode === 'capitals' && !r.reverse ? 'capital' : 'country';
  const prompt = kind === 'capital' ? t.typeCapital : t.typeCountry;
  const outcome = r.phase === 'done' ? r.outcomes[r.index] : undefined;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!outcome && text.trim()) onPick(meaning(kind, text, target(r)));
  };
  return (
    <form className="typed" onSubmit={submit}>
      <input
        className={outcome && (outcome === 'missed' ? 'wrong' : 'right')} value={outcome && !text ? t.dontKnow : text} onChange={(e) => setText(e.target.value)} readOnly={!!outcome}
        placeholder={prompt} aria-label={prompt} autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="go"
      />
      <button type="submit" className="primary" disabled={!!outcome || !text.trim()}>{t.answer}</button>
      <button type="button" className="skip" disabled={!!outcome} onClick={() => { setText(''); onPick(''); }}>{t.dontKnow}</button>
    </form>
  );
}

/** Under a flag a name longer than this takes two lines. Room is there from the start, so that nothing moves. */
const ONE_LINE = 11;
const TWO_LINES = 24;

interface Props { round: Round; /** Whether the next question comes by itself. */ auto: boolean; goal?: Aim | undefined; onPick: (id: string) => void; onNext: () => void; onExit: () => void }

/** Multiple choice for flags and capitals. `reverse` asks from the flag's or capital's name side. */
export function Quiz({ round: r, auto, goal, onPick, onNext, onExit }: Props) {
  const asked = target(r);
  // The answer often shows the flag: fetched already while the question is being thought about
  const answerFlag = r.mode !== 'flags' && !isLanguage(asked) && !naturalThing(asked) ? asked : null;
  useEffect(() => { if (answerFlag) new Image().src = flagUrl(answerFlag); }, [answerFlag]);
  // On a keyboard the options are 1, 2, 3 and so on, or arrows and Enter. When they are put in order, numbers mean places instead
  const numbered = !r.order;
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      const options = [...document.querySelectorAll<HTMLButtonElement>('.choices button')];
      if (/^[1-9]$/.test(e.key)) {
        if (numbered && !e.repeat) options[Number(e.key) - 1]?.click();
        return;
      }
      const inRow = options.filter((x) => x.offsetTop === options[0]!.offsetTop).length;
      const inColumn = options.filter((x) => x.offsetLeft === options[0]!.offsetLeft).length;
      // Names run down one column and then the next, flags along the rows
      const down = options.length > 1 && options[1]!.offsetLeft === options[0]!.offsetLeft;
      const [across, along] = down ? [inColumn, 1] : [1, inRow];
      const step = { ArrowRight: across, ArrowLeft: -across, ArrowDown: along, ArrowUp: -along }[e.key];
      if (!step || options.every((x) => x.disabled)) return;
      e.preventDefault();
      const from = options.indexOf(document.activeElement as HTMLButtonElement);
      let to = from < 0 ? (step > 0 ? 0 : options.length - 1) : from + step;
      while (options[to]?.disabled) to += from < 0 ? Math.sign(step) : step;
      options[to]?.focus();
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, [numbered]);
  const flags = r.mode === 'flags';
  const outcome = r.phase === 'done' ? r.outcomes[r.index] : undefined;
  const won = cleared(r);
  const [arranged, setArranged] = useState<{ at: number; ids: string[] } | null>(null);
  const ready = r.phase === 'ask' && arranged?.at === r.index ? arranged.ids : null;
  const lastWrong = r.wrong[r.wrong.length - 1];
  const pickFlag = flags && r.reverse;
  const places = r.mode === 'landmarks';
  const pickCapital = r.mode === 'capitals' && !r.reverse;
  const wild = r.special === 'nature' || r.special === 'islands' ? naturalThing(asked)! : null;
  const text = (id: string) => (wild ? natureName(id) : pickCapital ? capitalName(id) : countryName(id));

  // Without a picture the question itself is on the stage, right above the answers
  const whose = r.mode === 'capitals' && r.reverse && !r.special;
  const claim = places && isClaim(r.landmark);
  const doors = r.special === 'neighbours';
  const shape = r.special === 'shapes';
  const sizes = r.special === 'bigger';
  const hello = r.special === 'hello';
  const right = doors || hello ? r.neighbour ?? asked : asked;
  const [label, title] = wild ? [r.special === 'islands' ? t.islands : t.nature, t.whichNature[wild.kind]] : hello ? [r.level === 'easy' ? helloHint(asked, right) : t.greeting, t.whereSpoken] : sizes ? (r.by === 'people' ? [t.byPeople, r.order ? t.orderByPeople : t.whereMostPeople] : [t.bySize, r.order ? t.orderBySize : t.whichIsBiggest]) : doors ? [t.whichNeighbour, countryName(asked)] : shape ? [r.level === 'easy' ? t.regions[country(asked).region] : t.shape, t.whichCountry] : claim ? [t.claim, t.whichCountry] : places ? [t.landmark, t.whereIsThis] : flags
    ? r.reverse ? [t.pickFlag, countryName(asked)] : [t.flag, t.whoseFlag]
    : whose ? ['', t.modes.capitals] : [t.whatCapital, countryName(asked)];

  // As on the map, only the easy level tells what the wrong pick was
  const wrongText = lastWrong === undefined ? '' : r.order ? t.wrongOrder : sizes ? (r.by === 'people' ? t.notMostPeople : t.notBiggest)(countryName(lastWrong)) : r.level !== 'easy' ? t.wrong
    : pickFlag ? t.thatFlagIs(countryName(lastWrong))
    : pickCapital ? t.thatCapitalIs(capitalName(lastWrong), countryName(lastWrong))
    : t.notThat(text(lastWrong));

  const cls = (id: string) => (r.phase === 'done' && id === right ? 'right' : r.wrong.includes(id) ? 'wrong' : r.phase === 'done' ? 'dim' : '');
  return (
    <main className={`game quiz ${places || doors || shape || hello || wild ? 'places' : ''}${claim ? ' claims' : ''}${whose ? ' asks-below' : ''}`}>
      <RoundHeader round={r} label={label} title={title} goal={goal} onExit={onExit} />
      <div className="board">
        {sizes ? <Sizes key={r.index} round={r} done={!!outcome} cls={cls} disabled={(id) => !!outcome || r.wrong.includes(id)} onPick={onPick} onArranged={(ids) => setArranged({ at: r.index, ids })} /> : <>
        {/* Fixed height, so the choices stay put when the card replaces the flag */}
        <div className="stage">
          {wild ? (outcome ? <NatureCard id={asked} /> : <NatureMap key={asked} id={asked} />)
            : hello ? (outcome ? <HelloCard id={asked} at={right} /> : <Bubble key={asked} id={asked} say={r.level === 'easy'} />)
            : shape ? (outcome ? <ShapeCard id={asked} /> : <Silhouette key={asked} id={asked} />)
            : doors ? (outcome ? <NeighbourCard id={asked} /> : r.level === 'easy' ? <Around key={asked} id={asked} /> : <Flag id={asked} />)
            : claim ? (outcome ? <ClaimCard id={asked} claim={r.landmark} /> : <p className="claim of-landmarks" key={r.landmark}><strong>{title}</strong>{triviaOf(r.landmark)}</p>)
            : places ? (outcome ? <LandmarkCard id={r.landmark} /> : <Photo key={r.landmark} id={r.landmark} />)
            : outcome ? <CountryCard id={asked} /> : r.reverse ? <p className="whose" key={asked}><span>{t.whoseCapital}</span><strong>{capitalName(asked)}</strong></p> : <Flag id={asked} />}
        </div>
        {r.level === 'brutal' ? <TypedAnswer key={r.index} round={r} onPick={onPick} /> : (
        <div className={`choices ${pickFlag ? `flags${r.options.some((id) => countryName(id).length > ONE_LINE) ? ' two-lines' : ''}${r.options.some((id) => countryName(id).length > TWO_LINES) ? ' three-lines' : ''}` : r.options.length > 3 ? 'many' : ''}`} key={r.index}>
          {r.options.map((id) => (
            <button key={id} className={cls(id)} disabled={r.phase === 'done' || r.wrong.includes(id)} onClick={() => onPick(id)}>
              {pickFlag ? <Flag id={id} /> : text(id)}
              {/* Takes up its space from the start; the name is revealed after the answer */}
              {pickFlag && r.level === 'easy' && <small aria-hidden={!outcome}>{outcome ? countryName(id) : '\u00a0'}</small>}
            </button>
          ))}
        </div>
        )}
        </>}
      </div>
      <footer className={`is-${outcome ?? r.phase}`} aria-live="polite">
        {r.phase === 'ask' && <p>{r.level === 'brutal' ? t.typeHelp : ready ? t.orderReady : r.order ? t.orderHelp : r.by === 'people' ? t.chooseHelp : sizes ? t.sizesHelp : hello ? t.helloHelp : t.chooseHelp}</p>}
        {ready && <button className="primary" onClick={() => onPick(ready.join(' '))}>{t.check}</button>}
        {r.phase === 'retry' && <p><strong>{wrongText}</strong> {t.oneMoreTry}</p>}
        {outcome === 'first' && !won && <p><strong>{t.correct}</strong></p>}
        {outcome === 'second' && <p><strong>{t.correctSecond}</strong></p>}
        {outcome === 'missed' && <p><strong>{wrongText}</strong> {r.order ? t.seeNumbers : t.rightAnswer(pickFlag ? countryName(asked) : text(right))}</p>}
        {won ? <AllRight round={r} onNext={onNext} onExit={onExit} /> : outcome && <NextButton round={r} auto={auto} onNext={onNext} />}
      </footer>
    </main>
  );
}
