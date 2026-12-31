import { useState, type FormEvent, type ReactNode } from 'react';
import type { AllProgress } from '../engine/progress';
import { askedIn, isOpen, knownIn, specials, towards, type SpecialId, type SpecialProgress } from '../engine/specials';
import { trophies, valueOf, type Earned, type Stats } from '../engine/trophies';
import { t } from '../i18n';

const ICONS: Record<SpecialId, ReactNode> = {
  small: <><circle cx="7" cy="8" r="4.500" /><circle cx="17.500" cy="11" r="3.300" /><circle cx="10" cy="18.500" r="2.700" /></>,
  neighbours: <path d="M12 2 6 7v14h5v-5h2v5h5V7ZM1 11l3-2.500V21H1Zm22 0-3-2.500V21h3Z" />,
  shapes: <path d="M9 2 4 5l1 5-3 4 4 3 1 5 5-2 4 2 1-6 5-3-3-4 1-5-6 1Z" />,
  states: <path d="M2 3h9v7H2Zm11 0h9v11h-9ZM2 12h9v9H2Zm11 4h9v5h-9Z" />,
};
const nameOf = (x: SpecialId) => (x === 'states' ? t.states : x === 'neighbours' ? t.neighbours : x === 'shapes' ? t.shapes : t.smallOnes);
const SMALL_FEAT = trophies.find((x) => x.id === 'small')!;

interface Props { progress: AllProgress; special: SpecialProgress; stats: Stats; earned: Earned; onPlay: (x: SpecialId) => void; onCode: (code: string) => SpecialId[] | null; /** What a link just opened. */ byLink: { opened: SpecialId[] | null } | null }

/** The special games: those still locked tell how they open, but not what they are. */
export function Specials({ progress, special, stats, earned, onPlay, onCode, byLink }: Props) {
  return (
    <section className="specials">
      <h2>{t.specials}</h2>
      {byLink && <Told opened={byLink.opened} />}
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
      <CodeRow locked={specials.some((x) => !isOpen(x, earned))} onCode={onCode} />
    </section>
  );
}

const Told = ({ opened }: { opened: SpecialId[] | null }) => (
  <p className={`told ${opened ? 'done' : 'problem'}`} role="status">{!opened ? t.codeWrong : opened.length > 0 ? t.codeOpened(opened.map(nameOf)) : t.codeUsed}</p>
);

/** Opens a game with a code. Out of the way until asked for, and gone once everything is open. */
function CodeRow({ locked, onCode }: { locked: boolean; onCode: Props['onCode'] }) {
  const [code, setCode] = useState<string | null>(null);
  const [told, setTold] = useState<{ opened: SpecialId[] | null } | null>(null);
  const open = (e: FormEvent) => {
    e.preventDefault();
    const ids = onCode(code ?? '');
    setTold({ opened: ids });
    if (ids) setCode(null);
  };
  return (
    <div className="code-row">
      {told && <Told opened={told.opened} />}
      {code !== null ? (
        <form onSubmit={open}>
          <input value={code} onChange={(e) => { setCode(e.target.value); setTold(null); }} aria-label={t.code} placeholder={t.code} autoFocus maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go" />
          <button className="primary" disabled={code.trim() === ''}>{t.openCode}</button>
        </form>
      ) : locked && <button className="special code-open" onClick={() => { setTold(null); setCode(''); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7a5 5 0 1 0 4.600 7H15v3h3v-3h4v-4h-9.400A5 5 0 0 0 8 7Zm0 3.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Z" /></svg>
        <span><strong>{t.haveCode}</strong>{t.codeText}</span>
      </button>}
    </div>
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
