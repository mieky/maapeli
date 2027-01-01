import { Who } from './Players';
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { country, GREENLAND, regions, type RegionId } from '../data';
import { askable, modes, type Mode } from '../data/modes';
import { brutalGoal, masteryOf, statusOf, type Progress } from '../engine/progress';
import { LENGTHS } from '../engine/settings';
import { specials } from '../engine/specials';
import { t } from '../i18n';
import { ENDLESS, type Level, type Settings } from '../engine/round';
import { TO_OPEN, type Part } from '../engine/welcome';
import { MEDALS } from '../engine/trophies';
import { layout } from './geo';
import { ModeSwitch, WholeWorld } from './ModeSwitch';
import { Sheet } from './Sheet';
import { Switch } from './Switch';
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

interface Props {
  /** What there is to see besides the games, and which of it is new. */
  parts: Part[];
  news: Part[];
  /** How far the next game is; null when there is none to wait for. */
  next: { mode: Mode; left: number } | null;
  onOpenAll: (() => void) | undefined;
  settings: Settings;
  onChange: (s: Settings) => void;
  /** How many different countries a round can have now. */
  available: number;
  onStart: () => void;
  onSurprise: () => void;
  /** In the chosen game. */
  progress: Progress;
  /** Whether the player has got going: only then is it worth asking who plays. */
  played: boolean;
  known: number;
  showBrutal: boolean;
  /** Different countries found on the hard level in this mode. */
  hardKnown: number;
  difficult: number;
  /** In any continent: keeps the button in its place. */
  anyDifficult: boolean;
  onDifficult: () => void;
  onProgress: () => void;
  medals: number;
  onTrophies: () => void;
  /** How many are open. Left out before there is anything to tell. */
  specialsOpen: number | undefined;
  onSpecials: () => void;
  onCredits: () => void;
  sound: boolean;
  onSound: () => void;
  onLang: () => void;
}

