import { regions, type RegionId } from '../data';
import { modes, type Mode } from '../data/modes';
import { ENDLESS, type Settings } from '../engine/round';
import { LENGTHS } from '../engine/settings';
import { canMix, type Part } from '../engine/welcome';
import { t } from '../i18n';
import { continentOutline } from './geo';
import { GameIcon, GLOBE, WholeWorld } from './ModeSwitch';
import { Sheet } from './Sheet';
import { Sign } from './Sign';
import { Switch } from './Switch';

/** A continent without any air around it, so that all of them start from the same edge. */
function Shape({ of }: { of: RegionId }) {
  const d = continentOutline(of);
  const n = (d.match(/-?[\d.]+/g) ?? []).map(Number);
  // Far-off islands outside the picture (64 x 60) do not count
  const edges = (from: 0 | 1, size: number) => { const at = n.filter((_, i) => i % 2 === from); return [Math.max(0, Math.min(...at)), Math.min(size, Math.max(...at))] as const; };
  const [[left, right], [top, bottom]] = [edges(0, 64), edges(1, 60)];
  // Alaska may go over the edge, or the rest would be in the middle
  const start = of === 'north-america' ? left + 12 : left;
  return <svg viewBox={`${start} ${top} ${right - start} ${bottom - top}`} aria-hidden="true"><path d={d} /></svg>;
}

/** What is chosen for free play, in tiny pictures on the button that opens it: the game, where, and how many questions. */
export function Chosen({ settings: s }: { settings: Settings }) {
  const all = s.regions.length === regions.length;
  const many = s.regions.length > 2;
  const words = [s.mixed ? t.allMixed : t.modes[s.mode], all ? t.world : s.regions.map((x) => t.regions[x]).join(', '), s.length === ENDLESS ? t.endless : `${t.amount} ${s.length}`];
  return (
    <small className="chosen" title={words.join('\n')} aria-hidden="true">
      <GameIcon game={s.mixed ? 'mix' : s.mode} />
      {all ? <svg viewBox="0 0 24 24">{GLOBE}</svg> : s.regions.slice(0, many ? 1 : 2).map((x) => <Shape key={x} of={x} />)}
      {!all && many && <b>+{s.regions.length - 1}</b>}
      {s.length === ENDLESS ? <Sign of="endless" /> : <b>{s.length}</b>}
    </small>
  );
}

/** From the whole world a tap picks just that region, which is what one usually wants. None is the same as all. */
function toggleRegion(s: Settings, id: RegionId): Settings {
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
  /** The brutal level is open. */
  brutal: boolean;
  onStart: () => void;
}

/** Free play: everything there is to choose about a round but the level, which is on the home page for all playing. What is chosen here stays here. */
export function GameSheet({ parts, next, settings: s, onChange, onStart, onClose }: Choices & { onClose: () => void }) {
  const has = (x: Part) => parts.includes(x);
  const all = s.regions.length === regions.length;
  const set = (x: Partial<Settings>) => onChange({ ...s, ...x });
  const waiting = next && !canMix(parts) ? next : null;
  return (
    <Sheet label={t.freePlay} className="choosing" onClose={onClose} action={<>
      {/* Beside the button, where it is always in sight */}
      {has('choices') && <div className="how-many"><span aria-hidden="true">{t.amount}</span><Switch label={t.howMany} value={s.length} onPick={(length) => set({ length })} options={LENGTHS.map((id) => ({ id, content: id === ENDLESS ? <span role="img" aria-label={t.endless}><Sign of="endless" /></span> : id }))} /></div>}
      <button className="primary" onClick={onStart}><Sign of="play" />{t.play}</button>
    </>}>
      <section>
      <div className="games" role="group" aria-label={t.chooseGame}>
        {canMix(parts) && <button className="of-mix" aria-pressed={Boolean(s.mixed)} onClick={() => set({ mixed: true })}><GameIcon game="mix" />{t.allMixed}</button>}
        {modes.filter(has).map((m) => (
          <button key={m} className={`of-${m}`} aria-pressed={!s.mixed && s.mode === m} onClick={() => set({ mode: m, mixed: false })}><GameIcon game={m} />{t.modes[m]}</button>
        ))}
        {waiting && <p className="to-come"><Sign of="hint" />{t.toNextGame(waiting.left, waiting.mode)}</p>}
      </div>
      </section>
      {has('choices') && (
        <section>
          <h2>{t.where}</h2>
          <div className="chips" role="group" aria-label={t.where}>
            <button className="all" aria-pressed={all} onClick={() => set({ regions })}><WholeWorld /></button>
            {regions.map((r) => <button key={r} aria-pressed={!all && s.regions.includes(r)} onClick={() => onChange(toggleRegion(s, r))}><Shape of={r} /><span>{t.regions[r]}</span></button>)}
          </div>
        </section>
      )}
    </Sheet>
  );
}
