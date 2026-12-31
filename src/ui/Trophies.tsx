import { useState, type ReactNode } from 'react';
import { modes } from '../data/modes';
import type { AllProgress } from '../engine/progress';
import { medalCount, trophies, valueOf, type Earned, type Feat, type Stats, type Tier, type Trophy } from '../engine/trophies';
import { t } from '../i18n';
import { Confetti } from './Confetti';
import { continentOutline } from './geo';
import { Sheet } from './Sheet';

// 24 x 24 symbols
const FEATS: Record<Feat, ReactNode> = {
  rounds: <path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-4.500L12 1Z" />,
  perfect: <path d="m12 1.500 3 7 7.500.700-5.700 5 1.700 7.300-6.500-3.900-6.500 3.900 1.700-7.300-5.700-5 7.500-.700Z" />,
  bestStreak: <path d="M13.500 1 4 14h6.500L9 23l10-13.500h-6.500Z" />,
  comebacks: <path d="M12 3 2 20h20Zm0 5.500 2.500 4.200-2.500 1.500-2.500-1.500Z" />,
  longest: <path d="M7 7a5 5 0 1 0 3.600 8.400L12 14l1.400 1.400a5 5 0 1 0 0-6.800L12 10l-1.400-1.400A5 5 0 0 0 7 7Zm0 2.800c.600 0 1.200.200 1.600.700L10.100 12l-1.500 1.500A2.200 2.200 0 1 1 7 9.800Zm10 0a2.200 2.200 0 1 1-1.600 3.700L13.900 12l1.500-1.500c.400-.500 1-.700 1.600-.700Z" />,
  known: <path d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm1.200 18.200v-6.500h2.900c-.200 3-1.300 5.500-2.900 6.500Zm-2.400 0c-1.600-1-2.700-3.500-2.900-6.500h2.900Zm0-8.900H7.900c.200-3 1.300-5.500 2.900-6.500Zm2.400 0V4.300c1.600 1 2.700 3.500 2.900 6.500Z" />,
};

export function Coin({ trophy, tier }: { trophy: Trophy; tier: Tier }) {
  return (
    <svg className={`coin tier${tier}`} viewBox="0 0 100 100" aria-hidden="true">
      <circle className="rim" cx="50" cy="50" r="48" />
      <circle className="face" cx="50" cy="50" r="40" />
      {/* Light from above, as on the buttons: the rim is raised and the face sunken. Only on won coins */}
      {tier > 0 && (
        <>
          <linearGradient id="coin-up" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".38" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopOpacity="0" /><stop offset="1" stopOpacity=".22" /></linearGradient>
          <linearGradient id="coin-down" x2="0" y2="1"><stop stopOpacity=".16" /><stop offset=".45" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".3" /></linearGradient>
          <circle cx="50" cy="50" r="48" fill="url(#coin-up)" />
          <circle className="face" cx="50" cy="50" r="40" />
          <circle cx="50" cy="50" r="40" fill="url(#coin-down)" />
        </>
      )}
      {/* A continent may go on past the coin (Russia): it is cut along the round face, not a square */}
      <clipPath id="coin-face"><circle cx="50" cy="50" r="40" /></clipPath>
      <g className="relief" clipPath="url(#coin-face)">
        {trophy.kind === 'region' ? <path transform="translate(18 20)" d={continentOutline(trophy.region)} /> : <svg x="26" y="26" width="48" height="48" viewBox="0 0 24 24">{FEATS[trophy.feat]}</svg>}
      </g>
    </svg>
  );
}

export const trophyName = (x: Trophy) => (x.kind === 'region' ? t.regions[x.region] : t.feats[x.feat].name);

/** These are won in one go, so what is missing cannot be collected bit by bit. */
const IN_ONE_GO: Feat[] = ['bestStreak', 'longest'];

