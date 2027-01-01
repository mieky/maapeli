import { useState } from 'react';
import { regions } from '../data';
import { fromQuestions, type Outcome, type Round } from '../engine/round';
import { trophies, type Tier } from '../engine/trophies';
import { t } from '../i18n';
import { Result } from './Result';
import { playFanfare, playRoundEnd, playTrophy } from './sound';
import { SpecialOpened } from './Specials';
import { LevelOpened, NewTrophies } from './Trophies';

interface Scene { name: string; ids: string[]; tier: Tier; outcomes: Outcome[]; opened?: 'states' | 'hello' | 'flags'; sound: () => void }

const MIXED: Outcome[] = ['first', 'first', 'missed', 'first', 'first'];
const PERFECT: Outcome[] = MIXED.map(() => 'first');
const HARD: Outcome[] = ['first', 'missed', 'second', 'missed', 'first'];
const SCENES: Scene[] = [
  { name: t.tiers[1]!, ids: ['find.europe'], tier: 1, outcomes: MIXED, sound: playTrophy },
  { name: t.tiers[2]!, ids: ['flags.africa'], tier: 2, outcomes: MIXED, sound: playTrophy },
  { name: t.tiers[3]!, ids: ['perfect'], tier: 3, outcomes: PERFECT, sound: playTrophy },
  { name: t.newTrophies, ids: ['find.asia', 'landmarks.oceania', 'rounds', 'bestStreak'], tier: 1, outcomes: MIXED, sound: playTrophy },
  { name: t.masters.flags, ids: ['flags.oceania', 'flags.all'], tier: 3, outcomes: PERFECT, sound: playTrophy },
  { name: t.tiers[4]!, ids: ['platinum'], tier: 4, outcomes: PERFECT, sound: playTrophy },
  { name: t.brutalOpened(t.modes.flags), ids: ['known'], tier: 2, outcomes: MIXED, opened: 'flags', sound: playTrophy },
  { name: t.specialOpened(t.states), ids: ['find.north-america'], tier: 2, outcomes: MIXED, opened: 'states', sound: playTrophy },
  { name: t.verdicts.flawless, ids: [], tier: 0, outcomes: PERFECT, sound: playFanfare },
  { name: t.verdicts.great, ids: [], tier: 0, outcomes: MIXED, sound: playRoundEnd },
  { name: t.worthPractising, ids: [], tier: 0, outcomes: HARD, sound: playRoundEnd },
  { name: `${t.worthPractising} + ${t.newSpecial.toLowerCase()}`, ids: ['landmarks.europe'], tier: 2, outcomes: HARD, opened: 'hello', sound: playTrophy },
];

const played = (outcomes: Outcome[]): Round => ({
  ...fromQuestions({ mode: 'flags', level: 'hard', regions }, ['FI', 'SE', 'HR', 'JP', 'BR']), outcomes, index: outcomes.length, phase: 'done',
});

/** Opened with ?testmode: shows the result pages with their sounds. Made-up results; reads and saves nothing. */
export function TestMode() {
  const [scene, setScene] = useState<Scene | null>(null);
  const [run, setRun] = useState(0);
  const show = (s: Scene) => { s.sound(); setScene(s); setRun((n) => n + 1); window.scrollTo(0, 0); };
  if (scene) {
    return (
      <Result
        key={run} news={[]} round={played(scene.outcomes)}
        won={scene.ids.length > 0 && <NewTrophies opened={scene.opened ? [scene.opened === 'flags' ? <LevelOpened key="o" mode="flags" /> : <SpecialOpened key="o" id={scene.opened} onPlay={() => show(scene)} />] : []} ids={scene.ids} earned={Object.fromEntries(trophies.map((x) => [x.id, x.kind === 'platinum' ? scene.tier : Math.min(scene.tier, 3) as Tier]))} valueIn={(x) => x.goals[Math.min(scene.tier, x.goals.length) - 1] ?? 0} />}
        onAgain={() => show(scene)} onPractise={() => show(scene)} onHome={() => setScene(null)}
      />
    );
  }
  return (
    <main className="home result">
      <h1>testmode</h1>
      <div className="stack">
        {SCENES.map((s) => <button key={s.name} className="secondary" onClick={() => show(s)}>{s.name}</button>)}
        <button className="primary" onClick={() => location.assign(import.meta.env.BASE_URL)}>{t.gameName}</button>
      </div>
    </main>
  );
}
