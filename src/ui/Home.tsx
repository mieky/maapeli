import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { RegionId } from '../data';
import { askable, modes } from '../data/modes';
import { statusOf, type Progress } from '../engine/progress';
import { specials } from '../engine/specials';
import { MEDALS } from '../engine/trophies';
import type { Level } from '../engine/round';
import type { Part } from '../engine/welcome';
import { t, type Lang } from '../i18n';
import { Notice } from './Notice';
import { GameSheet, type Choices } from './GameSheet';
import { Globe } from './Globe';
import { worldPicture } from './geo';
import { GameIcon } from './ModeSwitch';
import { Options } from './Options';
import { Who } from './Players';
import { Mood, Sign } from './Sign';
import { Switch } from './Switch';
import { tint } from './theme';

const W = 760;
const H = 330;

/**
 * The world, and a way to play on one continent. Each continent is a piece in its own colour, and its countries turn from pale
 * to full colour as the player learns them.
 */
const WorldPicker = memo(function WorldPicker({ progress, onPick }: { progress: Progress; onPick: (id: RegionId) => void }) {
  // Europe on top, or French Guiana would be left under South America. The empty Pacific is cut off at both edges
  const continents = useMemo(() => worldPicture(W, H, 6).reverse(), []);
  return (
    <svg className="world" viewBox={`60 0 ${W - 104} ${H}`} aria-hidden="true">
      {continents.map((c) => (
        <g key={c.region} className={`land-${c.region}`} onClick={() => onPick(c.region)}>
          <path className="edge" d={c.outline} />
          <path className="base" d={c.outline} />
          {c.countries.map((x) => <path key={x.id} d={x.d} className={`is-${statusOf(progress, x.id)}`} />)}
        </g>
      ))}
    </svg>
  );
});

const ignore = () => {};

interface Props extends Choices {
  /** The main path. */
  onPlay: () => void;
  news: Part[];
  onOpenAll: (() => void) | undefined;
  /** In all the open games together. */
  progress: Progress;
  known: number;
  onProgress: () => void;
  medals: number;
  onTrophies: () => void;
  specialsOpen: number;
  /** Left out before there is anything to tell. */
  onSpecials: (() => void) | undefined;
  onCredits: () => void;
  sound: boolean;
  onSound: () => void;
  onLang: (to: Lang) => void;
}

/** "139/197 countries": the number first, and stronger than what it counts. */
function Count({ children }: { children: string }) {
  const at = children.indexOf(' ');
  return <span><b>{children.slice(0, at)}</b>{children.slice(at)}</span>;
}

/** The map, and one button to play, for which only the level is chosen. Free play with all its choices is behind the link below it. */
export function Home({ onPlay, news, onOpenAll, progress, known, onProgress, medals, onTrophies, specialsOpen, onSpecials, onCredits, sound, onSound, onLang, ...choices }: Props) {
  const { parts, settings: s, onChange, brutal, next } = choices;
  useEffect(() => { tint(); return tint; }, []);
  const has = (x: Part) => parts.includes(x);
  const arriving = (...at: Part[]) => (news.some((x) => at.includes(x)) ? ' arriving' : '');
  // What is new is told in a bubble next to it, until the next tap. Many at once were asked for, and need no telling
  const [told, setTold] = useState(false);
  const fresh = news.length === 1 && !told ? news[0]! : null;
  useEffect(() => {
    if (!fresh) return;
    const away = () => setTold(true);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [fresh]);
  const bubble = (...at: Part[]) => (fresh && at.includes(fresh) ? <p className="note above" role="status"><strong>{t.newParts[fresh][0]}</strong> {t.newParts[fresh][1]}</p> : null);
  const [changing, setChanging] = useState(false);
  // Drawing 200 countries takes a moment: the buttons answer first and the map follows
  const drawn = useDeferredValue(progress);
  const act = useRef(ignore as (id: RegionId) => void);
  act.current = (id) => { if (has('choices')) { onChange({ ...s, regions: [id] }); setChanging(true); } };
  const [onPick] = useState(() => (id: RegionId) => act.current(id));  // always the same, or memo would not help
  const game = next?.mode;  // the newest one, until all are open
  const what = has('mix') || !game ? t.allMixed : t.modes[game];
  // What is new to play is told on the button that plays it
  const newGame = news.length === 1 ? news.find((x) => x === 'mix' || x === game) : undefined;
  const levels: Level[] = ['easy', 'hard', ...(brutal ? ['brutal' as const] : [])];
  const mine = [has('progress'), has('trophies'), onSpecials];
  return (
    <main className="home front">
      <header>
        <Globe />
        <h1>{t.gameName} <small title={__COMMIT__} aria-label={`${t.version} ${__VERSION__}`}>v{__VERSION__}</small></h1>
        <div className="tools">
          <Options sound={sound} onSound={onSound} auto={s.auto !== false} onAuto={(auto) => onChange({ ...s, auto })} onLang={onLang} onCredits={onCredits} onOpenAll={onOpenAll} />
          <Who played={has('progress')} remind={news.length === 0} />
        </div>
      </header>

      <Notice />
      <section className="where"><WorldPicker progress={drawn} onPick={onPick} /></section>

      <div className="start">
        {!has('find') && <p className="first-time"><strong>{t.firstTime[0]}</strong>{t.firstTime[1]}</p>}
        {has('choices') && <Switch className={`level${arriving('choices')}`} label={t.level} value={levels.includes(s.level) ? s.level : 'hard'} onPick={(level) => onChange({ ...s, level })} options={levels.map((id) => ({ id, content: <><Mood of={id} />{t[id]}</> }))} />}
        <button className="primary" onClick={onPlay}><Sign of="play" /><span>{t.play}</span>{has('find') && <small>{newGame ? t.newParts[newGame].join(' ') : what}</small>}</button>
        {/* Only once there is something to choose from */}
        {(has('choices') || modes.filter(has).length > 1) && <button className={`choose${arriving(...modes, 'choices', 'mix')}`} aria-haspopup="dialog" onClick={() => setChanging(true)}>{t.freePlay}</button>}
        {bubble('choices')}
      </div>

      {/* Quiet: seldom needed in order to play */}
      {mine.some(Boolean) && <nav className="mine" style={{ '--on': ((fresh === 'trophies' && has('progress') ? 1 : 0) + 0.5) / mine.filter(Boolean).length } as CSSProperties}>
        {has('progress') && <button className={arriving('progress')} onClick={onProgress}><Sign of="known" /><strong>{t.myProgress}</strong><Count>{t.countriesOf(known, askable('find').length)}</Count></button>}
        {has('trophies') && <button className={arriving('trophies')} onClick={onTrophies}><Sign of="medals" /><strong>{t.trophies}</strong><Count>{t.medals(medals, MEDALS)}</Count></button>}
        {onSpecials && <button onClick={onSpecials}><GameIcon game="specials" /><strong>{t.specials}</strong><Count>{t.openOf(specialsOpen, specials.length)}</Count></button>}
        {bubble('progress', 'trophies')}
      </nav>}
      {changing && <GameSheet {...choices} onClose={() => setChanging(false)} />}
    </main>
  );
}
