import { Fragment, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Mode } from '../data/modes';
import { CODES, isOpen, specials, towards, type SpecialId } from '../engine/specials';
import { type Earned, type Everything, type Stats } from '../engine/trophies';
import { t } from '../i18n';
import { useAway } from './keys';
import { ICONS } from './ModeSwitch';
import { Sign } from './Sign';

export const SPECIAL_ICONS: Record<SpecialId, ReactNode> = {
  small: <><circle cx="7" cy="8" r="4.500" /><circle cx="17.500" cy="11" r="3.300" /><circle cx="10" cy="18.500" r="2.700" /></>,
  neighbours: <path d="M12 2 6 7v14h5v-5h2v5h5V7ZM1 11l3-2.500V21H1Zm22 0-3-2.500V21h3Z" />,
  shapes: <path d="M9 2 4 5l1 5-3 4 4 3 1 5 5-2 4 2 1-6 5-3-3-4 1-5-6 1Z" />,
  bigger: <path d="M2 21V3h11v5h5v5h4v8Zm3-3h3v-7h5V6H5Zm6 0h2v-4h-2Zm5 0h3v-2h-3Z" />,
  hello: <path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 5v-5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 5.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm5 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm5 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z" />,
  history: <path d="M5 2h14v3h-1.500c0 3.500-1.500 5-3.500 7 2 2 3.500 3.500 3.500 7H19v3H5v-3h1.500c0-3.500 1.500-5 3.500-7-2-2-3.500-3.500-3.500-7H5Zm4.500 4c.3 1.500 1.200 2.500 2.500 3.800C13.300 8.500 14.200 7.500 14.500 6Z" fillRule="evenodd" />,
  islands: <path d="M13 8.500c1.800-.8 4.300-.3 6 2.500-2.200-.9-4-.9-5.400-.2 1.300 1.200 1.900 3 1.300 5.200-.9-1.900-1.900-3.100-3-3.800-.4 1.500-.5 3-.4 4.800 3.700.1 6.800 1.300 8.500 3H4c1.400-1.500 3.400-2.500 5.700-2.900 0-2.200.2-4 .8-5.500-1.600 0-3.200.9-4.700 2.700-.3-2.500.8-4.300 2.600-5-1.500-.5-3.200-.3-5.100.7C4.500 7 7.200 6.100 9.700 7c-.4-1.500-1.300-2.700-2.900-3.700 2.900-.4 5 .8 5.600 2.900C13.300 4.600 15 3.800 17.300 4c-2 1-3.400 2.400-4.300 4.500Z" />,
  nature: <path fillRule="evenodd" d="M9 2 1 15h22l-5.500-8-2.800 3.500ZM9 6l2 3.200-2 1.600-2-1.600ZM2 17.500c2.500-1.500 4-1.500 6.500 0s4.500 1.500 7 0 4-1.500 6.500 0V21c-2.500-1.500-4-1.500-6.500 0s-4.500 1.500-7 0-4-1.500-6.500 0Z" />,
  states: <path d="M2 3h9v7H2Zm11 0h9v11h-9ZM2 12h9v9H2Zm11 4h9v5h-9Z" />,
};
export const nameOf = (x: SpecialId) => (x === 'small' ? t.smallOnes : t[x]);

/** What a code opened that was not open yet; null when it was no code. */
export type Told = SpecialId[] | null;

/** The symbol of a game on its colour. */
export const Badge = ({ of }: { of: Mode | SpecialId }) => <svg className={`badge of-${of}`} viewBox="0 0 24 24" aria-hidden="true">{{ ...ICONS, ...SPECIAL_ICONS }[of]}</svg>;

interface Props { progress: Everything; stats: Stats; earned: Earned; /** A small medal if won, and what the next medal takes. */ medal: (x: SpecialId) => { won: ReactNode; text: string }; onAbout: (x: SpecialId) => void; onPlay: (x: SpecialId) => void; onCode: (code: string) => Told; /** What a link just did; undefined when there was none. */ byLink: Told | undefined }

/** The special games: those still locked tell how they open, but not what they are. */
export function Specials({ progress, stats, earned, medal, onAbout, onPlay, onCode, byLink }: Props) {
  const open = specials.filter((x) => isOpen(x, earned));
  const locked = specials.filter((x) => !open.includes(x));
  return (
    <section className="specials">
      {byLink !== undefined && <CodeTold opened={byLink} />}
      {[...open, ...locked].map((x, i) => {
        const text = t.special[x];
        if (i >= open.length) {
          const { n, goal } = towards(x, progress, stats, earned);
          return (
            <Fragment key={x}>
              {i > 0 && i === open.length && <i className="between" />}
              <div className="special">
                <b aria-hidden="true">?</b>
                <p><strong>{text.hint}</strong>{text.opens(n, goal)}{n > 0 && <progress value={n} max={goal} aria-hidden="true" />}</p>
              </div>
            </Fragment>
          );
        }
        const { won, text: left } = medal(x);
        return (
          <div className="special" key={x}>
            <button className="about-it" aria-haspopup="dialog" onClick={() => onAbout(x)}>
              <Badge of={x} />
              <span><strong>{nameOf(x).replace(/\S+$/, '')}<span className="last">{nameOf(x).match(/\S+$/)}{won}</span></strong>{left}</span>
            </button>
            <button className="primary" onClick={() => onPlay(x)}>{t.play}</button>
          </div>
        );
      })}
      <CodeRow locked={locked.length > 0} onCode={onCode} />
    </section>
  );
}

const CodeTold = ({ opened }: { opened: Told }) => (
  <p className={`told ${opened ? 'done' : 'problem'}`} role="status">{!opened ? t.codeWrong : opened.length > 0 ? t.codeOpened(opened.map(nameOf)) : t.codeUsed}</p>
);

/** The code of an open game, to give to a friend. Where the link cannot be copied the code is enough. */
export function GiveCode({ of }: { of: SpecialId }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(`${location.origin}${location.pathname}#koodi=${CODES[of].toLowerCase()}`).then(() => setCopied(true), () => undefined);
  return (
    <div className="give-code">
      <p><strong>{CODES[of]}</strong></p>
      {navigator.clipboard && <button className="secondary" onClick={copy}>{copied ? t.copied : t.copyLink}</button>}
    </div>
  );
}

/** What the codes are, in a bubble until the next tap. */
function AboutCode() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useAway(box, open, () => setOpen(false));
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
  const [told, setTold] = useState<Told | undefined>();
  const open = (e: FormEvent) => {
    e.preventDefault();
    const ids = onCode(code ?? '');
    setTold(ids);
    if (ids) setCode(null);
  };
  return (
    <div className="code-row">
      {told !== undefined && <CodeTold opened={told} />}
      {code !== null ? (
        <form onSubmit={open}>
          <input value={code} onChange={(e) => { setCode(e.target.value); setTold(undefined); }} aria-label={t.code} placeholder={t.code} autoFocus maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go" />
          <button className="primary" disabled={code.trim() === ''}>{t.openCode}</button>
        </form>
      ) : locked && (
        <div className="ask-code">
          <button className="link" onClick={() => { setTold(undefined); setCode(''); }}>{t.haveCode}</button>
          <AboutCode />
        </div>
      )}
    </div>
  );
}

/** A special game opened: a row among what the round brought. */
export function SpecialOpened({ id, onPlay }: { id: SpecialId; onPlay: () => void }) {
  return (
    <li>
      <Badge of={id} />
      <p><strong>{nameOf(id)}</strong>{t.newSpecial}</p>
      <button className="secondary" onClick={onPlay}>{t.tryNow}</button>
    </li>
  );
}
