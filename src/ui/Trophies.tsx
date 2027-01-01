import { memo, useMemo, useState, type ReactNode } from 'react';
import { modes, type Mode } from '../data/modes';
import { isOpen, towards, type SpecialId, type SpecialProgress } from '../engine/specials';
import type { Goal } from '../engine/goals';
import { medalCount, MEDALS, nextMedal, partsOf, trophies, valueOf, type Earned, type Everything, type Feat, type Stats, type Tier, type Trophy } from '../engine/trophies';
import { t } from '../i18n';
import { Confetti } from './Confetti';
import { continentOutline } from './geo';
import { ICONS } from './ModeSwitch';
import { Sheet } from './Sheet';
import { Who } from './Players';
import { nameOf, SPECIAL_ICONS, Specials } from './Specials';

// 24 x 24 symbols
const FEATS: Record<Feat, ReactNode> = {
  rounds: <path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-4.500L12 1Z" />,
  perfect: <path d="m12 1.500 3 7 7.500.700-5.700 5 1.700 7.300-6.500-3.900-6.500 3.900 1.700-7.300-5.700-5 7.500-.700Z" />,
  bestStreak: <path d="M13.500 1 4 14h6.500L9 23l10-13.500h-6.500Z" />,
  comebacks: <path d="M12 3 2 20h20Zm0 5.500 2.500 4.200-2.500 1.500-2.500-1.500Z" />,
  longest: <path d="M7 7a5 5 0 1 0 3.600 8.400L12 14l1.400 1.400a5 5 0 1 0 0-6.800L12 10l-1.400-1.400A5 5 0 0 0 7 7Zm0 2.800c.600 0 1.200.200 1.600.700L10.100 12l-1.500 1.500A2.200 2.200 0 1 1 7 9.800Zm10 0a2.200 2.200 0 1 1-1.600 3.700L13.900 12l1.500-1.500c.400-.500 1-.700 1.600-.700Z" />,
  small: <><circle cx="7" cy="8" r="5" /><circle cx="18" cy="11" r="3.500" /><circle cx="10.500" cy="18.500" r="3" /></>,
  known: <path d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm1.200 18.200v-6.500h2.900c-.200 3-1.300 5.500-2.900 6.500Zm-2.400 0c-1.600-1-2.700-3.500-2.900-6.500h2.900Zm0-8.900H7.900c.200-3 1.300-5.500 2.900-6.500Zm2.400 0V4.300c1.600 1 2.700 3.500 2.900 6.500Z" />,
};

const CUP = <path d="M6 2h12v2h4v3a5 5 0 0 1-4.600 5A6 6 0 0 1 13.300 15v3H17v4H7v-4h3.700v-3A6 6 0 0 1 6.600 12 5 5 0 0 1 2 7V4h4Zm0 4H4v1a3 3 0 0 0 2 2.800Zm12 0v3.800A3 3 0 0 0 20 7V6Z" />;

/** The edge of the great trophies: a rosette with rounded petals. */
const ROSETTE = (() => {
  const n = 16;
  const at = (i: number, r: number) => { const a = (i / n) * 2 * Math.PI; return `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`; };
  return `M${at(0, 44)}${Array.from({ length: n }, (_, i) => `Q${at(i + 0.5, 54)} ${at(i + 1, 44)}`).join('')}Z`;
})();

function relief(x: Trophy, secret: boolean): ReactNode {
  if (secret) return <text x="50" y="68" textAnchor="middle">?</text>;
  if (x.kind === 'region') return <path transform="translate(18 20)" d={continentOutline(x.region)} />;
  return <svg x="26" y="26" width="48" height="48" viewBox="0 0 24 24">{x.kind === 'feat' ? FEATS[x.feat] : x.kind === 'special' ? SPECIAL_ICONS[x.special] : x.kind === 'mode' ? ICONS[x.mode] : CUP}</svg>;
}

/** The enamel of a coin tells what it is about, the metal around it how good it is. A continent has the same colour in every game. */
const enamel = (x: Trophy) => `enamel-${x.kind === 'region' ? x.region : x.kind === 'feat' ? x.feat : x.kind === 'special' ? x.special : x.kind === 'mode' ? `all-${x.mode}` : 'platinum'}`;