/** One trophy up close: how it is won, what each medal takes and how far the next one is. */
function TrophySheet({ trophy: x, tier, value, onClose }: { trophy: Trophy; tier: Tier; value: number; onClose: () => void }) {
  const what = x.kind === 'region' ? 'region' : x.feat;
  const goal = tier === 3 ? undefined : x.goals[tier];
  return (
    <Sheet label={trophyName(x)} closeText={t.close} className="trophy" onClose={onClose}>
      <Coin trophy={x} tier={tier} />
      <div>
        <h2>{trophyName(x)}</h2>
        {x.kind === 'region' && <p className="muted">{t.modes[x.mode]}</p>}
      </div>
      <p className="got">{t.gotTrophy[tier]}</p>
      <p>{t.trophyHow[x.kind === 'region' ? x.mode : x.feat]}</p>
      <ol className="goals">
        {x.goals.map((g, i) => (
          <li key={g} className={`tier${i + 1} ${i < tier ? 'won-tier' : ''}`}>
            <i aria-hidden="true">{i < tier && '✓'}</i>
            <strong>{t.tiers[i + 1]}</strong>
            <span>{t.trophyGoal(what, g)}</span>
          </li>
        ))}
      </ol>
      {goal === undefined ? <p>{t.allTiers}</p> : (
        <div className="to-next">
          <progress value={Math.min(value, goal)} max={goal} aria-hidden="true" />
          <p>{x.kind === 'feat' && IN_ONE_GO.includes(x.feat) ? t.bestSoFar(tier, value, goal) : t.toNextTier(tier, Math.max(goal - value, 1))}</p>
        </div>
      )}
      {(what === 'region' || what === 'known') && <p className="muted">{t.countryRule}</p>}
    </Sheet>
  );
}

interface Props { progress: AllProgress; stats: Stats; earned: Earned; onBack: () => void }

export function Trophies({ progress, stats, earned, onBack }: Props) {
  const [open, setOpen] = useState<Trophy | null>(null);
  const sections = [
    ...modes.map((m) => ({ title: t.modes[m], items: trophies.filter((x) => x.kind === 'region' && x.mode === m) })),
    { title: t.playing, items: trophies.filter((x) => x.kind === 'feat') },
  ];
  return (
    <main className="home trophies">
      <header>
        <button className="round-btn" onClick={onBack} aria-label={t.back}>←</button>
        <div className="ask">
          <span>{t.trophies}</span>
          <h1>{t.medals(medalCount(earned), trophies.length * 3)}</h1>
        </div>
      </header>
      {sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <ul>
            {s.items.map((x) => {
              const tier = earned[x.id] ?? 0;
              const goal: number | undefined = tier === 3 ? undefined : x.goals[tier];
              const value = valueOf(x, progress, stats);
              return (
                <li key={x.id}><button aria-haspopup="dialog" onClick={() => setOpen(x)}>
                  <Coin trophy={x} tier={tier} />
                  <strong>{trophyName(x)}</strong>
                  {x.kind === 'feat' && <span>{t.feats[x.feat].text}</span>}
                  <small>{goal === undefined ? t.tiers[3] : t.nextTier(tier, Math.min(value, goal), goal)}</small>
                </button></li>
              );
            })}
          </ul>
        </section>
      ))}
      {open && <TrophySheet trophy={open} tier={earned[open.id] ?? 0} value={valueOf(open, progress, stats)} onClose={() => setOpen(null)} />}
    </main>
  );
}

/** Trophies won during the round, on the result page. */
export function NewTrophies({ ids, earned, valueIn }: { ids: string[]; earned: Earned; valueIn: (x: Trophy) => number }) {
  const [open, setOpen] = useState<Trophy | null>(null);
  if (ids.length === 0) return null;
  return (
    <section className="won">
      <Confetti />
      <h2>{ids.length === 1 ? t.newTrophy : t.newTrophies}</h2>
      <ul>
        {trophies.filter((x) => ids.includes(x.id)).map((x, i) => (
          <li key={x.id} style={{ animationDelay: `${0.25 + i * 0.18}s` }}><button aria-haspopup="dialog" onClick={() => setOpen(x)}>
            <Coin trophy={x} tier={earned[x.id] ?? 0} />
            <strong>{trophyName(x)}</strong>
            <small>{t.tiers[earned[x.id] ?? 0]}{x.kind === 'region' && `, ${t.modes[x.mode].toLowerCase()}`}</small>
          </button></li>
        ))}
      </ul>
      {open && <TrophySheet trophy={open} tier={earned[open.id] ?? 0} value={valueIn(open)} onClose={() => setOpen(null)} />}
    </section>
  );
}
