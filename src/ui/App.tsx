import { useEffect, useState } from 'react';
import { country } from '../data';
import type { Mode } from '../data/modes';
import { answer, fromQuestions, ENDLESS, isFinished, next, startRound, stop, streak, target, type Outcome, type Round, type Settings } from '../engine/round';
import { loadSettings, saveSettings } from '../engine/settings';
import { countCountries, difficult, loadAll, record, saveProgress, statusOf } from '../engine/progress';
import { shuffle } from '../engine/shuffle';
import { t } from '../i18n';
import { Game } from './Game';
import { Home } from './Home';
import { Quiz } from './Quiz';
import { ProgressView } from './ProgressView';
import { Result } from './Result';
import { playCorrect, playFanfare, playHint, playMastered, playRoundEnd, playTap, playWrong, setSoundEnabled, soundEnabled } from './sound';
import { applyUpdate, useUpdateReady } from './update';

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [round, setRound] = useState<Round | null>(null);
  const [progress, setProgress] = useState(loadAll);
  const [showProgress, setShowProgress] = useState(false);
  const [sound, setSound] = useState(soundEnabled);

  // Apply a downloaded app update only on the home screen, never mid-round
  const updateReady = useUpdateReady();
  useEffect(() => { if (updateReady && !round) applyUpdate(); }, [updateReady, round]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('button')) playTap();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const pick = (id: string) => {
    if (!round) return;
    const r = answer(round, id);
    // Sounds must start directly from the tap handler on iOS
    if (r.phase === 'retry') playHint();
    if (r.phase === 'done') {
      const id = target(r);
      const outcome = r.outcomes[r.index] as Outcome;
      // Saved after every answer, so quitting mid-round loses nothing
      const old = progress[r.mode];
      const p = record(old, id, outcome);
      if (outcome === 'missed') playWrong();
      else if (statusOf(old, id) === 'learning' && statusOf(p, id) === 'known') playMastered();
      else playCorrect(streak(r));
      setProgress({ ...progress, [r.mode]: p });
      saveProgress(r.mode, p);
    }
    setRound(r);
  };
  const change = (s: Settings) => { setSettings(s); saveSettings(s); };
  const practise = (mode: Mode, ids: string[]) => {
    if (ids.length === 0) return;
    const regions = [...new Set(ids.map((id) => country(id).region))];
    setShowProgress(false);
    setRound(fromQuestions({ mode, regions, level: settings.level }, shuffle(ids)));
  };
  const hardOnes = difficult(progress[settings.mode]);
  const practiseHardOnes = () => practise(settings.mode, hardOnes.slice(0, settings.length === ENDLESS ? 20 : settings.length));
  const advance = () => {
    if (!round) return;
    const r = next(round);
    if (isFinished(r)) (r.outcomes.every((o) => o === 'first') ? playFanfare : playRoundEnd)();
    setRound(r);
  };
  const exit = () => {
    if (round?.endless && round.outcomes.length > 0) {
      playRoundEnd();
      setRound(stop(round));
      return;
    }
    if (round && round.outcomes.length > 0 && !window.confirm(t.confirmQuit)) return;
    setRound(null);
  };

  if (!round && showProgress) {
    return <ProgressView mode={settings.mode} onMode={(mode) => change({ ...settings, mode })} progress={progress[settings.mode]} onBack={() => setShowProgress(false)} onPractise={practiseHardOnes} />;
  }
  if (!round) {
    return (
      <Home
        settings={settings}
        onChange={change}
        onStart={() => setRound(startRound(settings))}
        known={countCountries(progress[settings.mode], settings.mode, 'known')}
        difficult={hardOnes.length}
        onDifficult={practiseHardOnes}
        onProgress={() => setShowProgress(true)}
        sound={sound}
        onSound={() => { setSoundEnabled(!sound); setSound(!sound); if (!sound) playCorrect(1); }}
      />
    );
  }
  if (isFinished(round)) {
    return (
      <Result
        round={round}
        onAgain={() => setRound(startRound(settings))}
        onPractise={(ids) => practise(round.mode, ids)}
        onHome={() => setRound(null)}
      />
    );
  }
  const Play = round.mode === 'find' ? Game : Quiz;
  return <Play round={round} onPick={pick} onNext={advance} onExit={exit} />;
}