/** Remembered, so that opening a sheet does not draw a page of coins again. */
export const Coin = memo(function Coin({ trophy, tier, secret = false }: { trophy: Trophy; tier: Tier; secret?: boolean }) {
  const great = trophy.kind === 'mode' || trophy.kind === 'platinum';
  const edge = great ? { d: ROSETTE } : { d: 'M50 2a48 48 0 1 1 0 96a48 48 0 1 1 0-96Z' };
  const r = great ? 35 : 38;
  return (
    <svg className={`coin tier${tier} ${tier > 0 ? enamel(trophy) : ''}`} viewBox="0 0 100 100" aria-hidden="true">
      {/* Shadows are drawn: with CSS filters Safari froze for 0.1 s whenever a sheet opened over a page of coins */}
      {tier > 0 && (
        <>
          <radialGradient id="coin-shadow"><stop offset=".86" stopOpacity=".24" /><stop offset=".93" stopOpacity=".07" /><stop offset="1" stopOpacity="0" /></radialGradient>
          <circle cx="50" cy="52.5" r="54" fill="url(#coin-shadow)" />
        </>
      )}
      <path className="rim" {...edge} />
      <circle className="face" cx="50" cy="50" r={r} />
      {/* Light from above, as on the buttons: the rim is raised and the face sunken. Only on won coins */}
      {tier > 0 && (
        <>
          <linearGradient id="coin-up" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".38" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopOpacity="0" /><stop offset="1" stopOpacity=".22" /></linearGradient>
          <linearGradient id="coin-down" x2="0" y2="1"><stop stopOpacity=".16" /><stop offset=".45" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".3" /></linearGradient>
          <path {...edge} fill="url(#coin-up)" />
          <circle className="face" cx="50" cy="50" r={r} />
          <circle cx="50" cy="50" r={r} fill="url(#coin-down)" />
        </>
      )}
      {/* A continent may go on past the coin (Russia): it is cut along the round face, not a square */}
      <clipPath id="coin-face"><circle cx="50" cy="50" r="38" /></clipPath>
      <g className="relief" clipPath="url(#coin-face)">
        {tier > 0 && <g className="lit" transform="translate(0 1.2)">{relief(trophy, secret)}</g>}
        {relief(trophy, secret)}
      </g>
    </svg>
  );
});

export const trophyName = (x: Trophy) =>
  (x.kind === 'region' ? t.regions[x.region] : x.kind === 'feat' ? t.feats[x.feat].name : x.kind === 'special' ? nameOf(x.special) : t.masters[x.kind === 'mode' ? x.mode : 'platinum']);

/** What a special game is about is not told before it opens. */
const isSecret = (x: Trophy, earned: Earned): x is Trophy & { kind: 'special' } => x.kind === 'special' && !(earned[x.id] ?? 0) && !isOpen(x.special, earned);

interface Row { name: string; tier: Tier; won: boolean; text: string }
/** What the trophy takes: its medals, or for the great ones the gold medals they are made of. */
function rowsOf(x: Trophy, tier: Tier, earned: Earned): Row[] {
  if (x.kind === 'mode') {
    return partsOf(x).map((p) => {
      const has = earned[p.id] ?? 0;
      return { name: trophyName(p), tier: has, won: has === 3, text: t.tiers[has] || t.noMedal };
    });
  }
  if (x.kind === 'platinum') {
    const groups = [...modes.map((m) => ({ name: t.modes[m], items: partsOf(x).filter((p) => p.kind === 'region' && p.mode === m) })), { name: t.playing, items: partsOf(x).filter((p) => p.kind === 'feat') }];
    return groups.map(({ name, items }) => {
      const gold = items.filter((p) => earned[p.id] === 3).length;
      return { name, tier: gold === items.length ? 3 : 0, won: gold === items.length, text: t.golds(gold, items.length) };
    });
  }
  const what = x.kind === 'region' ? 'region' : x.kind === 'special' ? (x.special === 'states' || x.special === 'hello' ? x.special : 'region') : x.feat;
  return x.goals.map((g, i) => ({ name: t.tiers[i + 1]!, tier: (i + 1) as Tier, won: i < tier, text: t.trophyGoal(what, g) }));
}

