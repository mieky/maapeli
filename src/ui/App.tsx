import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { regions, type RegionId } from '../data';
import { modes, type Mode } from '../data/modes';
import { AGAIN, reach, cleared, answer, surprise, isFinished, next, startRound, startWith, stop, streak, strengthen, target, unsure, type Outcome, type Round, type Settings, onMap } from '../engine/round';
import { loadSettings, saveSettings } from '../engine/settings';
import { countCountries, loadAll, record, saveProgress, statusOf, together } from '../engine/progress';
import { loadSeen, nowSeen, saveSeen } from '../engine/seen';
import { award, brutalOpen, finishRound, loadEarned, loadStats, medalCount, raised, saveTrophies, trophies, valueOf, type Everything, type Stats, type Trophy } from '../engine/trophies';
import { occasionOf } from '../engine/fanfare';
import { goalOf, goalRound, nearest } from '../engine/goals';
import { codeInLink, isOpen, loadSpecials, openedWith, saveSpecial, SPECIAL_ROUND, specialLevel, specialRound, specials, specialsInSight, withOpened, type SpecialId } from '../engine/specials';
import { canMix, allOpen, bringIn, countRight, FAMILIAR, loadShown, newest, openAll, saveShown, taste, toNext, type Part, type Shown } from '../engine/welcome';
import { changeLang, t } from '../i18n';
import { keepUnfinished, takeUnfinished } from '../engine/unfinished';
import { useBack } from './back';
import { Credits } from './Credits';
import { Game } from './Game';
import { Home } from './Home';
import { Quiz } from './Quiz';
import { ProgressView } from './ProgressView';
import { Result } from './Result';
import { playCorrect, playFanfare, playHint, playMastered, playTap, playWrong, setSoundEnabled, soundEnabled, soundsOnTouch } from './sound';
import { SpecialOpened } from './Specials';
import { SpecialsPage } from './SpecialsPage';
import { LevelOpened, NearTrophy, NewTrophies, Trophies } from './Trophies';
import { moveAway } from '../move';
import { applyUpdate, useUpdateReady } from './update';

/** Countries on a round of the main path, and before all the games are open. */
const ROUND = 10;
const FIRST_ROUNDS = 5;

