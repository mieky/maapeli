import { useMemo, useState } from 'react';
import { countries, regions } from '../data';
import { countryName, t } from '../i18n';
import { countCountries, difficult, statusOf, type Progress, type Status } from '../engine/progress';
import type { MapId } from './geo';
import { MapView, type Mark } from './MapView';

interface Props { progress: Progress; onBack: () => void; onPractise: () => void }

export function ProgressView({ progress, onBack, onPractise }: Props) {
  const [map, setMap] = useState<MapId>('world');
  const [selected, setSelected] = useState<string | null>(null);
  const region = map === 'world' ? undefined : map;
  const shown = useMemo(() => countries.filter((c) => !region || c.region === region), [region]);
  const active = useMemo(() => new Set(shown.map((c) => c.id)), [shown]);
  const marks = useMemo(() => {
    const m: Record<string, Mark> = {};
    for (const c of shown) m[c.id] = c.id === selected ? 'selected' : statusOf(progress, c.id);
    return m;
  }, [shown, progress, selected]);
  const n = (s: Status) => countCountries(progress, s, region);
  const tabs: { id: MapId; name: string }[] = [{ id: 'world', name: t.world }, ...regions.map((id) => ({ id, name: t.regions[id] }))];

  return (
    <main className="game progress">
      <header>
        <button className="round-btn" onClick={onBack} aria-label={t.back}>←</button>
        <div className="ask">
          <span>{t.myProgress}</span>
          <h1>{t.countriesOf(n('known'), shown.length)}</h1>
        </div>
        <nav className="tabs">
          {tabs.map((tab) => (
            <button key={tab.id} aria-pressed={map === tab.id} onClick={() => { setMap(tab.id); setSelected(null); }}>{tab.name}</button>
          ))}
        </nav>
      </header>
      <MapView map={map} active={active} marks={marks} focus={null} resetKey={0} onTap={(ids) => setSelected(ids[ids.length - 1] ?? null)} />
      <footer>
        {selected
          ? <p><strong>{countryName(selected)}</strong><br />{t.status[statusOf(progress, selected)]}</p>
          : (
            <ul className="legend">
              <li className="known">{t.legend.known(n('known'))}</li>
              <li className="learning">{t.legend.learning(n('learning'))}</li>
              <li className="unseen">{t.legend.unseen(n('unseen'))}</li>
            </ul>
          )}
        {difficult(progress).length > 0 && <button className="primary" onClick={onPractise}>{t.practiseHard}</button>}
      </footer>
    </main>
  );
}
