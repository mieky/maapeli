import { memo, useMemo, useState, type ReactNode } from 'react';
import { country, GREENLAND, regions, type RegionId } from '../data';
import { askable, modes, type Mode } from '../data/modes';
import { brutalGoal } from '../engine/progress';
import { LENGTHS } from '../engine/settings';
import { changeLang, t } from '../i18n';
import { ENDLESS, type Level, type Settings } from '../engine/round';
import { trophies } from '../engine/trophies';
import { layout } from './geo';

const W = 760;
const H = 330;

/** The world as the region picker: chosen continents are in colour. The buttons below do the same. */
const WorldPicker = memo(function WorldPicker({ picked, onToggle }: { picked: RegionId[]; onToggle: (id: RegionId) => void }) {
  const paths = useMemo(() => layout('world', W, H, 6).paths, []);
  return (
    <svg className="world" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {paths.map((p, i) => {
        const c = p.id === GREENLAND.id ? GREENLAND : p.id ? country(p.id) : null;
        return <path key={i} d={p.d} className={c && picked.includes(c.region) ? `c${c.color}` : 'rest'} onClick={c ? () => onToggle(c.region) : undefined} />;
      })}
    </svg>
  );
});

// Drawn like the symbols of a printed map: a place, a flag, a capital
const ICONS: Record<Mode, ReactNode> = {
  landmarks: <path d="M12 2 2 7.500V10h20V7.500ZM4 11.500h3.200V18H4Zm6.400 0h3.200V18h-3.200Zm6.400 0H20V18h-3.200ZM2 19.500h20V22H2Z" />,
  find: <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.400a2.6 2.6 0 0 1 0 5.200Z" />,
  flags: <path d="M5 2h2v1h12l-3 5 3 5H7v9H5Z" />,
  capitals: <path fillRule="evenodd" d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm0 3.700 2 4.500 4.900.5-3.700 3.200 1.100 4.800L12 15.700l-4.300 2.500 1.100-4.800-3.700-3.200 4.900-.5Z" />,
};

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  /** How many different countries a round can have now. */
  available: number;
  onStart: () => void;
  onSurprise: () => void;
  known: number;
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
}

export function Home({ settings: s, onChange, available, onStart, onSurprise, known, hardKnown, difficult, onDifficult, onProgress, medals, onTrophies, onCredits, sound, onSound }: Props) {
  const all = s.regions.length === regions.length;
  const toggle = (id: RegionId) => {
    const has = s.regions.includes(id);
    // From "whole world" a tap picks just that region, which is what one usually wants
    const picked = all ? [id] : has ? s.regions.filter((r) => r !== id) : [...s.regions, id];
    if (picked.length) onChange({ ...s, regions: regions.filter((r) => picked.includes(r)) });
  };
  const n = Math.min(s.length, available);
  const [askedLock, setAskedLock] = useState(false);
  const open = hardKnown >= brutalGoal(s.mode);
  const total = askable(s.mode).length;
  const levels: { id: Level; name: string }[] = [{ id: 'easy', name: t.easy }, { id: 'hard', name: t.hard }, { id: 'brutal', name: t.brutal }];
  return (
    <main className="home">
      <header>
        <h1>Maapeli</h1>
        <div className="tools">
          <button className="round-btn lang" lang={t.otherLang.id} onClick={() => changeLang(t.otherLang.id)} aria-label={t.otherLang.name}>{t.otherLang.short}</button>
          <button className="round-btn" onClick={onSound} aria-label={sound ? t.soundOn : t.soundOff} aria-pressed={sound}>{sound ? '🔊' : '🔇'}</button>
        </div>
      </header>

      <div className="switch modes" role="group" aria-label={t.whatToPractise}>
        {modes.map((m) => (
          <button key={m} aria-pressed={s.mode === m} onClick={() => onChange({ ...s, mode: m })}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[m]}</svg>
            {t.modes[m]}
          </button>
        ))}
      </div>

      <section className="where">
        <WorldPicker picked={s.regions} onToggle={toggle} />
        <div className="chips" role="group" aria-label={t.where}>
          <button className="all" aria-pressed={all} onClick={() => onChange({ ...s, regions: all ? ['europe'] : regions })}>{t.world}</button>
          {regions.map((r) => (
            <button key={r} aria-pressed={!all && s.regions.includes(r)} onClick={() => toggle(r)}>{t.regions[r]}</button>
          ))}
        </div>
      </section>

      <section className="settings">
        <div>
          <h2>{t.level}</h2>
          <div className="switch">
            {levels.map((l) => (
              <button key={l.id} aria-pressed={s.level === l.id} aria-disabled={l.id === 'brutal' && !open} onClick={() => (l.id === 'brutal' && !open ? setAskedLock(true) : (setAskedLock(false), onChange({ ...s, level: l.id })))}>
                {l.name}
                {l.id === 'brutal' && !open && <svg className="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10Zm3 0h4V7a2 2 0 0 0-4 0Z" /></svg>}
              </button>
            ))}
          </div>
          <p aria-live="polite">{askedLock && !open ? t.brutalLocked(hardKnown, brutalGoal(s.mode)) : { easy: t.easyText, hard: t.hardText, brutal: t.brutalText }[s.level][s.mode]}</p>
        </div>
        <div>
          <h2>{t.howMany}</h2>
          <div className="switch">
            {LENGTHS.map((x) => (
              <button key={x} aria-pressed={s.length === x} onClick={() => onChange({ ...s, length: x })}>{x === ENDLESS ? t.endless : x}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="mine">
        <button onClick={onProgress}>
          <strong>{t.myProgress}</strong>
          <span>{t.countriesOf(known, total)}</span>
          <progress value={known} max={total} aria-hidden="true" />
        </button>
        <button onClick={onTrophies}>
          <strong>{t.trophies}</strong>
          <span>{t.medals(medals, trophies.length * 3)}</span>
          <progress value={medals} max={trophies.length * 3} aria-hidden="true" />
        </button>
        {difficult > 0 && (
          <button className="train" onClick={onDifficult}>
            <strong>{t.practiseHard}</strong>
            <span>{t.hardWaiting(difficult)}</span>
          </button>
        )}
      </section>
      <p className="version"><button onClick={onCredits}>{t.credits}</button> {t.version} {__VERSION__}</p>

      <div className="start">
        <button className="primary" onClick={onStart}>{s.length === ENDLESS ? t.playEndless : t.play(n)}</button>
        <button className="secondary" onClick={onSurprise}>{t.surprise}</button>
      </div>
    </main>
  );
}
