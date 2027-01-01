import { landmarksIn } from '../data/landmarks';
import { askable, type Mode } from '../data/modes';
import { masteryOf, statusOf, type AllProgress } from '../engine/progress';
import { capitalName, countryName, landmarkName, t } from '../i18n';
import { factsOf, moreOf, triviaOf } from '../i18n/facts';
import { Flag } from './Country';
import { GameIcon } from './ModeSwitch';
import { Sheet } from './Sheet';
import { Sign } from './Sign';

/** A medal small enough for a row: only the metal tells them apart. */
const Medal = ({ tier }: { tier: number }) => (
  <svg className={`medal tier${tier}`} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 1h5l2 4 2-4h5l-4.500 9h-5Z" /><circle cx="12" cy="15.500" r="7" /></svg>
);

/** A country on the progress page: what it is like, and how well it is known in each game. */
export function CountrySheet({ id, open, progress, onClose }: { id: string; open: Mode[]; progress: AllProgress; onClose: () => void }) {
  const capital = capitalName(id);
  const sights = open.includes('landmarks') ? landmarksIn(id).map((l) => landmarkName(l.id)) : [];
  return (
    <Sheet label={countryName(id)} className="country" onClose={onClose}>
      <dl className="facts">
        <Flag id={id} alt="" />
        {[...(capital ? [[t.capital, capital] as const] : []), ...factsOf(id), ...(sights.length > 0 ? [[t.landmark, sights.join(', ')] as const] : [])].map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <p className="more"><Sign of="hint" />{moreOf(id) || triviaOf(id)}</p>
      <ul className="in-games">
        {open.filter((m) => askable(m).some((c) => c.id === id)).map((m) => {
          const [status, tier] = [statusOf(progress[m], id), masteryOf(progress[m], id)];
          return (
            <li key={m} className={`of-${m}`}>
              <GameIcon game={m} /><strong>{t.modes[m]}</strong>
              <span className={`is-${status}`}>{t.tiers[tier] || t.status[status]}{tier > 0 && <Medal tier={tier} />}</span>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