/** The result page follows with a fanfare of its own, so the last answer gets only its chime, never two tunes in a row. */
const last = (r: Round) => !r.endless && r.index + 1 >= r.questions.length;
const isSpecial = (x: 'brutal' | SpecialId): x is SpecialId => (specials as string[]).includes(x);

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [left] = useState(takeUnfinished);  // in the middle of a round when the page was loaded again
  const [round, setRound] = useState<Round | null>(left?.round ?? null);
  const [free, setFree] = useState(left?.free ?? false);  // the round is of free play, and so is the next one
  const [progress, setProgress] = useState(loadAll);
  const [stats, setStats] = useState(loadStats);
  // Knowledge from before trophies existed counts too
  const [special, setSpecial] = useState(loadSpecials);
  const everything = useMemo((): Everything => ({ ...progress, ...special }), [progress, special]);
  const [earned, setEarned] = useState(() => award(loadEarned(), everything, stats));
  const [won, setWon] = useState<string[]>(left?.won ?? []);  // trophies raised during this round
  const [opened, setOpened] = useState((left?.opened ?? []) as ('brutal' | SpecialId)[]);  // opened during this round: the brutal level, or a special game
  const [page, setPage] = useState<'home' | 'progress' | 'trophies' | 'specials' | 'credits'>('home');
  // The home page grows as the player gets going. What was not there before the round is told about after it
  const [shown, setShown] = useState(() => loadShown(progress, earned, settings));
  const keepShown = (x: Shown) => { setShown(x); saveShown(x); };
  const openGames = modes.filter((m) => shown.parts.includes(m));
  const known = useMemo(() => together(progress, modes.filter((m) => shown.parts.includes(m))), [progress, shown.parts]);
  // A special game opened by a code or a medal is on the trophies page
  const parts: Part[] = !shown.parts.includes('trophies') && specials.some((x) => isOpen(x, earned)) ? [...shown.parts, 'trophies'] : shown.parts;
  const [had, setHad] = useState(parts);
  const news = parts.filter((x) => !had.includes(x));
  const openPage = (to: typeof page) => { setHad(parts); setPage(to); };
  // Every page opens from its top, not from where the previous one was scrolled to
  const view = !round ? page : isFinished(round) ? 'result' : 'game';
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [view]);  // braces: in Chromium scrollTo returns a promise, which React would call as a clean-up
  const [seen, setSeen] = useState(() => loadSeen(progress.landmarks));
  const [, redraw] = useState(0);
  const [sound, setSound] = useState(soundEnabled);

  useEffect(() => keepUnfinished(round && { round, free, won, opened }), [round, free, won, opened]);

  // Apply a downloaded app update only on the home screen, never mid-round
  const updateReady = useUpdateReady();
  useEffect(() => { if (updateReady && !round) applyUpdate(); }, [updateReady, round]);
  // The same goes for moving to the game's new address
  useEffect(() => {
    if (round) return;
    let here = true;
    void moveAway(() => here);
    return () => { here = false; };
  }, [round]);

  useEffect(() => {
    let heard: Element | null = null;  // already sounded when the finger came down
    // The sound button answers for itself: silence when turned off, a tap when turned on
    const buttonOf = (e: Event) => { const b = (e.target as Element).closest('button'); return b && !b.disabled && !b.closest('.sound') ? b : null; };
    const onDown = (e: PointerEvent) => {
      heard = null;
      const button = buttonOf(e);
      if (!button || !e.isPrimary || e.button !== 0 || !soundsOnTouch(button)) return;
      heard = button;
      playTap(button);
    };
    const onClick = (e: MouseEvent) => {
      const button = buttonOf(e);
      if (button && button !== heard) playTap(button);
      heard = null;
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('click', onClick, true);
    return () => { document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('click', onClick, true); };
  }, []);

  const begin = (r: Round) => { setWon([]); setOpened([]); setHad(parts); saveShown(shown); setPage('home'); setFree(false); setRound(startWith(r, seen)); };
  /** Saves the new numbers and returns everything won during this round so far. */
  const updateTrophies = (p: Everything, s: Stats): string[] => {
    const now = award(earned, p, s);
    const all = [...new Set([...won, ...raised(earned, now)])];
    const fresh = [...(!brutalOpen(earned) && brutalOpen(now) ? ['brutal' as const] : []), ...specials.filter((x) => !isOpen(x, earned) && isOpen(x, now))];
    if (fresh.length > 0) setOpened((o) => [...o, ...fresh]);
    setStats(s);
    setEarned(now);
    setWon(all);
    saveTrophies(s, now);
    return all;
  };
  /** Returns what a code opened that was not open yet; null when it is no code. */
  const openWithCode = (code: string): SpecialId[] | null => {
    const ids = openedWith(code);
    const fresh = ids?.filter((x) => !isOpen(x, earned)) ?? null;
    if (fresh && fresh.length > 0) {
      const now = withOpened(earned, fresh);
      setEarned(now);
      saveTrophies(stats, now);
      playFanfare('open');
    }
    return fresh;
  };
  // Arrived with a link that has a code: shows on the page of special games what it opened
  const [byLink, setByLink] = useState<{ opened: SpecialId[] | null } | null>(null);
  const fromLink = useRef(() => {});
  fromLink.current = () => {
    const code = codeInLink(location.hash);
    if (code === null) return;
    history.replaceState(null, '', location.pathname + location.search);
    setByLink({ opened: openWithCode(code) });
    setRound(null);
    setPage('specials');
  };
  useEffect(() => {
    const go = () => fromLink.current();
    go();
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  const finish = (r: Round) => {
    // Special games have trophies of their own but do not count as rounds played
    const after = r.special ? stats : finishRound(stats, r);
    const all = r.special ? won : updateTrophies(everything, after);
    const more = bringIn({ ...shown, parts }, award(earned, everything, after));
    keepShown(more);
    // Ready to be tried right away
    const game = modes.find((m) => more.parts.includes(m) && !parts.includes(m));
    if (game) change({ ...settings, mode: game, mixed: false });
    const best = award(earned, everything, after);
    // Stopped right at what was just celebrated: once is enough, unless there is something more
    if (!(round && cleared(round)) || all.length > 0 || game || opened.length > 0) playFanfare(occasionOf(r.outcomes, all.map((id) => ({ id, tier: best[id] ?? 0 })), Boolean(game) || opened.length > 0));
    setRound(r);
  };

  const pick = (id: string) => {
    if (!round) return;
    let r = answer(round, id);
    // Sounds must start directly from the tap handler on iOS
    if (r.phase === 'retry') playHint();
    if (r.phase === 'done' && r.special) {
      const id = target(r);
      const outcome = r.outcomes[r.index] as Outcome;
      const old = special[r.special!];
      r = { ...r, fresh: !old[id]?.streak };
      const p = record(old, id, outcome, Date.now(), r.level);
      if (outcome === 'missed') playWrong();
      else if (!last(r) && statusOf(old, id) === 'learning' && statusOf(p, id) === 'known') playMastered();
      else playCorrect(streak(r));
      setSpecial({ ...special, [r.special!]: p });
      saveSpecial(r.special!, p);
      updateTrophies({ ...everything, [r.special!]: p }, stats);
    } else if (r.phase === 'done') {
      const id = target(r);
      const outcome = r.outcomes[r.index] as Outcome;
      const newLandmark = r.landmark !== '' && !seen.includes(r.landmark);
      r = { ...r, fresh: r.landmark ? newLandmark : !progress[r.mode][id]?.streak };
      if (r.landmark) { const now = nowSeen(seen, r.landmark); setSeen(now); saveSeen(now); r = { ...r, seen: now }; }
      // Saved after every answer, so quitting mid-round loses nothing
      const old = progress[r.mode];
      const p = record(old, id, outcome, Date.now(), r.level);
      const mastered = statusOf(old, id) === 'learning' && statusOf(p, id) === 'known';
      const clear = cleared(r);
      if (clear) playFanfare(clear === 'all' ? 'flawlessLong' : 'flawless');
      else if (outcome === 'missed') playWrong();
      else if (mastered && !last(r)) playMastered();
      else playCorrect(streak(r));
      const all = { ...progress, [r.mode]: p };
      setProgress(all);
      updateTrophies({ ...everything, ...all }, { ...stats, bestStreak: Math.max(stats.bestStreak, streak(r)), comebacks: stats.comebacks + (mastered ? 1 : 0), brutal: stats.brutal + (r.level === 'brutal' && outcome === 'first' ? 1 : 0) });
      saveProgress(r.mode, p);
      if (outcome !== 'missed') keepShown(countRight(shown, r.mode));
    }
    setRound(r);
  };
  const change = (s: Settings) => { setSettings(s); saveSettings(s); };
  const level = settings.level === 'brutal' && !brutalOpen(earned) ? 'hard' : settings.level;
  /** A round towards a medal. The player's own choices stay as they are. */
  const aim = (x: Trophy) => {
    if (x.kind === 'special') { playSpecial(x.special); return; }
    const goal = goalOf(x, everything, stats, earned);
    if (goal) begin(goalRound(goal, progress, level));
  };
  const goalText = (r: Round) => {
    const x = r.goal && trophies.find((y) => y.id === r.goal?.trophy);
    if (!r.goal || !x) return undefined;
    const left = goalOf(x, everything, stats, earned)?.left ?? 1;
    const { tier } = r.goal;
    return (earned[x.id] ?? 0) >= tier ? { tier, left: 0, text: t.goalReached(tier) } : { tier, left, text: t.goalShort(tier, left) };
  };
  /** What went wrong in the round before comes first in a new one, but does not fill it. */
  const missedIn = (before?: Round) => before?.questions.flatMap((id, i) => (before.outcomes[i] === 'first' ? [] : [before.mix?.[i] ?? { id, mode: before.mode, level: before.level }])) ?? [];
  const playOne = (mode: Mode, where: RegionId[], length: number, before?: Round) => {
    const again = missedIn(before).filter((x) => x.mode === mode).slice(0, Math.ceil((length || 15) * AGAIN)).map((x) => x.id);
    // At first, countries that most know: a beginning should feel like one can do this
    const familiar = !allOpen(shown) && level === 'easy' ? [...FAMILIAR].filter((id) => !progress[mode][id]) : [];
    const first = new Set([...again, ...familiar]);
    begin(startRound({ mode, regions: where, level, length }, progress[mode], Math.random, first.size > 0 ? first : undefined));
  };
  /** The main path: the game chooses everything but the level. Until all the games are open, the newest one. */
  const play = (before?: Round) => {
    const game = newest(shown);
    if (!game) begin(taste());
    else if (!parts.includes('mix')) playOne(game, reach(progress), FIRST_ROUNDS, before);
    else begin(surprise(progress, () => level, ROUND, regions, Math.random, false, missedIn(before), reach(progress)));
  };
  /** Free play: a round with the player's own choices. */
  const freeMix = canMix(parts) && settings.mixed === true;
  const playFree = (before?: Round) => {
    if (freeMix) begin(surprise(progress, () => level, settings.length, settings.regions, Math.random, false, missedIn(before)));
    else playOne(settings.mode, settings.regions, settings.length, before);
    setFree(true);
  };
  const playSpecial = (x: SpecialId) => {
    if (x !== 'small') begin(specialRound(x, special[x], settings.level));
    else begin(surprise(progress, () => specialLevel(settings.level), SPECIAL_ROUND, regions, Math.random, true));
  };
  const specialsNear = specialsInSight(everything, stats, earned);
  const advance = () => {
    if (!round) return;
    const r = next(round);
    if (isFinished(r)) finish(r);
    else setRound(r);
  };
  const exit = () => {
    // Every answer is saved already: the result shows what they brought. The very first round is begun again
    if (round && round.outcomes.length > 0 && !round.taste) finish(stop(round));
    else setRound(null);
  };
  useBack(!round && page !== 'home', () => { setByLink(null); setPage('home'); });

  if (!round && page === 'credits') return <Credits onBack={() => setPage('home')} />;
  if (!round && page === 'trophies') {
    return <Trophies progress={everything} stats={stats} earned={earned} onSpecials={specialsNear ? () => setPage('specials') : undefined} onCode={(code) => { const opened = openWithCode(code); if (opened) { setByLink({ opened }); setPage('specials'); } return opened; }} onAim={aim} onBack={() => setPage('home')} />;
  }
  if (!round && page === 'specials') {
    return <SpecialsPage level={parts.includes('choices') ? specialLevel(settings.level) : undefined} onLevel={(level) => change({ ...settings, level })} progress={everything} stats={stats} earned={earned} onPlay={playSpecial} onCode={openWithCode} byLink={byLink} onBack={() => { setByLink(null); setPage('home'); }} />;
  }
  if (!round && page === 'progress') {
    return <ProgressView open={openGames} progress={progress} onBack={() => setPage('home')} unsureIn={(games, where) => unsure(progress, games, where).length}
      onStrengthen={(games, where) => begin(strengthen(unsure(progress, games, where).slice(0, ROUND).map((q) => ({ ...q, level }))))} />;
  }
  if (!round) {
    return (
      <Home
        parts={parts}
        news={news}
        next={toNext(shown)}
        onOpenAll={allOpen(shown) ? undefined : () => { if (window.confirm(t.confirmOpenAll)) { setHad([]); keepShown(openAll(shown)); } }}
        settings={{ ...settings, mixed: freeMix }}
        onChange={change}
        onPlay={() => play()}
        onStart={() => playFree()}
        brutal={brutalOpen(earned)}
        progress={known}
        known={countCountries(known, 'find', 'known')}
        onProgress={() => openPage('progress')}
        medals={medalCount(earned)}
        onCredits={() => openPage('credits')}
        onTrophies={() => openPage('trophies')}
        specialsOpen={specials.filter((x) => isOpen(x, earned)).length}
        onSpecials={specialsNear ? () => openPage('specials') : undefined}
        onLang={(to) => { changeLang(to); redraw((n) => n + 1); }}
        sound={sound}
        onSound={() => { setSoundEnabled(!sound); setSound(!sound); if (!sound) playTap(); }}
      />
    );
  }
  if (isFinished(round)) {
    const near = round.special || !parts.includes('trophies') ? null : nearest(everything, stats, earned, round, openGames);
    const newGame = openGames.find((m) => !had.includes(m));
    return (
      <Result
        round={round}
        news={news}
        next={toNext(shown)}
        newGame={newGame && { mode: newGame, onPlay: () => play() }}
        won={opened.length + won.length > 0 && <NewTrophies ids={won} earned={earned} valueIn={(x) => valueOf(x, everything, stats, earned)} onAim={aim} opened={opened.map((o) => (isSpecial(o) ? <SpecialOpened key={o} id={o} onPlay={() => playSpecial(o)} /> : <LevelOpened key={o} />))} />}
        near={near && <NearTrophy goal={near} onAim={aim} />}
        onAgain={round.special ? () => playSpecial(round.special!) : round.mix && round.small ? () => playSpecial('small') : () => (free ? playFree(round) : play(round))}
        onHome={() => setRound(null)}
      />
    );
  }
  const Play = round.mode === 'find' && (!round.special || onMap(round.special)) ? Game : Quiz;
  return <Play auto={settings.auto !== false} round={round} goal={goalText(round)} onPick={pick} onNext={advance} onExit={exit} />;
}
