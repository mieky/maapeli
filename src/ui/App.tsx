import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { freeRound, isMixed, levelOf, mainRound, ROUND, roundOf } from '../engine/choose';
import { occasionOf } from '../engine/fanfare';
import { goalOf, goalRound, nearest } from '../engine/goals';
import { countCountries, together } from '../engine/progress';
import { answer, cleared, isFinished, next, onMap, startWith, stop, streak, strengthen, unsure, type Round } from '../engine/round';
import { codeInLink, openCount, specialLevel, specialsInSight, type SpecialId } from '../engine/specials';
import { brutalOpen, medalCount, trophies, valueOf, type Trophy } from '../engine/trophies';
import { keepUnfinished, takeUnfinished } from '../engine/unfinished';
import { allOpen, openAll, toNext } from '../engine/welcome';
import { changeLang, t } from '../i18n';
import { moveAway } from '../move';
import { useBack } from './back';
import { Credits } from './Credits';
import { Game } from './Game';
import { Home } from './Home';
import { ProgressView } from './ProgressView';
import { Quiz } from './Quiz';
import { Result } from './Result';
import { playCorrect, playFanfare, playHint, playMastered, playTap, playWrong, setSoundEnabled, soundEnabled, soundTaps } from './sound';
import { SpecialOpened } from './Specials';
import { SpecialsPage } from './SpecialsPage';
import { LevelOpened, NearTrophy, NewTrophies, specialOf, Trophies } from './Trophies';
import { applyUpdate, useUpdateReady } from './update';
import { usePlayer } from './usePlayer';

/** The result page follows with a fanfare of its own, so the last answer gets only its chime, never two tunes in a row. */
const last = (r: Round) => !r.endless && r.index + 1 >= r.questions.length;

