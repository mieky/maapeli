import { useMemo } from 'react';
import { countries, regions, type RegionId } from '../data';
import { askable, modes, type Mode } from '../data/modes';
import { LENGTHS } from '../engine/settings';
import { t } from '../i18n';
import { ENDLESS, pool, type Level, type Settings } from '../engine/round';
import { layout } from './geo';

function Silhouette({ region }: { region: RegionId }) {
  const d = useMemo(() => {
    const own = new Set(countries.filter((c) => c.region === region).map((c) => c.id));
    return layout(region, 120, 90, 4).paths.filter((p) => own.has(p.id)).map((p) => p.d).join('');
  }, [region]);
  return <svg viewBox="0 0 120 90" aria-hidden="true"><path d={d} /></svg>;
}

const ICONS: Record<Mode, string> = { find: '🗺️', flags: '🚩', capitals: '🏛️' };

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onStart: () => void;
  known: number;
  difficult: number;
  onDifficult: () => void;
  onProgress: () => void;
  sound: boolean;
  onSound: () => void;
}

export function Home({ settings: s, onChange, onStart, known, difficult, onDifficult, onProgress, sound, onSound }: Props) {
  const all = s.regions.length === regions.length;
  const toggle = (id: RegionId) => {
    const has = s.regions.includes(id);
    // From "whole world" a tap picks just that region, which is what one usually wants
    const picked = all ? [id] : has ? s.regions.filter((r) => r !== id) : [...s.regions, id];
    if (picked.length) onChange({ ...s, regions: regions.filter((r) => picked.includes(r)) });
  };
  const n = Math.min(s.length, pool(s).length);
  const levels: { id: Level; name: string; text: string }[] = [
    { id: 'easy', name: t.easy, text: t.easyText[s.mode] },
    { id: 'hard', name: t.hard, text: t.hardText[s.mode] },
  ];
  return (
    <main className="home">
      <header>
        <h1>Maapeli</h1>
        <button className="round-btn" onClick={onSound} aria-label={sound ? t.soundOn : t.soundOff} aria-pressed={sound}>{sound ? '🔊' : '🔇'}</button>
      </header>

      <h2>{t.whatToPractise}</h2>
      <div className="regions modes">
        {modes.map((m) => (
          <button key={m} className="region" aria-pressed={s.mode === m} onClick={() => onChange({ ...s, mode: m })}>
            <i aria-hidden="true">{ICONS[m]}</i>
            <span>{t.modes[m]}</span>
          </button>
        ))}
      </div>

      <div className="row shortcuts">
        <button className="option" onClick={onProgress}>
          <strong>{t.myProgress}</strong>
          <small>{t.youKnow(known, askable(s.mode).length)}</small>
        </button>
        <button className="option" onClick={onDifficult} disabled={difficult === 0}>
          <strong>{t.practiseHard}</strong>
          <small>{t.hardWaiting(difficult)}</small>
        </button>
      </div>

      <h2>{t.where}</h2>
      <div className="regions">
        {regions.map((r) => (
          <button key={r} className="region" aria-pressed={s.regions.includes(r)} onClick={() => toggle(r)}>
            <Silhouette region={r} />
            <span>{t.regions[r]}</span>
          </button>
        ))}
      </div>
      <button className="option wide" aria-pressed={all} onClick={() => onChange({ ...s, regions: all ? ['europe'] : regions })}>
        {t.world}
      </button>

      <h2>{t.level}</h2>
      <div className="row">
        {levels.map((l) => (
          <button key={l.id} className="option" aria-pressed={s.level === l.id} onClick={() => onChange({ ...s, level: l.id })}>
            <strong>{l.name}</strong>
            <small>{l.text}</small>
          </button>
        ))}
      </div>

      <h2>{t.howMany}</h2>
      <div className="row">
        {LENGTHS.map((x) => (
          <button key={x} className="option" aria-pressed={s.length === x} onClick={() => onChange({ ...s, length: x })}>{x === ENDLESS ? <><strong>∞</strong><small>{t.endless}</small></> : <strong>{x}</strong>}</button>
        ))}
      </div>

      <div className="start">
        <button className="primary" onClick={onStart}>{s.length === ENDLESS ? t.playEndless : t.play(n)}</button>
      </div>
      <p className="version">{t.version} {__VERSION__}</p>
    </main>
  );
}
