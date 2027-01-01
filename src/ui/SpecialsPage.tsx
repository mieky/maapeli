import { useState } from 'react';
import { isOpen, specials, type SpecialId } from '../engine/specials';
import { nextMedal, trophies, valueOf, type Earned, type Everything, type Stats, type Trophy } from '../engine/trophies';
import { t } from '../i18n';
import { Who } from './Players';
import { GiveCode, Specials } from './Specials';
import { Sign } from './Sign';
import { Switch } from './Switch';
import { Coin, TrophySheet } from './Trophies';

/** The medal of each special game. That of the small countries is older than the special games. */
const MEDAL_OF = Object.fromEntries(specials.map((x) => [x, trophies.find((y) => y.id === (x === 'small' ? 'small' : `special.${x}`))!])) as Record<SpecialId, Trophy>;

interface Props { /** The same one as on the home page, which has it from early on. */ level: 'easy' | 'hard' | undefined; onLevel: (x: 'easy' | 'hard') => void; progress: Everything; stats: Stats; earned: Earned; onPlay: (x: SpecialId) => void; onCode: (code: string) => SpecialId[] | null; byLink: { opened: SpecialId[] | null } | null; onBack: () => void }

/** The special games with their medals: everything about them in one place. */
export function SpecialsPage({ level, onLevel, progress, stats, earned, onPlay, onCode, byLink, onBack }: Props) {
  const [about, setAbout] = useState<SpecialId | null>(null);
  const medal = (x: SpecialId) => {
    const trophy = MEDAL_OF[x];
    const tier = earned[trophy.id] ?? 0;
    const next = nextMedal(trophy, tier);
    return {
      coin: tier > 0 ? <Coin trophy={trophy} tier={tier} /> : null,
      text: next ? t.nextTier(next.tier, Math.min(valueOf(trophy, progress, stats, earned), next.goal), next.goal) : t.tiers[tier],
    };
  };
  return (
    <main className="home trophies">
      <header>
        <button className="round-btn" onClick={onBack} aria-label={t.back}><Sign of="back" /></button>
        <div className="ask">
          <span>{t.specials}</span>
          <h1>{t.openOf(specials.filter((x) => isOpen(x, earned)).length, specials.length)}</h1>
        </div>
        <Who />
      </header>
      {level && specials.some((x) => isOpen(x, earned)) && <Switch className="level" label={t.level} value={level} onPick={(x) => { if (x !== level) onLevel(x); }} options={(['easy', 'hard'] as const).map((id) => ({ id, content: <><Sign of={id} />{t[id]}</> }))} />}
      <Specials progress={progress} stats={stats} earned={earned} medal={medal} onAbout={setAbout} onPlay={onPlay} onCode={onCode} byLink={byLink} />
      {about && <TrophySheet trophy={MEDAL_OF[about]} earned={earned} value={valueOf(MEDAL_OF[about], progress, stats, earned)} onAim={() => onPlay(about)} onClose={() => setAbout(null)}><GiveCode of={about} /></TrophySheet>}
    </main>
  );
}
