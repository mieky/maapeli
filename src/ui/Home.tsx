import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { RegionId } from '../data';
import { askable, modes } from '../data/modes';
import { statusOf, type Progress } from '../engine/progress';
import { specials } from '../engine/specials';
import { MEDALS } from '../engine/trophies';
import type { Level } from '../engine/round';
import type { Part } from '../engine/welcome';
import { t } from '../i18n';
import { GameSheet, type Choices } from './GameSheet';
import { worldPicture } from './geo';
import { GameIcon } from './ModeSwitch';
import { Who } from './Players';
import { Sign } from './Sign';
import { changeTheme, onDeviceTheme, theme } from './theme';
import { Switch } from './Switch';
import { useMedia } from './useMedia';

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

/** Drawn in the text colour like the other symbols; an emoji looks different on every device. */
const SoundIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9v6h4l5 4.500V4.500L7 9Z" fill="currentColor" />
    <path d={on ? 'M15.500 8.500a5 5 0 0 1 0 7M18 5.500a9 9 0 0 1 0 13' : 'm16 9.500 5 5m0-5-5 5'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** The sun by day, the moon by night. */
const ThemeIcon = ({ dark }: { dark: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {!dark
      ? <><circle cx="12" cy="12" r="4.500" fill="currentColor" /><path d="M12 2.5v2M12 19.500v2M2.5 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>
      : <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" fill="currentColor" />}
  </svg>
);

/** Past the beginning, as on a player. */
const SkipIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.500v15l8-7.500Zm8.500 0v15l8-7.500ZM19 4.500h2.500v15H19Z" fill="currentColor" /></svg>;

const OptionsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h9m6 0h3M3 17h3m6 0h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="15" cy="7" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="9" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

const ignore = () => {};

interface Props extends Choices {
  /** The main path. */
  onPlay: () => void;
  news: Part[];
  onOpenAll: (() => void) | undefined;
  /** In the chosen game. */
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
  onLang: () => void;
}

/** The map, and one button to play, for which only the level is chosen. Free play with all its choices is behind the link below it. */
export function Home({ onPlay, news, onOpenAll, progress, known, onProgress, medals, onTrophies, specialsOpen, onSpecials, onCredits, sound, onSound, onLang, ...choices }: Props) {
  const { parts, settings: s, onChange, brutalIn, next } = choices;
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
  const bubble = (...at: Part[]) => (fresh && at.includes(fresh) ? <p className={`note above at-${fresh}`} role="status"><strong>{t.newParts[fresh][0]}</strong> {t.newParts[fresh][1]}</p> : null);
  const [shown, setShown] = useState(theme);
  useEffect(() => onDeviceTheme(() => setShown(theme())), []);
  const narrow = useMedia('(max-width: 560px)');
  const [changing, setChanging] = useState(false);
  const [options, setOptions] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!options) return;
    const outside = (e: Event) => { if (!menu.current?.contains(e.target as Node)) setOptions(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOptions(false); menu.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [options]);
  const look = (to: 'light' | 'dark') => { changeTheme(to); setShown(theme()); };
  // Drawing 200 countries takes a moment: the buttons answer first and the map follows
  const drawn = useDeferredValue(progress);
  const act = useRef(ignore as (id: RegionId) => void);
  act.current = (id) => { if (has('choices')) { onChange({ ...s, regions: [id] }); setChanging(true); } };
  const [onPick] = useState(() => (id: RegionId) => act.current(id));  // always the same, or memo would not help
  const game = next?.mode;  // the newest one, until all are open
  const what = has('mix') || !game ? t.allMixed : t.modes[game];
  // What is new to play is told on the button that plays it
  const newGame = news.length === 1 ? news.find((x) => x === 'mix' || x === game) : undefined;
  const levels: Level[] = ['easy', 'hard', ...(brutalIn.length > 0 ? ['brutal' as const] : [])];
  // Each picture shows how things are now; its label tells what a tap does
  const tools = (
    <>
      {/* Only for as long as there is something to open */}
      {onOpenAll && <button className="round-btn open-all" onClick={() => { setOptions(false); onOpenAll(); }} aria-label={t.openAll} title={t.openAll}><SkipIcon /></button>}
      <button className="round-btn lang" onClick={onLang} aria-label={t.otherLang.name}>{t.short}</button>
      <button className="round-btn" onClick={() => look(shown === 'dark' ? 'light' : 'dark')} aria-label={shown === 'dark' ? t.toLight : t.toDark}><ThemeIcon dark={shown === 'dark'} /></button>
      <button className="round-btn sound" onClick={onSound} aria-label={sound ? t.soundOn : t.soundOff} aria-pressed={sound}><SoundIcon on={sound} /></button>
      <button className="round-btn about-btn" onClick={onCredits} aria-label={t.about}><i>?</i></button>
    </>
  );
  return (
    <main className="home front">
      <header>
        <h1>{t.gameName} <small title={__COMMIT__} aria-label={`${t.version} ${__VERSION__}`}>v{__VERSION__}</small></h1>
        <div className="tools">
          {!narrow ? tools : (
            <div className="menu" ref={menu}>
              <button className="round-btn options" aria-expanded={options} onClick={() => setOptions(!options)} aria-label={t.options}><OptionsIcon /></button>
              {options && <div className="menu-box">{tools}</div>}
            </div>
          )}
          <Who played={has('progress')} />
        </div>
      </header>

      <section className="where"><WorldPicker progress={drawn} onPick={onPick} /></section>

      <div className="start">
        {!has('find') && <p className="first-time"><strong>{t.firstTime[0]}</strong>{t.firstTime[1]}</p>}
        {has('choices') && <Switch className={`level${arriving('choices')}`} label={t.level} value={levels.includes(s.level) ? s.level : 'hard'} onPick={(level) => onChange({ ...s, level })} options={levels.map((id) => ({ id, content: <>{id === 'brutal' && <Sign of="brutal" />}{t[id]}</> }))} />}
        <button className="primary" onClick={onPlay}><Sign of="play" /><span>{t.play}</span>{has('find') && <small>{newGame ? t.newParts[newGame].join(' ') : what}</small>}</button>
        {/* Only once there is something to choose from */}
        {(has('choices') || modes.filter(has).length > 1) && <button className={`choose${arriving(...modes, 'choices', 'mix')}`} aria-haspopup="dialog" onClick={() => setChanging(true)}>{t.freePlay}</button>}
        {bubble('choices', 'progress', 'trophies')}
      </div>

      {/* Quiet: seldom needed in order to play */}
      {(has('progress') || has('trophies') || onSpecials) && <nav className="mine">
        {has('progress') && <button className={arriving('progress')} onClick={onProgress}><Sign of="known" /><strong>{t.myProgress}</strong><span>{t.countriesOf(known, askable(s.mode).length)}</span></button>}
        {has('trophies') && <button className={arriving('trophies')} onClick={onTrophies}><Sign of="medals" /><strong>{t.trophies}</strong><span>{t.medals(medals, MEDALS)}</span></button>}
        {onSpecials && <button onClick={onSpecials}><GameIcon game="specials" /><strong>{t.specials}</strong><span>{t.openOf(specialsOpen, specials.length)}</span></button>}
      </nav>}
      {changing && <GameSheet {...choices} onClose={() => setChanging(false)} />}
    </main>
  );
}
