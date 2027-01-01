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

/** From the whole world a tap picks just that region, which is what one usually wants. Without any the game chooses. */
export function toggleRegion(s: Settings, id: RegionId): Settings {
  const all = s.auto || s.regions.length === regions.length;
  const picked = all ? [id] : s.regions.includes(id) ? s.regions.filter((r) => r !== id) : [...s.regions, id];
  return picked.length ? { ...s, auto: false, regions: regions.filter((r) => picked.includes(r)) } : { ...s, auto: true };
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
  onSpecials: (() => void) | undefined;
  onStart: () => void;
}

/** Everything there is to choose about a round, in one place. */
export function GameSheet({ parts, next, settings: s, onChange, showBrutal, hardKnown, onSpecials, onStart, onClose }: Choices & { onClose: () => void }) {
  const [asked, setAsked] = useState<'next' | 'brutal' | null>(null);
  const has = (x: Part) => parts.includes(x);
  const all = !s.auto && s.regions.length === regions.length;
  const set = (x: Partial<Settings>) => { setAsked(null); onChange({ ...s, ...x }); };
  const locked = (l: Level) => l === 'brutal' && hardKnown < brutalGoal(s.mode);
  const levels: Level[] = ['easy', 'hard', ...(showBrutal ? ['brutal' as const] : [])];
  const about = { easy: t.easyText, hard: t.hardText, brutal: t.brutalText };
  const waiting = next && !modes.every(has) ? next : null;
  return (
    <Sheet label={t.chooseGame} className="choosing" onClose={onClose} action={<button className="primary" onClick={onStart}><Sign of="play" />{t.play}</button>}>
      <section>
      <div className="games" role="group" aria-label={t.chooseGame}>
        {has('mix') && <button className="of-mix" aria-pressed={Boolean(s.mixed)} onClick={() => set({ mixed: true })}><GameIcon game="mix" />{t.allGames}</button>}
        {modes.filter(has).map((m) => (
          <button key={m} className={`of-${m}`} aria-pressed={!s.mixed && s.mode === m} onClick={() => set({ mode: m, mixed: false })}><GameIcon game={m} />{t.modes[m]}</button>
        ))}
        {waiting && <button className="to-come" onClick={() => setAsked('next')}><b aria-label={t.nextGame}>?</b>{TO_OPEN - waiting.left}/{TO_OPEN}</button>}
        {onSpecials && <button className="of-specials" onClick={onSpecials}><GameIcon game="specials" />{t.specials}</button>}
      </div>
      {asked === 'next' && waiting && <p className="answer" role="status">{t.toNextGame(waiting.left, waiting.mode)}</p>}
      </section>
      {has('choices') && (
        <>
          <section>
          <h2>{t.where}</h2>
          <div className="chips" role="group" aria-label={t.where}>
            <button className="all" aria-pressed={Boolean(s.auto)} onClick={() => set({ auto: true })}>{t.gameChooses}</button>
            <button className="all" aria-pressed={all} onClick={() => set(all ? { auto: true } : { auto: false, regions })}><WholeWorld /></button>
            {regions.map((r) => <button key={r} className={`in-${r}`} aria-pressed={!s.auto && !all && s.regions.includes(r)} onClick={() => onChange(toggleRegion(s, r))}>{t.regions[r]}</button>)}
          </div>
          {s.auto && <p className="explain">{t.gameChoosesText}</p>}
          </section>
          {/* Seldom changed, unlike what is above */}
          <section className="how">
            <h2>{t.how}</h2>
            <div className="row">
              <span>{t.level}</span>
              <Switch label={t.level} value={s.level} onPick={(level) => (locked(level) ? setAsked('brutal') : set({ level }))} options={levels.map((id) => ({ id, locked: locked(id), content: <>{t[id]}{locked(id) && <Lock />}</> }))} />
              <p className="explain" aria-live="polite">{asked === 'brutal' ? t.brutalLocked(hardKnown, brutalGoal(s.mode)) : s.mixed ? t.mixText[s.level] : about[s.level][s.mode]}</p>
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