/** The pages, the round being played and its sounds. What is asked is decided in engine/choose, and what the player has is in usePlayer. */
export function App() {
  const [left] = useState(takeUnfinished);  // in the middle of a round when the page was loaded again
  const player = usePlayer(left);
  const { settings, change, progress, everything, stats, earned, shown, keepShown, parts, won, opened, openGames } = player;
  const [round, setRound] = useState<Round | null>(left?.round ?? null);
  const [free, setFree] = useState(left?.free ?? false);  // the round is of free play, and so is the next one
  const [page, setPage] = useState<'home' | 'progress' | 'trophies' | 'specials' | 'credits'>('home');
  // What was not on the home page before the round is told about after it
  const [had, setHad] = useState(parts);
  const news = parts.filter((x) => !had.includes(x));
  const openPage = (to: typeof page) => { setHad(parts); setPage(to); };
  // Arrived with a link that has a code: shows on the page of special games what it opened
  const [byLink, setByLink] = useState<{ opened: SpecialId[] | null } | null>(null);
  const goHome = () => { setByLink(null); setPage('home'); };
  const [, redraw] = useState(0);
  const [sound, setSound] = useState(soundEnabled);
  const known = useMemo(() => together(progress, openGames), [progress, shown.parts]);

  // Every page opens from its top, not from where the previous one was scrolled to
  const view = !round ? page : isFinished(round) ? 'result' : 'game';
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [view]);  // braces: in Chromium scrollTo returns a promise, which React would call as a clean-up
  useEffect(() => keepUnfinished(round && { round, free, won, opened }), [round, free, won, opened]);
  useEffect(soundTaps, []);
  useBack(!round && page !== 'home', goHome);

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

  /** Returns what a code opened that was not open yet; null when it is no code. */
  const openWithCode = (code: string): SpecialId[] | null => {
    const fresh = player.openWith(code);
    if (fresh && fresh.length > 0) playFanfare('open');
    return fresh;
  };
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

  const begin = (r: Round, ofFreePlay = false) => { player.begin(); setHad(parts); setPage('home'); setFree(ofFreePlay); setRound(startWith(r, player.seen)); };
  const play = (before?: Round) => begin(mainRound(player, before));
  const playFree = (before?: Round) => begin(freeRound(player, before), true);
  const playSpecial = (x: SpecialId) => begin(roundOf(x, player));
  /** A round towards a medal. The player's own choices stay as they are. */
  const aim = (x: Trophy) => {
    const game = specialOf(x);
    if (game) { playSpecial(game); return; }
    const goal = goalOf(x, everything, stats, earned);
    if (goal) begin(goalRound(goal, progress, levelOf(player)));
  };
  const playAgain = (r: Round) => {
    if (r.special) playSpecial(r.special);
    else if (r.mix && r.small) playSpecial('small');
    else (free ? playFree : play)(r);
  };

  const pick = (id: string) => {
    if (!round) return;
    const r = answer(round, id);
    // Sounds must start directly from the tap handler on iOS
    if (r.phase === 'retry') playHint();
    if (r.phase !== 'done') { setRound(r); return; }
    const { round: told, mastered } = player.learn(r);
    const clear = cleared(r);
    if (clear) playFanfare(clear === 'all' ? 'flawlessLong' : 'flawless');
    else if (r.outcomes[r.index] === 'missed') playWrong();
    else if (mastered && !last(r)) playMastered();
    else playCorrect(streak(r));
    setRound(told);
  };
  const finish = (r: Round) => {
    const { won: medals, game } = player.finish(r);
    const more = Boolean(game) || opened.length > 0;
    // Stopped right at what was just celebrated: once is enough, unless there is something more
    if (!(round && cleared(round)) || medals.length > 0 || more) playFanfare(occasionOf(r.outcomes, medals, more));
    setRound(r);
  };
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
  const goalText = (r: Round) => {
    const x = r.goal && trophies.find((y) => y.id === r.goal?.trophy);
    if (!r.goal || !x) return undefined;
    const left = goalOf(x, everything, stats, earned)?.left ?? 1;
    const { tier } = r.goal;
    return (earned[x.id] ?? 0) >= tier ? { tier, left: 0, text: t.goalReached(tier) } : { tier, left, text: t.goalShort(tier, left) };
  };

  if (round && isFinished(round)) {
    const near = round.special || !parts.includes('trophies') ? null : nearest(everything, stats, earned, round, openGames);
    const newGame = openGames.find((m) => !had.includes(m));
    return (
      <Result
        round={round}
        news={news}
        next={toNext(shown)}
        newGame={newGame && { mode: newGame, onPlay: () => play() }}
        won={opened.length + won.length > 0 && <NewTrophies ids={won} earned={earned} valueIn={(x) => valueOf(x, everything, stats, earned)} onAim={aim} opened={opened.map((o) => (o === 'brutal' ? <LevelOpened key={o} /> : <SpecialOpened key={o} id={o} onPlay={() => playSpecial(o)} />))} />}
        near={near && <NearTrophy goal={near} onAim={aim} />}
        onAgain={() => playAgain(round)}
        onHome={() => setRound(null)}
      />
    );
  }
  if (round) {
    const Play = round.mode === 'find' && (!round.special || onMap(round.special)) ? Game : Quiz;
    return <Play auto={settings.auto !== false} round={round} goal={goalText(round)} onPick={pick} onNext={advance} onExit={exit} />;
  }

  const specialsNear = specialsInSight(everything, stats, earned);
  if (page === 'credits') return <Credits onBack={goHome} />;
  if (page === 'trophies') {
    return <Trophies progress={everything} stats={stats} earned={earned} specialsNear={specialsNear} onCode={(code) => { const ids = openWithCode(code); if (ids) { setByLink({ opened: ids }); setPage('specials'); } return ids; }} onAim={aim} onBack={goHome} />;
  }
  if (page === 'specials') {
    return <SpecialsPage level={parts.includes('choices') ? specialLevel(settings.level) : undefined} onLevel={(level) => change({ ...settings, level })} progress={everything} stats={stats} earned={earned} onPlay={playSpecial} onCode={openWithCode} byLink={byLink} onBack={goHome} />;
  }
  if (page === 'progress') {
    return <ProgressView open={openGames} progress={progress} onBack={goHome} unsureIn={(games, where) => unsure(progress, games, where).length}
      onStrengthen={(games, where) => begin(strengthen(unsure(progress, games, where).slice(0, ROUND).map((q) => ({ ...q, level: levelOf(player) }))))} />;
  }
  return (
    <Home
      parts={parts}
      news={news}
      next={toNext(shown)}
      onOpenAll={allOpen(shown) ? undefined : () => { if (window.confirm(t.confirmOpenAll)) { setHad([]); keepShown(openAll(shown)); } }}
      settings={{ ...settings, mixed: isMixed(player) }}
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
      specialsOpen={openCount(earned)}
      onSpecials={specialsNear ? () => openPage('specials') : undefined}
      onLang={(to) => { changeLang(to); redraw((n) => n + 1); }}
      sound={sound}
      onSound={() => { setSoundEnabled(!sound); setSound(!sound); if (!sound) playTap(); }}
    />
  );
}