/** A trophy of a special game still locked: only the hint, and how the game opens. */
function SecretSheet({ trophy: x, progress, stats, earned, onClose }: { trophy: Trophy & { kind: 'special' }; progress: Everything; stats: Stats; earned: Earned; onClose: () => void }) {
  const { n, goal } = towards(x.special, progress, stats, earned);
  return (
    <Sheet label={t.secretTrophy} closeText={t.close} className="trophy" onClose={onClose}>
      <Coin trophy={x} tier={0} secret />
      <h2>{t.secretTrophy}</h2>
      <p className="got">{t.special[x.special].hint}</p>
      <p>{t.special[x.special].opens(n, goal)}</p>
      {n > 0 && <div className="to-next"><progress value={n} max={goal} aria-hidden="true" /></div>}
    </Sheet>
  );
}

/** Starts a round towards the trophy's next medal. */
type Aim = (x: Trophy) => void;

/** These are won in one go, so what is missing cannot be collected bit by bit. */
const IN_ONE_GO: Feat[] = ['bestStreak', 'longest'];

/** One trophy up close: how it is won, what each medal takes and how far the next one is. */
function TrophySheet({ trophy: x, earned, value, onAim, onClose }: { trophy: Trophy; earned: Earned; value: number; onAim?: Aim | undefined; onClose: () => void }) {
  const tier = earned[x.id] ?? 0;
  const next = nextMedal(x, tier);
  const how = x.kind === 'region' ? t.trophyHow[x.mode] : x.kind === 'feat' ? t.trophyHow[x.feat] : x.kind === 'special' ? t.trophyHow[x.special] : x.kind === 'mode' ? t.finishGame : t.finishAll;
  return (
    <Sheet label={trophyName(x)} closeText={t.close} className="trophy" onClose={onClose}>
      <Coin trophy={x} tier={tier} />
      <div>
        <h2>{trophyName(x)}</h2>
        {x.kind === 'region' && <p className="muted">{t.modes[x.mode]}</p>}
      </div>
      <p className="got">{t.gotTrophy[tier]}</p>
      <p>{how}</p>
      <ol className="goals">
        {rowsOf(x, tier, earned).map((r) => (
          <li key={r.name} className={`tier${r.tier} ${r.won ? 'won-tier' : ''}`}>
            <i aria-hidden="true">{r.won && '✓'}</i>
            <strong>{r.name}</strong>
            <span>{r.text}</span>
          </li>
        ))}
      </ol>
      {!next ? <p>{x.kind === 'mode' ? t.gameFinished : x.kind === 'platinum' ? t.allFinished : t.allTiers}</p> : (
        <div className="to-next">
          {value > 0 && <progress value={Math.min(value, next.goal)} max={next.goal} aria-hidden="true" />}
          <p>{x.kind === 'feat' && IN_ONE_GO.includes(x.feat) ? t.bestSoFar(next.tier, value, next.goal) : t.toNextTier(next.tier, Math.max(next.goal - value, 1))}</p>
        </div>
      )}
      {(x.kind === 'region' || (x.kind === 'special' && x.special !== 'states' && x.special !== 'hello') || x.id === 'known' || x.id === 'small') && <p className="muted">{t.countryRule}</p>}
      {next && (x.kind === 'region' || x.kind === 'special') && onAim && <button className="primary" onClick={() => onAim(x)}>{t.aimAtThis}</button>}
    </Sheet>
  );
}

interface Props { progress: Everything; stats: Stats; earned: Earned; special: SpecialProgress; onSpecial: (x: SpecialId) => void; onCode: (code: string) => SpecialId[] | null; byLink: { opened: SpecialId[] | null } | null; onAim: Aim; onBack: () => void }

