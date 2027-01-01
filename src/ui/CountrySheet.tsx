import { landmarksIn } from '../data/landmarks';
import { askable, type Mode } from '../data/modes';
import { masteryOf, statusOf, type AllProgress } from '../engine/progress';
import { capitalName, countryName, landmarkName, t } from '../i18n';
import { factsOf, moreOf, triviaOf } from '../i18n/facts';
import { Flag } from './Country';
import { GameIcon } from './ModeSwitch';
import { Sheet } from './Sheet';

/** A country on the progress page: what it is like, and how well it is known in each game. */
export function CountrySheet({ id, open, progress, onClose }: { id: string; open: Mode[]; progress: AllProgress; onClose: () => void }) {
  const capital = capitalName(id);
  const sights = open.includes('landmarks') ? landmarksIn(id).map((l) => landmarkName(l.id)) : [];
  return (
    <Sheet label={countryName(id)} className="country" onClose={onClose}>
      <div className="facts">
        <Flag id={id} alt="" />
        <ul>
          {capital && <li>{t.capital}: {capital}</li>}
          {factsOf(id).map((f) => <li key={f}>{f}</li>)}
        </ul>
      </div>
      <p>{moreOf(id) || triviaOf(id)}</p>
      {sights.length > 0 && <p>{t.landmark}: {sights.join(', ')}</p>}
      <ul className="in-games">
        {open.filter((m) => askable(m).some((c) => c.id === id)).map((m) => (
          <li key={m} className={`of-${m} is-${statusOf(progress[m], id)}`}><GameIcon game={m} /><strong>{t.modes[m]}</strong><span>{t.mastery[masteryOf(progress[m], id)] || t.status[statusOf(progress[m], id)]}</span></li>
        ))}
      </ul>
    </Sheet>
  );
}