export function Home({ parts, news, next, onOpenAll, settings: s, onChange, available, onStart, onSurprise, progress, played, known, showBrutal, hardKnown, difficult, anyDifficult, onDifficult, onProgress, medals, onTrophies, specialsOpen, onSpecials, onCredits, sound, onSound, onLang }: Props) {
  const all = s.regions.length === regions.length;
  const toggle = (id: RegionId) => {
    const has = s.regions.includes(id);
    // From "whole world" a tap picks just that region, which is what one usually wants
    const picked = all ? [id] : has ? s.regions.filter((r) => r !== id) : [...s.regions, id];
    if (picked.length) onChange({ ...s, regions: regions.filter((r) => picked.includes(r)) });
  };
  const n = Math.min(s.length, available);
  const [askedNext, setAskedNext] = useState(false);
  // What is new is told in a bubble next to it, until the next tap. Many at once were asked for, and need no telling
  const [told, setTold] = useState(false);
  const fresh = news.length === 1 && !told ? news[0]! : null;
  useEffect(() => {
    if (!fresh) return;
    const away = () => setTold(true);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [fresh]);
  const about = (x: Part) => <><strong>{t.newParts[x][0]}</strong> {t.newParts[x][1]}</>;
  const bubble = (...at: Part[]) => (fresh && at.includes(fresh) ? <p className={`note above at-${fresh}`} role="status">{about(fresh)}</p> : null);
  // The answer goes away by itself, or with the next tap
  useEffect(() => {
    if (!askedNext) return;
    const away = () => setAskedNext(false);
    const timer = setTimeout(away, 6000);
    document.addEventListener('pointerdown', away);
    return () => { clearTimeout(timer); document.removeEventListener('pointerdown', away); };
  }, [askedNext]);
  const [askedLock, setAskedLock] = useState(false);
  const open = hardKnown >= brutalGoal(s.mode);
  const isLocked = (l: Level) => l === 'brutal' && !open;
  const [shown, setShown] = useState(theme);
  useEffect(() => onDeviceTheme(() => setShown(theme())), []);
  // On a phone the choices that seldom change are behind one row, so that the page fits the screen
  const narrow = useMedia('(max-width: 560px)');
  // With room for it, playing comes right after the choices; otherwise it stays at the bottom edge
  const wide = useMedia('(min-width: 1000px)');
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
  const locked = t.brutalLocked(hardKnown, brutalGoal(s.mode));
  const levelTexts = { easy: t.easyText, hard: t.hardText, brutal: t.brutalText };
  const total = askable(s.mode).length;
  const levels: { id: Level; name: string }[] = [{ id: 'easy', name: t.easy }, { id: 'hard', name: t.hard }, ...(showBrutal ? [{ id: 'brutal' as const, name: t.brutal }] : [])];
  // Drawing 200 countries takes a moment: the buttons answer first and the map follows
  const map = useDeferredValue(useMemo(() => ({ picked: s.regions, progress }), [s.regions, progress]));
  const act = useRef(toggle);
  act.current = toggle;
  const [onToggle] = useState(() => (id: RegionId) => act.current(id));  // always the same, or memo would not help
  const world = <WorldPicker {...map} onToggle={parts.includes('choices') ? onToggle : ignore} />;
  const chips = (
    <div className="chips" role="group" aria-label={t.where}>
      <button className="all" aria-pressed={all} onClick={() => onChange({ ...s, regions: all ? ['europe'] : regions })}><WholeWorld /></button>
      {regions.map((r) => (
        <button key={r} className={`in-${r}`} aria-pressed={!all && s.regions.includes(r)} onClick={() => toggle(r)}>{t.regions[r]}</button>
      ))}
      {!narrow && bubble('choices')}
    </div>
  );
  const choices = (
    <section className="settings">
      <div>
        <h2>{t.level}</h2>
        <Switch
          label={t.level} value={s.level}
          onPick={(level) => { setAskedLock(isLocked(level)); if (!isLocked(level)) onChange({ ...s, level }); }}
          options={levels.map((l) => ({
            id: l.id, locked: isLocked(l.id),
            content: <>{l.name}{isLocked(l.id) && <svg className="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10Zm3 0h4V7a2 2 0 0 0-4 0Z" /></svg>}</>,
          }))}
        />
        <div className="explain">
          <p aria-live="polite">{askedLock && !open ? locked : levelTexts[s.level][s.mode]}</p>
          {/* Unseen, in the same place: room for the longest text, so that nothing below moves */}
          {[...(showBrutal ? [locked] : []), ...levels.flatMap((l) => Object.values(levelTexts[l.id]))].map((x, i) => <p key={i} className="room" aria-hidden="true">{x}</p>)}
        </div>
      </div>
      <div>
        <h2>{t.howMany}</h2>
        <Switch label={t.howMany} value={s.length} onPick={(length) => onChange({ ...s, length })} options={LENGTHS.map((id) => ({ id, content: id === ENDLESS ? t.endless : id }))} />
      </div>
    </section>
  );
  const has = (x: Part) => parts.includes(x);
  const arriving = (x: Part) => (news.includes(x) ? ' arriving' : '');
  const start = (
    <div className="start">
      <button className="primary" onClick={onStart}>{t.play}<small>{s.length === ENDLESS ? t.endlessCount : t.count(n)}</small></button>
      {has('mix') && <button className={`secondary${arriving('mix')}`} onClick={onSurprise}>{t.surprise}<span className="all-games" aria-hidden="true">{modes.map((m) => <i key={m} className={`of-${m}`} />)}</span></button>}
      {bubble('mix')}
    </div>
  );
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
    <main className="home">
      <header>
        <h1>{t.gameName} <small title={__COMMIT__} aria-label={`${t.version} ${__VERSION__}`}>v{__VERSION__}</small></h1>
        <div className="tools">
          {!narrow ? tools : (
            <div className="menu" ref={menu}>
              <button className="round-btn options" aria-expanded={options} onClick={() => setOptions(!options)} aria-label={t.options}><OptionsIcon /></button>
              {options && <div className="menu-box">{tools}</div>}
            </div>
          )}
          <Who played={played} />
        </div>
      </header>

      {has('find') && (
        <ModeSwitch
          value={s.mode} onPick={(mode) => { setAskedNext(false); onChange({ ...s, mode }); }} open={modes.filter(has)}
          note={askedNext && next && !modes.every(has) ? t.toNextGame(next.left, next.mode) : modes.some((m) => m === fresh) ? about(fresh!) : undefined}
          asked={askedNext}
          next={next && !modes.every(has) ? { got: `${TO_OPEN - next.left}/${TO_OPEN}`, onAsk: () => setAskedNext(true) } : undefined}
        />
      )}

      {!has('choices') ? <><section className="where">{world}</section>{!has('find') && <p className="first-time">{t.firstTime}</p>}</> : narrow ? (
        <>
          <section className="where">{world}{bubble('choices')}</section>
          <button className={`summary${arriving('choices')}`} aria-haspopup="dialog" onClick={() => setChanging(true)}>
            <strong>{all ? t.world : s.regions.map((r) => t.regions[r]).join(', ')}</strong>
            <span>{levels.find((l) => l.id === s.level)!.name}, {s.length === ENDLESS ? t.endlessCount : t.count(n)}</span>
            <em>{t.change}</em>
          </button>
          {changing && <Sheet label={t.change} className="choosing" onClose={() => setChanging(false)}><section className="where">{world}{chips}</section>{choices}</Sheet>}
        </>
      ) : (
        <><section className="where">{world}{chips}</section>{choices}</>
      )}

      {wide && start}

      {has('progress') || has('trophies') ? <section className={`mine${has('progress') && has('trophies') ? '' : ' one'}${specialsOpen !== undefined ? ' three' : ''}`}>
        {has('progress') && <button className={arriving('progress')} onClick={onProgress}>
          <strong>{t.myProgress}</strong>
          <span>{t.countriesOf(known, total)}</span>
          <progress value={known} max={total} aria-hidden="true" />
        </button>}
        {has('trophies') && <button className={arriving('trophies')} onClick={onTrophies}>
          <strong>{t.trophies}</strong>
          <span>{t.medals(medals, MEDALS)}</span>
          <progress value={medals} max={MEDALS} aria-hidden="true" />
        </button>}
        {has('trophies') && specialsOpen !== undefined && <button onClick={onSpecials}>
          <strong>{t.specials}</strong>
          <span>{t.openOf(specialsOpen, specials.length)}</span>
          <progress value={specialsOpen} max={specials.length} aria-hidden="true" />
        </button>}
        {/* On a phone it is on the progress page only */}
        {anyDifficult && !narrow && (
          <button className="train" disabled={difficult === 0} onClick={onDifficult}>
            <strong>{t.practiseHard}</strong>
            <span>{t.hardWaiting(difficult)}</span>
          </button>
        )}
        {bubble('progress', 'trophies')}
      </section> : null}

      {!wide && start}
    </main>
  );
}