export function Trophies({ progress, stats, earned, special, onSpecial, onCode, byLink, onAim, onBack }: Props) {
  const [open, setOpen] = useState<Trophy | null>(null);
  // Remembered, so that opening a sheet only has the sheet to draw
  const list = useMemo(() => [
    ...modes.map((m) => ({ title: t.modes[m], items: trophies.filter((x) => x.kind === 'region' && x.mode === m) })),
    { title: t.playing, items: trophies.filter((x) => x.kind === 'feat') },
    { title: t.specials, items: trophies.filter((x) => x.kind === 'special') },
    { title: t.finishing, items: trophies.filter((x) => x.kind === 'mode' || x.kind === 'platinum') },
  ].map((s) => (
    <section key={s.title}>
      <h2>{s.title}</h2>
      <ul>
        {s.items.map((x) => {
          const tier = earned[x.id] ?? 0;
          const medal = nextMedal(x, tier);
          const value = valueOf(x, progress, stats, earned);
          if (isSecret(x, earned)) return <li key={x.id}><button aria-haspopup="dialog" onClick={() => setOpen(x)}><Coin trophy={x} tier={0} secret /><strong>{t.secretTrophy}</strong></button></li>;
          return (
            <li key={x.id}><button aria-haspopup="dialog" onClick={() => setOpen(x)}>
              <Coin trophy={x} tier={tier} />
              <strong>{trophyName(x)}</strong>
              {x.kind === 'feat' && <span>{t.feats[x.feat].text}</span>}
              <small>{medal ? t.nextTier(medal.tier, Math.min(value, medal.goal), medal.goal) : t.tiers[tier]}</small>
            </button></li>
          );
        })}
      </ul>
    </section>
  )), [progress, stats, earned]);
  return (
    <main className="home trophies">
      <header>
        <button className="round-btn" onClick={onBack} aria-label={t.back}>←</button>
        <div className="ask">
          <span>{t.trophies}</span>
          <h1>{t.medals(medalCount(earned), MEDALS)}</h1>
        </div>
        <Who />
      </header>
      <Specials progress={progress} special={special} stats={stats} earned={earned} onPlay={onSpecial} onCode={onCode} byLink={byLink} />
      {list}
      {open && isSecret(open, earned) && <SecretSheet trophy={open} progress={progress} stats={stats} earned={earned} onClose={() => setOpen(null)} />}
      {open && !isSecret(open, earned) && <TrophySheet trophy={open} earned={earned} value={valueOf(open, progress, stats, earned)} onAim={onAim} onClose={() => setOpen(null)} />}
    </main>
  );
}

/** Trophies won during the round, on the result page. */
/** New medals. One or two are shown large; more, or with something else that opened, go in the rows of one card. */
export function NewTrophies({ ids, earned, valueIn, onAim, opened = [] }: { ids: string[]; earned: Earned; valueIn: (x: Trophy) => number; onAim?: Aim; opened?: ReactNode[] }) {
  const [open, setOpen] = useState<Trophy | null>(null);
  if (ids.length + opened.length === 0) return null;
  const rows = opened.length > 0 || ids.length > 2;
  const won = trophies.filter((x) => ids.includes(x.id));
  const game = (x: Trophy) => x.kind === 'region' && `, ${t.modes[x.mode].toLowerCase()}`;
  return (
    <section className={rows ? 'gains' : 'won'}>
      <Confetti count={ids.includes('platinum') ? 140 : undefined} />
      {!rows && <h2>{ids.length === 1 ? t.newTrophy : t.newTrophies}</h2>}
      <ul>
        {opened}
        {won.map((x, i) => (rows ? (
          <li key={x.id}><button className="row" aria-haspopup="dialog" onClick={() => setOpen(x)}>
            <Coin trophy={x} tier={earned[x.id] ?? 0} />
            <p><strong>{trophyName(x)}{game(x)}</strong>{t.newTier(earned[x.id] ?? 0)}</p>
          </button></li>
        ) : (
          <li key={x.id} style={{ animationDelay: `${0.25 + i * 0.18}s` }}><button aria-haspopup="dialog" onClick={() => setOpen(x)}>
            <Coin trophy={x} tier={earned[x.id] ?? 0} />
            <strong>{trophyName(x)}</strong>
            <small>{t.tiers[earned[x.id] ?? 0]}{game(x)}</small>
          </button></li>
        )))}
      </ul>
      {open && <TrophySheet trophy={open} earned={earned} value={valueIn(open)} onAim={onAim} onClose={() => setOpen(null)} />}
    </section>
  );
}
/** The brutal level opened in a game: a row like the others. */
export function LevelOpened({ mode }: { mode: Mode }) {
  return <li><svg className="badge" viewBox="0 0 24 24" aria-hidden="true">{ICONS[mode]}</svg><p><strong>{t.modes[mode]}</strong>{t.newLevel}</p></li>;
}

/** A medal within reach, suggested on the result page. */
export function NearTrophy({ goal: { trophy, tier, left }, onAim }: { goal: Goal; onAim: Aim }) {
  return (
    <section className="near">
      <Coin trophy={trophy} tier={tier} />
      <p><strong>{trophyName(trophy)}, {t.modes[trophy.mode].toLowerCase()}</strong> {t.goalLeft(tier, left)}</p>
      <button className="secondary" onClick={() => onAim(trophy)}>{t.aim}</button>
    </section>
  );
}
