import { useState } from 'react';
import { regions, type RegionId } from '../data';
import { modes, type Mode } from '../data/modes';
import { brutalGoal } from '../engine/progress';
import { ENDLESS, type Level, type Settings } from '../engine/round';
import { LENGTHS } from '../engine/settings';
import { TO_OPEN, type Part } from '../engine/welcome';
import { t } from '../i18n';
import { GameIcon, WholeWorld } from './ModeSwitch';
import { Sheet } from './Sheet';
import { Sign } from './Sign';
import { Switch } from './Switch';

const Lock = () => <svg className="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10Zm3 0h4V7a2 2 0 0 0-4 0Z" /></svg>;

/** From the whole world a tap picks just that region, which is what one usually wants. None is the same as all. */
export function toggleRegion(s: Settings, id: RegionId): Settings {
  const all = s.regions.length === regions.length;
  const picked = all ? [id] : s.regions.includes(id) ? s.regions.filter((r) => r !== id) : [...s.regions, id];
  return { ...s, regions: picked.length ? regions.filter((r) => picked.includes(r)) : regions };
}

export interface Choices {
  parts: Part[];
  /** How far the next game is; null when there is none to wait for. */
  next: { mode: Mode; left: number } | null;
  settings: Settings;
  onChange: (s: Settings) => void;
  showBrutal: boolean;
  /** Different countries found on the hard level in this game. */
  hardKnown: number;
  /** The games where brutal is open. */
  brutalIn: Mode[];
  onStart: () => void;
}

/** Free play: everything there is to choose about a round. What is chosen here stays here, apart from the level. */
export function GameSheet({ parts, next, settings: s, onChange, showBrutal, hardKnown, brutalIn, onStart, onClose }: Choices & { onClose: () => void }) {
  const [asked, setAsked] = useState<'next' | 'brutal' | null>(null);
  const has = (x: Part) => parts.includes(x);
  const all = s.regions.length === regions.length;
  const set = (x: Partial<Settings>) => { setAsked(null); onChange({ ...s, ...x }); };
  const locked = (l: Level) => l === 'brutal' && (s.mixed ? brutalIn.length === 0 : !brutalIn.includes(s.mode));
  const level = locked(s.level) ? 'hard' : s.level;
  const levels: Level[] = ['easy', 'hard', ...(showBrutal ? ['brutal' as const] : [])];
  const about = { easy: t.easyText, hard: t.hardText, brutal: t.brutalText };
  const waiting = next && !modes.every(has) ? next : null;
  return (
    <Sheet label={t.freePlay} className="choosing" onClose={onClose} action={<button className="primary" onClick={onStart}><Sign of="play" />{t.play}</button>}>
      <section>
      <div className="games" role="group" aria-label={t.chooseGame}>
        {has('mix') && <button className="of-mix" aria-pressed={Boolean(s.mixed)} onClick={() => set({ mixed: true })}><GameIcon game="mix" />{t.allGames}</button>}
        {modes.filter(has).map((m) => (
          <button key={m} className={`of-${m}`} aria-pressed={!s.mixed && s.mode === m} onClick={() => set({ mode: m, mixed: false })}><GameIcon game={m} />{t.modes[m]}</button>
        ))}
        {waiting && <button className="to-come" onClick={() => setAsked('next')}><b aria-label={t.nextGame}>?</b>{TO_OPEN - waiting.left}/{TO_OPEN}</button>}
      </div>
      {asked === 'next' && waiting && <p className="answer" role="status">{t.toNextGame(waiting.left, waiting.mode)}</p>}
      </section>
      {has('choices') && (
        <>
          <section>
          <h2>{t.where}</h2>
          <div className="chips" role="group" aria-label={t.where}>
            <button className="all" aria-pressed={all} onClick={() => set({ regions })}><WholeWorld /></button>
            {regions.map((r) => <button key={r} className={`in-${r}`} aria-pressed={!all && s.regions.includes(r)} onClick={() => onChange(toggleRegion(s, r))}>{t.regions[r]}</button>)}
          </div>
          </section>
          {/* Seldom changed, unlike what is above */}
          <section className="how">
            <h2>{t.how}</h2>
            <div className="row">
              <span>{t.level}</span>
              <Switch label={t.level} value={level} onPick={(level) => (locked(level) ? setAsked('brutal') : set({ level }))} options={levels.map((id) => ({ id, locked: locked(id), content: <>{id === 'brutal' && !locked(id) && <Sign of="brutal" />}{t[id]}{locked(id) && <Lock />}</> }))} />
              <p className="explain" aria-live="polite">{asked === 'brutal' ? t.brutalLocked(hardKnown, brutalGoal(s.mode)) : s.mixed ? t.mixText[level] : about[level][s.mode]}</p>
            </div>
            <div className="row">
              <span>{t.howMany}</span>
              <Switch label={t.howMany} value={s.length} onPick={(length) => set({ length })} options={LENGTHS.map((id) => ({ id, content: id === ENDLESS ? t.endless : id }))} />
            </div>
          </section>
        </>
      )}
    </Sheet>
  );
}
