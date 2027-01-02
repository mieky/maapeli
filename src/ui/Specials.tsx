import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CODES, isOpen, specials, towards, type SpecialId } from '../engine/specials';
import { type Earned, type Everything, type Stats } from '../engine/trophies';
import { t } from '../i18n';
import { Sign } from './Sign';

export const SPECIAL_ICONS: Record<SpecialId, ReactNode> = {
  small: <><circle cx="7" cy="8" r="4.500" /><circle cx="17.500" cy="11" r="3.300" /><circle cx="10" cy="18.500" r="2.700" /></>,
  neighbours: <path d="M12 2 6 7v14h5v-5h2v5h5V7ZM1 11l3-2.500V21H1Zm22 0-3-2.500V21h3Z" />,
  shapes: <path d="M9 2 4 5l1 5-3 4 4 3 1 5 5-2 4 2 1-6 5-3-3-4 1-5-6 1Z" />,
  bigger: <path d="M2 21V3h11v5h5v5h4v8Zm3-3h3v-7h5V6H5Zm6 0h2v-4h-2Zm5 0h3v-2h-3Z" />,
  hello: <path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 5v-5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 5.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm5 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm5 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z" />,
  history: <path d="M5 2h14v3h-1.500c0 3.500-1.500 5-3.500 7 2 2 3.500 3.500 3.500 7H19v3H5v-3h1.500c0-3.500 1.500-5 3.500-7-2-2-3.500-3.500-3.500-7H5Zm4.500 4c.3 1.500 1.200 2.500 2.500 3.800C13.300 8.500 14.200 7.500 14.500 6Z" fillRule="evenodd" />,
  nature: <path fillRule="evenodd" d="M9 2 1 15h22l-5.500-8-2.800 3.500ZM9 6l2 3.200-2 1.600-2-1.600ZM2 17.500c2.500-1.500 4-1.500 6.500 0s4.500 1.500 7 0 4-1.500 6.500 0V21c-2.500-1.500-4-1.500-6.500 0s-4.500 1.500-7 0-4-1.500-6.500 0Z" />,
  states: <path d="M2 3h9v7H2Zm11 0h9v11h-9ZM2 12h9v9H2Zm11 4h9v5h-9Z" />,
};
export const nameOf = (x: SpecialId) => (x === 'states' ? t.states : x === 'neighbours' ? t.neighbours : x === 'shapes' ? t.shapes : x === 'bigger' ? t.bigger : x === 'hello' ? t.hello : x === 'history' ? t.history : x === 'nature' ? t.nature : t.smallOnes);

interface Props { progress: Everything; stats: Stats; earned: Earned; /** A small medal if won, and what the next medal takes. */ medal: (x: SpecialId) => { won: ReactNode; text: string }; onAbout: (x: SpecialId) => void; onPlay: (x: SpecialId) => void; onCode: (code: string) => SpecialId[] | null; /** What a link just opened. */ byLink: { opened: SpecialId[] | null } | null }

/** The special games: those still locked tell how they open, but not what they are. */
export function Specials({ progress, stats, earned, medal, onAbout, onPlay, onCode, byLink }: Props) {
  return (
    <section className="specials">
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
        const { won, text: left } = medal(x);
        return (
          <div className="special" key={x}>
            <button className="about-it" aria-haspopup="dialog" onClick={() => onAbout(x)}>
              <svg className={`badge of-${x}`} viewBox="0 0 24 24" aria-hidden="true">{SPECIAL_ICONS[x]}</svg>
              <span><strong>{nameOf(x).replace(/\S+$/, '')}<span className="last">{nameOf(x).match(/\S+$/)}{won}</span></strong>{left}</span>
            </button>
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

/** The code of an open game, to give to a friend. Where the link cannot be copied the code is enough. */
export function GiveCode({ of }: { of: SpecialId }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(`${location.origin}${location.pathname}#koodi=${CODES[of].toLowerCase()}`).then(() => setCopied(true), () => undefined);
  return (
    <div className="give-code">
      <p>{t.giveCode}<strong>{CODES[of]}</strong></p>
      {navigator.clipboard && <button className="secondary" onClick={copy}>{copied ? t.copied : t.copyLink}</button>}
    </div>
  );
}

/** What the codes are, in a bubble until the next tap. */
function AboutCode() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away); };
  }, [open]);
  return (
    <span className="about-code" ref={box}>
      <button className="link" aria-label={t.whatCode} aria-expanded={open} onClick={() => setOpen(!open)}><Sign of="about" /></button>
      {open && <p className="note above" role="status">{t.aboutCode}</p>}
    </span>
  );
}

/** Opens a game with a code. Out of the way until asked for, and gone once everything is open. */
export function CodeRow({ locked, onCode }: { locked: boolean; onCode: Props['onCode'] }) {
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
      ) : locked && (
        <div className="ask-code">
          <button className="link" onClick={() => { setTold(null); setCode(''); }}>{t.haveCode}</button>
          <AboutCode />
        </div>
      )}
    </div>
  );
}

/** Told on the result page when a special game opens. */
/** A row among what the round brought. */
export function SpecialOpened({ id, onPlay }: { id: SpecialId; onPlay: () => void }) {
  return (
    <li>
      <svg className={`badge of-${id}`} viewBox="0 0 24 24" aria-hidden="true">{SPECIAL_ICONS[id]}</svg>
      <p><strong>{nameOf(id)}</strong>{t.newSpecial}</p>
      <button className="secondary" onClick={onPlay}>{t.tryNow}</button>
    </li>
  );
}
