import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { stored, type Stored } from '../move';
import { Sheet } from './Sheet';
import { codeIn, fromCode, linkHere, MARK, sumOf, takeIn } from '../transfer';

/** Two devices and the way from one to the other. */
export const DevicesIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 20H4.500A1.500 1.500 0 0 1 3 18.500v-14A1.500 1.500 0 0 1 4.500 3h9A1.500 1.500 0 0 1 15 4.500V6M15 10h4.500a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H15a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 15 10ZM6.500 12h3.500m-1.500-2 2 2-2 2" />
  </svg>
);

/** A link for another device with instructions, and a place for one that came from there. */
export function TransferSheet({ onClose }: { onClose: () => void }) {
  const [link, setLink] = useState('');
  const [state, setState] = useState<'' | 'copied' | 'by-hand'>('');
  const [broken, setBroken] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  // Ready before the tap: Safari lets a page copy only straight from it
  useEffect(() => { void linkHere().then(setLink); }, []);
  useEffect(() => { if (state === 'by-hand') field.current?.select(); }, [state]);
  const copy = () => {
    if (!navigator.clipboard) { setState('by-hand'); return; }
    navigator.clipboard.writeText(link).then(() => setState('copied'), () => setState('by-hand'));
  };
  const paste = (text: string) => {
    const code = codeIn(text);
    setBroken(text.trim() !== '' && code === null);
    if (code) location.hash = MARK + code;  // the same way as by opening the link
  };
  return (
    <Sheet label={t.transfer} closeText={t.close} className="transfer" onClose={onClose}>
      <h2>{t.transfer}</h2>
      <p>{t.transferText}</p>
      <ol>{t.transferSteps.map((x) => <li key={x}>{x}</li>)}</ol>
      <button className="primary" onClick={copy} disabled={!link}>{state === 'copied' ? t.copied : t.copyLink}</button>
      {state === 'by-hand' && <label>{t.copyByHand}<input ref={field} readOnly value={link} /></label>}
      <p className="muted">{t.pasteText}</p>
      <input placeholder={t.pasteLink} aria-label={t.pasteLink} value="" onChange={(e) => paste(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
      {broken && <p className="problem" role="alert">{t.brokenLink}</p>}
    </Sheet>
  );
}

/** Opened with a link from another device: asks before joining, as the link may be someone else's. */
export function Arrival({ code }: { code: string }) {
  const [news, setNews] = useState<Stored | 'broken' | null>(null);
  useEffect(() => { fromCode(code).then(setNews, () => setNews('broken')); }, [code]);
  if (!news) return null;
  const go = () => location.reload();
  const line = (s: Stored) => { const { medals, known } = sumOf(s); return t.sum(medals, known); };
  return (
    <main className="home result arrival">
      <h1>{t.gameName}</h1>
      {news === 'broken' ? <p className="problem">{t.brokenLink}</p> : (
        <>
          <h2>{t.arrival}</h2>
          <dl>
            <div><dt>{t.inLink}</dt><dd>{line(news)}</dd></div>
            <div><dt>{t.onDevice}</dt><dd>{line(stored())}</dd></div>
          </dl>
          <p>{t.arrivalText}</p>
        </>
      )}
      <div className="stack">
        {news !== 'broken' && <button className="primary" onClick={() => { takeIn(news); go(); }}>{t.bringIn}</button>}
        <button className="secondary" onClick={go}>{news === 'broken' ? t.home : t.notNow}</button>
      </div>
    </main>
  );
}
