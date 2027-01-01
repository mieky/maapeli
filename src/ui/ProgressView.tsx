import { factsOf, moreOf, triviaOf } from '../i18n/facts';
import { useMemo, useState } from 'react';
import { landmarksIn } from '../data/landmarks';
import { regions, type RegionId } from '../data';
import { askable, type Mode } from '../data/modes';
import { capitalName, countryName, landmarkName, t } from '../i18n';
import { countCountries, masteryOf, statusOf, type Progress, type Status } from '../engine/progress';
import { Flag } from './Country';
import { Who } from './Players';
import type { MapId } from './geo';
import { ModeSwitch, WholeWorld } from './ModeSwitch';
import { MapView, type Mark } from './MapView';

interface Props {
  /** The games that are open. */
  open: Mode[]; mode: Mode; onMode: (m: Mode) => void; progress: Progress; onBack: () => void; /** Countries unsure in any of the games. */ unsureIn: (where: RegionId[]) => number; onStrengthen: (where: RegionId[]) => void }

export function ProgressView({ open, mode, onMode, progress, onBack, unsureIn, onStrengthen }: Props) {
  const [map, setMap] = useState<Exclude<MapId, 'us'>>('world');
  const [selected, setSelected] = useState<string | null>(null);
  const region = map === 'world' ? undefined : map;
  const shown = useMemo(() => askable(mode).filter((c) => !region || c.region === region), [mode, region]);
  const active = useMemo(() => new Set(shown.map((c) => c.id)), [shown]);
  const marks = useMemo(() => {
    const m: Record<string, Mark> = {};
    for (const c of shown) m[c.id] = c.id === selected ? 'selected' : statusOf(progress, c.id);
    return m;
  }, [shown, progress, selected]);
  const where = region ? [region] : regions;
  const waiting = unsureIn(where);
  const n = (s: Status) => countCountries(progress, mode, s, region);
  const tabs: { id: typeof map; name: string }[] = [{ id: 'world', name: t.world }, ...regions.map((id) => ({ id, name: t.regions[id] }))];

  return (
    <main className="game progress">
      <header>
        <button className="round-btn" onClick={onBack} aria-label={t.back}>←</button>
        <div className="ask">
          {/* What the number is about: it follows both choices below */}
          <span>{t.modes[mode]}, {region ? t.regions[region] : t.world.toLowerCase()}</span>
          <h1>{t.iKnow(n('known'), shown.length)}</h1>
        </div>
        <ModeSwitch open={open} value={mode} onPick={(m) => { onMode(m); setSelected(null); }} />
        <nav className="tabs">
          {tabs.map((tab) => (
            <button key={tab.id} className={tab.id === 'world' ? 'all' : undefined} aria-pressed={map === tab.id} onClick={() => { setMap(tab.id); setSelected(null); }}>{tab.id === 'world' ? <WholeWorld /> : tab.name}</button>
          ))}
        </nav>
        <Who />
      </header>
      <MapView map={map} active={active} marks={marks} focus={null} resetKey={0} hoverNames onTap={([id]) => setSelected(id && id !== selected ? id : null)} onEmpty={() => setSelected(null)} />
      <footer className={selected ? 'with-facts' : undefined}>
        {selected
          ? (
            <div className="about">
              <Flag id={selected} alt="" />
              <p><strong>{countryName(selected)}</strong>{mode === 'landmarks' && landmarksIn(selected).length > 0 ? `: ${landmarksIn(selected).map((l) => landmarkName(l.id)).join(', ')}` : capitalName(selected) && `, ${capitalName(selected)}`}<br />{t.mastery[masteryOf(progress, selected)] || t.status[statusOf(progress, selected)]}<span className="hint"> {t.nextMastery[masteryOf(progress, selected)]}</span></p>
              <div className="facts">
                <p>{moreOf(selected) || triviaOf(selected)}</p>
                <ul>{factsOf(selected).map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            </div>
          )
          : (
            <ul className="legend">
              <li className="known">{t.legend.known(n('known'))}</li>
              <li className="learning">{t.legend.learning(n('learning'))}</li>
              <li className="unseen">{t.legend.unseen(n('unseen'))}</li>
            </ul>
          )}
        <button className="primary train" disabled={waiting === 0} onClick={() => onStrengthen(where)}>{t.strengthen}<small>{t.unsureIn(waiting)}</small></button>
      </footer>
    </main>
  );
}
