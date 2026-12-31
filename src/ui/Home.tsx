import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { country, GREENLAND, regions, SMALL, type RegionId } from '../data';
import { askable } from '../data/modes';
import { brutalGoal, masteryOf, statusOf, type Progress } from '../engine/progress';
import { LENGTHS } from '../engine/settings';
import { t } from '../i18n';
import { ENDLESS, type Level, type Settings } from '../engine/round';
import { MEDALS } from '../engine/trophies';
import { layout } from './geo';
import { ModeSwitch } from './ModeSwitch';
import { Sheet } from './Sheet';
import { Switch } from './Switch';
import { changeTheme, onDeviceTheme, theme } from './theme';
import { useMedia } from './useMedia';

const W = 760;
const H = 330;
const NONE: RegionId[] = [];

/**
 * The world as the region picker: chosen continents are in colour. The buttons below do the same.
 * It also fills in as the player learns: known countries turn to bronze, silver and gold.
 */
const WorldPicker = memo(function WorldPicker({ picked, small, progress, onToggle }: { picked: RegionId[]; small: boolean; progress: Progress; onToggle: (id: RegionId) => void }) {
  const { paths, spots } = useMemo(() => layout('world', W, H, 6), []);
  return (
    <svg className="world" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <radialGradient id="deep-sea">
          {/* Fades out evenly, without an edge that the eye would catch */}
          {[[0, 1], [0.45, 0.9], [0.65, 0.62], [0.8, 0.3], [0.92, 0.07], [1, 0]].map(([at, a]) => <stop key={at} offset={at} stopColor="var(--deep)" stopOpacity={a} />)}
        </radialGradient>
        {[1, 2, 3].map((n) => (
          <linearGradient key={n} id={`metal${n}`} x2="0.3" y2="1"><stop stopColor={`var(--metal${n})`} /><stop offset="1" stopColor={`var(--metal${n}-low)`} /></linearGradient>
        ))}
      </defs>
      <ellipse className="deep" cx={W / 2} cy={H / 2} rx={W * 0.6} ry={H * 0.72} fill="url(#deep-sea)" />
      {paths.map((p, i) => {
        const c = p.id === GREENLAND.id ? GREENLAND : p.id ? country(p.id) : null;
        return <path key={i} d={p.d} className={`${c && picked.includes(c.region) ? `c${c.color}` : 'rest'} is-${statusOf(progress, p.id)} medal${masteryOf(progress, p.id)}`} onClick={c ? () => onToggle(c.region) : undefined} />;
      })}
      {/* Too small to be seen as they are */}
      {small && [...SMALL].map((id) => {
        const s = spots.get(id);
        return s && <circle key={id} cx={s.x} cy={s.y} r="5" className={`c${country(id).color} is-${statusOf(progress, id)} medal${masteryOf(progress, id)}`} />;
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

/** Shows what a tap gives: the moon by day, the sun by night. */
const ThemeIcon = ({ dark }: { dark: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {dark
      ? <><circle cx="12" cy="12" r="4.500" fill="currentColor" /><path d="M12 2.5v2M12 19.500v2M2.5 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>
      : <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" fill="currentColor" />}
  </svg>
);

const OptionsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h9m6 0h3M3 17h3m6 0h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="15" cy="7" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="9" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  /** How many different countries a round can have now. */
  available: number;
  onStart: () => void;
  onSurprise: () => void;
  /** In the chosen game. */
  progress: Progress;
  known: number;
  /** Only the smallest countries, and whether that can be chosen at all. */
  small: boolean;
  smallOpen: boolean;
  showBrutal: boolean;
  /** Different countries found on the hard level in this mode. */
  hardKnown: number;
  difficult: number;
  onDifficult: () => void;
  onProgress: () => void;
  medals: number;
  onTrophies: () => void;
  onCredits: () => void;
  sound: boolean;
  onSound: () => void;
  onLang: () => void;
}

export function Home({ settings: s, onChange, available, onStart, onSurprise, progress, known, small, smallOpen, showBrutal, hardKnown, difficult, onDifficult, onProgress, medals, onTrophies, onCredits, sound, onSound, onLang }: Props) {
  const all = !small && s.regions.length === regions.length;
  const toggle = (id: RegionId) => {
    const has = s.regions.includes(id);
    // From "whole world" a tap picks just that region, which is what one usually wants
    const picked = all || small ? [id] : has ? s.regions.filter((r) => r !== id) : [...s.regions, id];
    if (picked.length) onChange({ ...s, small: false, regions: regions.filter((r) => picked.includes(r)) });
  };
  const n = Math.min(s.length, available);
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
  const look = (to: 'light' | 'dark') => { changeTheme(to); setShown(theme()); };
  const locked = t.brutalLocked(hardKnown, brutalGoal(s.mode));
  const levelTexts = { easy: t.easyText, hard: t.hardText, brutal: t.brutalText };
  const total = askable(s.mode).length;
  const levels: { id: Level; name: string }[] = [{ id: 'easy', name: t.easy }, { id: 'hard', name: t.hard }, ...(showBrutal ? [{ id: 'brutal' as const, name: t.brutal }] : [])];
  // Drawing 200 countries takes a moment: the buttons answer first and the map follows
  const map = useDeferredValue(useMemo(() => ({ picked: small ? NONE : s.regions, small, progress }), [small, s.regions, progress]));
  const act = useRef(toggle);
  act.current = toggle;
  const [onToggle] = useState(() => (id: RegionId) => act.current(id));  // always the same, or memo would not help
  const world = <WorldPicker {...map} onToggle={onToggle} />;
  const chips = (
    <div className="chips" role="group" aria-label={t.where}>
      <button className="all" aria-pressed={all} onClick={() => onChange({ ...s, small: false, regions: all ? ['europe'] : regions })}>{t.world}</button>
      {regions.map((r) => (
        <button key={r} aria-pressed={!all && !small && s.regions.includes(r)} onClick={() => toggle(r)}>{t.regions[r]}</button>
      ))}
      {smallOpen && (
        <button className="tiny" aria-pressed={small} onClick={() => onChange({ ...s, small: !small })}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="8" r="4" /><circle cx="17.500" cy="11" r="3" /><circle cx="10" cy="18" r="2.5" /></svg>{t.smallOnes}
        </button>
      )}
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
  const start = (
    <div className="start">
      <button className="primary" onClick={onStart}>{s.length === ENDLESS ? t.playEndless : t.play(n)}</button>
      <button className="secondary" onClick={onSurprise}>{t.surprise}<small>{s.length === ENDLESS ? t.endlessCount : t.count(s.length)}</small></button>
    </div>
  );
  const version = <p className="version"><button onClick={onCredits}>{t.about}</button> <span title={__COMMIT__}>{t.version} {__VERSION__}</span></p>;
  return (
    <main className="home">
      <header>
        <h1>{t.gameName}</h1>
        <div className="tools">
          {narrow ? <button className="round-btn options" aria-haspopup="dialog" onClick={() => setOptions(true)} aria-label={t.options}><OptionsIcon /></button> : (<>
            <button className="round-btn lang" lang={t.otherLang.id} onClick={onLang} aria-label={t.otherLang.name}>{t.otherLang.short}</button>
            <button className="round-btn" onClick={() => look(shown === 'dark' ? 'light' : 'dark')} aria-label={shown === 'dark' ? t.toLight : t.toDark}><ThemeIcon dark={shown === 'dark'} /></button>
            <button className="round-btn sound" onClick={onSound} aria-label={sound ? t.soundOn : t.soundOff} aria-pressed={sound}><SoundIcon on={sound} /></button>
          </>)}
        </div>
      </header>

      <ModeSwitch value={s.mode} onPick={(mode) => onChange({ ...s, mode })} />

      {narrow ? (
        <>
          <section className="where">{world}</section>
          <button className="summary" aria-haspopup="dialog" onClick={() => setChanging(true)}>
            <strong>{small ? t.smallOnes : all ? t.world : s.regions.map((r) => t.regions[r]).join(', ')}</strong>
            <span>{levels.find((l) => l.id === s.level)!.name}, {s.length === ENDLESS ? t.endlessCount : t.count(n)}</span>
            <em>{t.change}</em>
          </button>
          {changing && <Sheet label={t.change} onClose={() => setChanging(false)}><section className="where">{world}{chips}</section>{choices}</Sheet>}
        </>
      ) : (
        <><section className="where">{world}{chips}</section>{choices}</>
      )}

      {wide && start}

      <section className="mine">
        <button onClick={onProgress}>
          <strong>{t.myProgress}</strong>
          <span>{t.countriesOf(known, total)}</span>
          <progress value={known} max={total} aria-hidden="true" />
        </button>
        <button onClick={onTrophies}>
          <strong>{t.trophies}</strong>
          <span>{t.medals(medals, MEDALS)}</span>
          <progress value={medals} max={MEDALS} aria-hidden="true" />
        </button>
        {/* On a phone it is on the progress page only */}
        {difficult > 0 && !narrow && (
          <button className="train" onClick={onDifficult}>
            <strong>{t.practiseHard}</strong>
            <span>{t.hardWaiting(difficult)}</span>
          </button>
        )}
      </section>
      {!narrow && version}

      {!wide && start}

      {narrow && options && (
        <Sheet label={t.options} closeText={t.close} onClose={() => setOptions(false)}>
          <section className="settings">
            <div><h2>{t.sounds}</h2><Switch className="sound" label={t.sounds} value={sound ? 'on' : 'off'} onPick={(v) => { if ((v === 'on') !== sound) onSound(); }} options={[{ id: 'on', content: t.on }, { id: 'off', content: t.off }]} /></div>
            <div><h2>{t.look}</h2><Switch label={t.look} value={shown} onPick={look} options={[{ id: 'light', content: t.light }, { id: 'dark', content: t.dark }]} /></div>
            <div><h2>{t.language}</h2><Switch label={t.language} value={t.otherLang.id === 'en' ? 'fi' : 'en'} onPick={(v) => { if (v === t.otherLang.id) onLang(); }} options={[{ id: 'fi', content: 'Suomi' }, { id: 'en', content: 'English' }]} /></div>
          </section>
          {version}
        </Sheet>
      )}
    </main>
  );
}
