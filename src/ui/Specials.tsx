import type { ReactNode } from 'react';
import type { AllProgress } from '../engine/progress';
import { askedIn, isOpen, knownIn, specials, towards, type SpecialId, type SpecialProgress } from '../engine/specials';
import { trophies, valueOf, type Earned, type Stats } from '../engine/trophies';
import { t } from '../i18n';

const ICONS: Record<SpecialId, ReactNode> = {
  small: <><circle cx="7" cy="8" r="4.500" /><circle cx="17.500" cy="11" r="3.300" /><circle cx="10" cy="18.500" r="2.700" /></>,
  neighbours: <path d="M12 2 6 7v14h5v-5h2v5h5V7ZM1 11l3-2.500V21H1Zm22 0-3-2.500V21h3Z" />,
  states: <path d="M2 3h9v7H2Zm11 0h9v11h-9ZM2 12h9v9H2Zm11 4h9v5h-9Z" />,
};
const nameOf = (x: SpecialId) => (x === 'states' ? t.states : x === 'neighbours' ? t.neighbours : t.smallOnes);
const SMALL_FEAT = trophies.find((x) => x.id === 'small')!;

interface Props { progress: AllProgress; special: SpecialProgress; stats: Stats; earned: Earned; onPlay: (x: SpecialId) => void }

/** The special games: those still locked tell how they open, but not what they are. */
export function Specials({ progress, special, stats, earned, onPlay }: Props) {
  return (
    <section className="specials">
      <h2>{t.specials}</h2>
      {specials.map((x) => {
        const text = t.special[x];
        if (!isOpen(x, earned)) {
          const { n, goal } = towards(x, progress, stats, earned);
          return (
            <div className="special" key={x}>
              <b aria-hidden="true">?</b>
              <p><strong>{text.hint}</strong>{text.opens(n, goal)}{n > 0 && <progress value={n} max={goal} aria-hidden="true" />}</p>
            </div>
          );
        }
        const [known, total] = x !== 'small' ? [knownIn(x, special[x]), askedIn[x].length] : [valueOf(SMALL_FEAT, progress, stats, earned), SMALL_FEAT.goals[2]!];
        return (
          <div className="special" key={x}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[x]}</svg>
            <p><strong>{nameOf(x)}</strong>{text.known(known, total)}</p>
            <button className="primary" onClick={() => onPlay(x)}>{t.play}</button>
          </div>
        );
      })}
    </section>
  );
}

/** Told on the result page when a special game opens. */
export function SpecialOpened({ id, onPlay }: { id: SpecialId; onPlay: () => void }) {
  return (
    <div className="special-open">
      <h2 className="opened">{t.specialOpened(nameOf(id))}</h2>
      <button className="secondary" onClick={onPlay}>{t.tryNow}</button>
    </div>
  );
}
