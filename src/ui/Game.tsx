import { useEffect, useMemo, useState } from 'react';
import { countries, GREENLAND } from '../data';
import { happening } from '../data/history';
import { states } from '../data/states';
import { countryName, t } from '../i18n';
import { areaName, isArea } from '../i18n/areas';
import { cleared, answered, foundAlready, mapOf, placeOf, target, type Round } from '../engine/round';
import { recolour } from '../engine/colours';
import { clue } from './geo';
import { AllRight, NextButton, RoundHeader, type Aim } from './Header';
import { MapView, type Mark } from './MapView';

/** A mouse or a trackpad is the main way to point, so the help speaks of clicking. A tablet with a mouse still has fingers first. */
const hasMouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

interface Props {
  /** Whether the next question comes by itself. */
  auto: boolean;
  round: Round;
  goal?: Aim | undefined;
  onPick: (id: string) => void;
  onNext: () => void;
  onExit: () => void;
}

let latest: number[] | undefined;  // the colours of the last map

export function Game({ round: r, auto, goal, onPick, onNext, onExit }: Props) {
  const asked = placeOf(r);
  const event = happening(target(r));
  const [aside, setAside] = useState({ at: -1, id: '' });  // the question where a place that is no answer was tapped
  const [colours] = useState(() => recolour(latest));  // the same for as long as this map is played on
  useEffect(() => { latest = colours; }, [colours]);
  const map = mapOf(r);
  const outcome = r.phase === 'done' ? r.outcomes[r.index] : undefined;
  const won = cleared(r);
  const lastWrong = r.wrong[r.wrong.length - 1];

  const active = useMemo(() => {
    if (r.phase === 'retry') return new Set(r.hint);
    if (map === 'us') return new Set(states.map((s) => s.id));
    return new Set(countries.filter((c) => map === 'world' ? r.regions.includes(c.region) : c.region === map).map((c) => c.id));
  }, [map, r.phase, r.hint, r.regions]);

  const before = useMemo(() => answered(r), [r]);
  const marks = useMemo(() => {
    const m: Record<string, Mark> = {};
    for (const [id, o] of Object.entries(before)) if (active.has(id)) m[id] = `was-${o}`;
    if (lastWrong) m[lastWrong] = 'bad';
    if (outcome) m[asked] = outcome === 'missed' ? 'reveal' : 'ok';
    if (won) for (const id of active) m[id] = 'ok';  // the whole map green, on every level
    return m;
  }, [before, active, lastWrong, outcome, asked, won]);

  const tap = (ids: string[]) => {
    if (r.phase === 'done') return;
    // Be generous: if the right country is under the finger, it counts
    const pick = ids.includes(asked) ? asked : ids[0];
    if (pick && foundAlready(r, pick)) setAside({ at: r.index, id: pick });
    else if (pick) onPick(pick);
  };

  // The hard level gives no extra help: it does not name the wrong pick
  const named = r.level === 'easy' ? lastWrong : undefined;
  const labels = useMemo(
    () => (outcome === 'missed' || (outcome && event) ? [asked, ...(named ? [named] : [])] : r.phase === 'retry' && named ? [named] : []),
    [outcome, asked, named, r.phase, event],
  );
  const wrongName = lastWrong ? countryName(lastWrong) : '';
  const told = event && <> {outcome === 'missed' ? t.rightAnswer(countryName(asked)) : `${countryName(asked)}.`} {event.more[t.lang]}</>;
  return (
    <main className={`game ${event ? 'tale' : ''}`}>
      <RoundHeader round={r} label={event ? t.inYear(event.year, event.about) : r.special ? t.states : t.findOnMap} title={event ? event.what[t.lang] : countryName(asked)} goal={goal} onExit={onExit} />
      <MapView colours={colours} blank={r.level === 'brutal'} greenland={!r.special && r.phase !== 'retry' && r.regions.includes(GREENLAND.region) && (map === 'world' || map === GREENLAND.region)} onAside={(id) => setAside({ at: r.index, id })} map={map} active={active} marks={marks} labels={labels} focus={outcome === 'missed' ? asked : null} resetKey={r.index} done={r.phase === 'done'} onTap={tap} />
      <footer className={`is-${outcome ?? r.phase}`} aria-live="polite">
        {r.phase === 'ask' && <p>{aside.at === r.index && t.notAsked[aside.id] ? t.notAsked[aside.id] : aside.at === r.index && foundAlready(r, aside.id) ? t.foundAlready(countryName(aside.id)) : aside.at === r.index && !r.special && isArea(aside.id) ? t.areaTapped(areaName(aside.id)) : event ? t.askWhere : r.special ? t.askState(hasMouse()) : t.askHelp(hasMouse())}</p>}
        {r.phase === 'retry' && <p><strong>{t.thatIs(wrongName)}</strong> {lastWrong && (r.special === 'states' ? t.stateClue : t.clue)(clue(lastWrong, asked))}</p>}
        {outcome === 'first' && !won && <p><strong>{t.correct}</strong>{told}</p>}
        {outcome === 'second' && <p><strong>{t.correctSecond}</strong>{told}</p>}
        {outcome === 'missed' && <p><strong>{named ? t.thatIs(wrongName) : t.wrong}</strong>{told || ` ${t.shownInGreen(countryName(asked))}`}</p>}
        {won ? <AllRight round={r} onNext={onNext} onExit={onExit} /> : outcome && <NextButton round={r} auto={auto} onNext={onNext} />}
      </footer>
    </main>
  );
}
