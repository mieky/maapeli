import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { country, GREENLAND, regions, type RegionId } from '../data';
import { askable, modes } from '../data/modes';
import { masteryOf, statusOf, type Progress } from '../engine/progress';
import { ENDLESS } from '../engine/round';
import { MEDALS } from '../engine/trophies';
import type { Part } from '../engine/welcome';
import { t } from '../i18n';
import { GameSheet, toggleRegion, type Choices } from './GameSheet';
import { layout } from './geo';
import { GameIcon } from './ModeSwitch';
import { Who } from './Players';
import { Sign } from './Sign';
import { changeTheme, onDeviceTheme, theme } from './theme';
import { useMedia } from './useMedia';

const W = 760;
const H = 330;

/**
 * The world as the region picker: chosen continents are in colour. The buttons below do the same.
 * It also fills in as the player learns: known countries turn to bronze, silver and gold.
 */
const WorldPicker = memo(function WorldPicker({ picked, progress, onToggle }: { picked: RegionId[]; progress: Progress; onToggle: (id: RegionId) => void }) {
  const { paths } = useMemo(() => layout('world', W, H, 6), []);
  return (
    <svg className="world" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <radialGradient id="deep-sea">
          {/* Fades out evenly, without an edge that the eye would catch */}
          {[[0, 1], [0.45, 0.9], [0.65, 0.62], [0.8, 0.3], [0.92, 0.07], [1, 0]].map(([at, a]) => <stop key={at} offset={at} stopColor="var(--deep)" stopOpacity={a} />)}
        </radialGradient>
      </defs>
      <ellipse className="deep" cx={W / 2} cy={H / 2} rx={W * 0.6} ry={H * 0.72} fill="url(#deep-sea)" />
      {paths.map((p, i) => {
        const c = p.id === GREENLAND.id ? GREENLAND : p.id ? country(p.id) : null;
        return <path key={i} d={p.d} className={`${c && picked.includes(c.region) ? `c${c.color}` : 'rest'} is-${statusOf(progress, p.id)} medal${masteryOf(progress, p.id)}`} onClick={c ? () => onToggle(c.region) : undefined} />;
      })}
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

/** A padlock standing open. */
const OpenIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4" y="10.500" width="16" height="11" rx="2.500" fill="currentColor" />
    <path d="M8 10V6.500a4 4 0 0 1 7.700-1.500" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" />
  </svg>
);

const OptionsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h9m6 0h3M3 17h3m6 0h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="15" cy="7" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="9" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

const ignore = () => {};

interface Props extends Choices {
  news: Part[];
  onOpenAll: (() => void) | undefined;
  /** How many different countries a round can have now. */
  available: number;
  /** In the chosen game. */
  progress: Progress;
  known: number;
  onProgress: () => void;
  medals: number;
  onTrophies: () => void;
  onCredits: () => void;
  sound: boolean;
  onSound: () => void;
  onLang: () => void;
}

/** The map, what is played, and a button to play it. Everything there is to choose is behind the card. */
export function Home({ news, onOpenAll, available, progress, known, onProgress, medals, onTrophies, onCredits, sound, onSound, onLang, ...choices }: Props) {
  const { parts, settings: s, onChange, onStart } = choices;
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
  const map = useDeferredValue(useMemo(() => ({ picked: s.regions, progress }), [s.regions, progress]));
  const act = useRef(ignore as (id: RegionId) => void);
  act.current = (id) => { if (has('choices')) onChange(toggleRegion(s, id)); };
  const [onToggle] = useState(() => (id: RegionId) => act.current(id));  // always the same, or memo would not help
  const game = s.mixed ? 'mix' : s.mode;
  const length = s.length === ENDLESS ? t.endlessCount : t.count(Math.min(s.length, available));
  const details = [s.regions.length === regions.length ? t.world : s.regions.map((r) => t.regions[r]).join(', '), t[s.level].toLowerCase(), length];
  // Each picture shows how things are now; its label tells what a tap does
  const tools = (
    <>
      {/* Only for as long as there is something to open */}
      {onOpenAll && <button className="round-btn open-all" onClick={() => { setOptions(false); onOpenAll(); }} aria-label={t.openAll} title={t.openAll}><OpenIcon /></button>}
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

      <section className="where"><WorldPicker {...map} onToggle={onToggle} /></section>

      <div className="start">
        {has('find') ? (
          <button className={`game-card of-${game}${arriving(...modes, 'choices', 'mix')}`} aria-haspopup="dialog" onClick={() => setChanging(true)}>
            <span className="sign"><GameIcon game={game} /></span>
            <span className="what">
              <strong>{s.mixed ? t.surprise : t.modes[s.mode]}</strong>
              <small>{has('choices') ? details.join(', ') : length}</small>
            </span>
            <em>{t.change}</em>
          </button>
        ) : <p className="first-time">{t.firstTime}</p>}
        <button className="primary" onClick={onStart}><Sign of="play" />{t.play}</button>
        {bubble(...modes, 'choices', 'mix', 'progress', 'trophies')}
      </div>

      {/* Quiet: seldom needed in order to play */}
      {(has('progress') || has('trophies')) && <nav className="mine">
        {has('progress') && <button className={arriving('progress')} onClick={onProgress}><Sign of="known" /><strong>{t.myProgress}</strong><span>{t.countriesOf(known, askable(s.mode).length)}</span></button>}
        {has('trophies') && <button className={arriving('trophies')} onClick={onTrophies}><Sign of="medals" /><strong>{t.trophies}</strong><span>{t.medals(medals, MEDALS)}</span></button>}
      </nav>}
      {changing && <GameSheet {...choices} onClose={() => setChanging(false)} />}
    </main>
  );
}
