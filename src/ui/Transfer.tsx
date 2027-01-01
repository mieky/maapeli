import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { belongings, playing, players, type Player } from '../engine/players';
import type { Stored } from '../move';
import { Face } from './Face';
import { reloadAfter } from './Notice';
import { Sheet } from './Sheet';
import { Sign } from './Sign';
import { codeIn, fromCode, linkHere, MARK, sameAs, sumOf, takeIn, together, untouched, type News } from '../transfer';

/** Two devices and the way from one to the other. */
export const DevicesIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 20H4.500A1.500 1.500 0 0 1 3 18.500v-14A1.500 1.500 0 0 1 4.500 3h9A1.500 1.500 0 0 1 15 4.500V6M15 10h4.500a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H15a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 15 10ZM6.500 12h3.500m-1.500-2 2 2-2 2" />
  </svg>
);

/** A link for another device with instructions, and a place for one that came from there. */
export function TransferSheet({ onClose }: { onClose: () => void }) {
  const me = playing();
  const { medals, known } = sumOf(belongings(me));
  const [link, setLink] = useState('');
  const [state, setState] = useState<'' | 'copied' | 'by-hand'>('');
  const [broken, setBroken] = useState(false);
  const [pasting, setPasting] = useState(false);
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
    <Sheet label={t.transfer} className="transfer" onClose={onClose}>
      <div className="who-moves"><Face player={me} /><span><strong>{me.name || t.nameless}</strong><small>{t.sum(medals, known).join(', ')}</small></span></div>
      <p>{t.transferText}{players().length > 1 && ` ${t.transferOthers}`}</p>
      <ol>{t.transferSteps.map((x) => <li key={x}>{x}</li>)}</ol>
      <button className="primary" onClick={copy} disabled={!link}>{state === 'copied' ? t.copied : t.copyLink}</button>
      {state === 'by-hand' && <label>{t.copyByHand}<input ref={field} readOnly value={link} /></label>}
      {!pasting ? <button className="secondary" onClick={() => setPasting(true)}>{t.haveLink}</button> : <label>{t.pasteText}
        <input placeholder={t.pasteLink} autoFocus value="" onChange={(e) => paste(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
      </label>}
      {broken && <p className="problem" role="alert">{t.brokenLink}</p>}
    </Sheet>
  );
}

/** On an iPhone and an iPad the game on the Home Screen keeps its things apart from the browser's. Only they have this. */
const inIosBrowser = (navigator as { standalone?: boolean }).standalone === false;

/** Opened with a link from another device: asks before joining, and whose progress it is unless that is known. */
export function Arrival({ code }: { code: string }) {
  const [news, setNews] = useState<News | 'broken' | null>(null);
  useEffect(() => { fromCode(code).then(setNews, () => setNews('broken')); }, [code]);
  if (!news) return null;
  const go = () => location.reload();
  const line = (s: Stored) => { const { medals, known } = sumOf(s); return t.sum(medals, known).join(', '); };
  if (news === 'broken') {
    return (
      <main className="home result arrival">
        <h1>{t.gameName}</h1>
        <p className="problem">{t.brokenLink}</p>
        <div className="stack"><button className="secondary" onClick={go}>{t.home}</button></div>
      </main>
    );
  }
  const same = sameAs(news.who);
  const to = same ?? untouched();
  const card = (p: Player, s: Stored) => {
    const { medals, known } = sumOf(s);
    const [won, learned] = t.sum(medals, known);
    return <dd key={p.ids[0] ?? ''}><Face player={p} /><strong>{p.name || t.nameless}</strong><span><Sign of="medals" />{won}</span><span><Sign of="known" />{learned}</span></dd>;
  };
  // Most likely the same player, if the name is
  const here = players();
  const twin = here.find((p) => p.name !== '' && p.name.toLowerCase() === news.who.name.toLowerCase());
  const fresh = <button key="new" className={twin ? 'secondary' : 'primary'} onClick={() => { takeIn(news); reloadAfter('brought'); }}>{t.asNew(news.who.name)}</button>;
  const joined = (p: Player, first: boolean) => (
    <button className={first ? 'primary' : 'secondary'} key={p.ids[0]} onClick={() => { takeIn(news, p); reloadAfter('joined'); }}>
      {t.joinTo(p.name)}<small>{t.inAll(line(together(p, news.things, news.who.ids)))}</small>
    </button>
  );
  return (
    <main className="home result arrival">
      <h1>{t.gameName}</h1>
      <h2>{to ? t.arrival : t.arrivalWho}</h2>
      <dl>
        <div><dt>{t.inLink}</dt>{card(news.who, news.things)}</div>
        {(same || !to) && <div><dt>{t.onDevice}</dt>{(same ? [same] : here).map((p) => card(p, belongings(p)))}</div>}
      </dl>
      {(same || !to) && <p>{t.arrivalText}</p>}
      <div className="stack">
        {!same && to && <button className="primary" onClick={() => { takeIn(news, to); reloadAfter('brought'); }}>{t.bringIn}</button>}
        {same && joined(same, true)}
        {!to && <>{twin && joined(twin, true)}{fresh}{here.filter((p) => p !== twin).map((p) => joined(p, false))}</>}
        <button className="secondary" onClick={go}>{t.notNow}</button>
      </div>
      {inIosBrowser && <p className="muted">{t.fromHomeScreen}</p>}
    </main>
  );
}
