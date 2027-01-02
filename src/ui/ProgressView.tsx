import { useMemo, useState } from 'react';
import { regions, type RegionId } from '../data';
import { askable, type Mode } from '../data/modes';
import { countCountries, statusOf, together, type AllProgress, type Status } from '../engine/progress';
import { t } from '../i18n';
import { isArea } from '../i18n/areas';
import { AreaSheet, CountrySheet } from './CountrySheet';
import { PageHeader } from './Header';
import { MapView, type Mark } from './MapView';
import { ModeSwitch, WholeWorld } from './ModeSwitch';
import { Who } from './Players';

interface Props {
  /** The games that are open. */
  open: Mode[];
  progress: AllProgress;
  onBack: () => void;
  /** Countries unsure in any of these games. */
  unsureIn: (games: Mode[], where: RegionId[]) => number;
  onStrengthen: (games: Mode[], where: RegionId[]) => void;
}

/** What the player knows: the map, the continents, and a round of what is unsure. */
export function ProgressView({ open, progress: all, onBack, unsureIn, onStrengthen }: Props) {
  const [region, setRegion] = useState<RegionId | null>(null);
  const [game, setGame] = useState<Mode | 'mix'>('mix');
  const [selected, setSelected] = useState<string | null>(null);
  const [onlyMap, setOnlyMap] = useState(false);
  const mode = game === 'mix' ? 'find' : game;  // which countries there are: on the map all of them
  const progress = useMemo(() => (game === 'mix' ? together(all, open) : all[game]), [all, open.join(), game]);
  const shown = useMemo(() => askable(mode).filter((c) => !region || c.region === region), [mode, region]);
  const active = useMemo(() => new Set(shown.map((c) => c.id)), [shown]);
  const marks = useMemo(() => Object.fromEntries(shown.map((c): [string, Mark] => [c.id, c.id === selected ? 'selected' : statusOf(progress, c.id)])), [shown, progress, selected]);
  const where = region ? [region] : regions;
  const games = game === 'mix' ? open : [game];
  const gameName = game === 'mix' ? t.allGames : t.modes[game];
  const waiting = unsureIn(games, where);
  const n = (s: Status, r = region) => countCountries(progress, mode, s, r ?? undefined);
  const sizeOf = (r: RegionId) => askable(mode).filter((c) => c.region === r).length;

  return (
    <main className={`game knowing${onlyMap ? ' only-map' : ''}`}>
      {/* What the number is about follows both choices */}
      <PageHeader icon="progress" title={t.myProgress} count={[t.countriesOf(n('known'), shown.length), region && t.regions[region], game !== 'mix' && t.modes[game]].filter(Boolean).join(', ')} onBack={onBack}>
        <Who />
      </PageHeader>
      {open.length > 1 && <ModeSwitch open={open} value={game} onPick={setGame} />}
      <div className="lands">
        <MapView map={region ?? 'world'} active={active} marks={marks} focus={null} resetKey={0} lands hoverNames areas onTap={([id]) => setSelected(id ?? null)} />
        {region && <button className="secondary whole" aria-label={t.world} onClick={() => setRegion(null)}><WholeWorld /></button>}
        <button className="fold" aria-expanded={!onlyMap} aria-label={onlyMap ? t.showList : t.onlyMap} onClick={() => setOnlyMap(!onlyMap)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
      </div>
      <div className="below">
        <ul className={`legend${region ? ` land-${region}` : ''}`}>
          <li className="known">{t.legend.known(n('known'))}</li>
          <li className="learning">{t.legend.learning(n('learning'))}</li>
          <li className="unseen">{t.legend.unseen(n('unseen'))}</li>
        </ul>
        <div className="continents">
          {regions.map((r) => (
            <button key={r} className={`land-${r}${n('known', r) === sizeOf(r) ? ' complete' : ''}`} aria-pressed={region === r} onClick={() => setRegion(region === r ? null : r)}>
              <strong>{t.regions[r]}</strong>
              <progress value={n('known', r)} max={sizeOf(r)} aria-hidden="true" /><span>{n('known', r)}/{sizeOf(r)}</span>
            </button>
          ))}
        </div>
        <button className="primary" disabled={waiting === 0} onClick={() => onStrengthen(games, where)}>{t.strengthen}<small>{t.unsureIn(gameName, waiting)}</small></button>
      </div>
      {selected && isArea(selected) && <AreaSheet id={selected} onClose={() => setSelected(null)} />}
      {selected && !isArea(selected) && <CountrySheet id={selected} open={open} progress={all} onClose={() => setSelected(null)} />}
    </main>
  );
}
