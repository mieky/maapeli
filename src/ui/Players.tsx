import { Sign } from './Sign';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { addPlayer, belongings, change, colorOf, hasPlayed, isPlaying, MAX_NAME, players, playing, removePlayer, switchTo, tidy, type Player } from '../engine/players';
import { markKept, shouldRemind } from '../engine/kept';
import { join, sumOf, together } from '../transfer';
import { useAway } from './keys';
import { reloadAfter } from './Notice';
import { t } from '../i18n';
import { Face, nameOr, PALETTE, sumLine } from './Face';
import { Sheet } from './Sheet';
import { DevicesIcon, TransferSheet } from './Transfer';

/** The pages have been seen without the player's face, so its first appearance is still to come. */
let faceless = false;

/**
 * Whose turn it is, in the same corner of every page; opens the players.
 * A name is not the first thing to ask, so on the home page this appears once something has been played.
 */
export function Who({ played, remind = false }: { played?: boolean; /** Nothing else is being told, so there is room for the reminder. */ remind?: boolean }) {
  const shown = played !== false || players().length > 1;
  const [arriving] = useState(faceless && shown);
  const [open, setOpen] = useState<'players' | 'transfer' | null>(null);
  useEffect(() => { if (played !== undefined) faceless = !shown; }, [played, shown]);
  if (!shown) return null;
  return (
    <>
      <button className={`round-btn who${arriving ? ' arriving' : ''}`} aria-haspopup="dialog" aria-label={`${t.whoPlays} ${nameOr(playing())}`} onClick={() => setOpen('players')}><Face player={playing()} /></button>
      {remind && <OnlyHere onKeep={() => setOpen('transfer')} />}
      {/* Outside the page, whose looks are not for the sheet: it is the same on all of them */}
      {open && createPortal(open === 'players' ? <PlayersSheet onTransfer={() => setOpen('transfer')} onClose={() => setOpen(null)} /> : <TransferSheet onClose={() => setOpen(null)} />, document.getElementById('root')!)}
    </>
  );
}

/** Told once in a while, until the next tap: the game is saved only on this device. A tap on it leads to the link. */
function OnlyHere({ onKeep }: { onKeep: () => void }) {
  const [told, setTold] = useState(() => { const { ids } = playing(); const { known } = sumOf(belongings(playing())); return shouldRemind(ids[0]!, known) ? { id: ids[0]!, known } : null; });
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (told) markKept(told.id, told.known); }, [told]);
  useAway(box, told !== null, () => setTold(null));
  return told && (
    <div className="note only-here" role="status" ref={box}>
      <button onClick={() => { setTold(null); onKeep(); }}>{t.onlyHere[0]} <strong>{t.onlyHere[1]}</strong></button>
    </div>
  );
}

/** The name of the one playing, a change of player, and new players. */
function PlayersSheet({ onTransfer, onClose }: { onTransfer: () => void; onClose: () => void }) {
  const me = playing();
  const [name, setName] = useState(me.name);
  const [added, setAdded] = useState<string | null>(null);
  const [, redraw] = useState(0);
  // Everything on the page belongs to the player, so it starts again
  const turnTo = (p: Player) => { switchTo(p); location.reload(); };
  const line = (p: Player) => sumLine(belongings(p));
  const add = (e: FormEvent) => { e.preventDefault(); if (added && tidy(added)) turnTo(addPlayer(added)); };
  const [leaving, setLeaving] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const wordFor = (p: Player) => p.name || t.remove;
  const sure = (p: Player) => tidy(typed).toLowerCase() === wordFor(p).toLowerCase();
  const remove = (p: Player) => { removePlayer(p); setLeaving(null); };
  return (
    <Sheet label={t.players} className="players" onClose={onClose}>
      <ul>
        <li className="now">
          <Face player={{ ...me, name }} />
          <label>{t.playsNow}
            <input value={name} maxLength={MAX_NAME} placeholder={t.playerName} aria-label={t.playerName} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
              onChange={(e) => { setName(e.target.value); change(me, { name: e.target.value }); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
          </label>
          <div className="colors">
            {PALETTE.map((c, i) => <button key={c} style={{ background: c }} aria-label={t.avatarColor(i + 1)} aria-pressed={i === colorOf(me)} onClick={() => { change(me, { color: i }); redraw((n) => n + 1); }} />)}
          </div>
          <button className="row-link send" onClick={onTransfer}><DevicesIcon /><span>{t.transfer}</span></button>
        </li>
        {players().filter((p) => !isPlaying(p)).map((p) => (leaving === p.ids[0] ? (
          <li key={p.ids[0]} className="leaving" role="group" aria-label={t.confirmRemove(nameOr(p))}>
            <strong>{t.confirmRemove(nameOr(p))}</strong>
            {hasPlayed(p) ? (
              <>
                <p>{line(p)}. {t.joinText}</p>
                <button className="secondary" onClick={() => { join(p); reloadAfter('joined'); }}>{t.joinTo(name)}<small>{t.inAll(sumLine(together(me, belongings(p), p.ids)))}</small></button>
                {/* The name has to be written: nobody's progress goes by a slip of the finger */}
                <form className="for-good" onSubmit={(e) => { e.preventDefault(); if (sure(p)) remove(p); }}>
                  <label>{t.writeToRemove(wordFor(p))}
                    <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" />
                  </label>
                  <button className="secondary danger" disabled={!sure(p)}>{t.remove}</button>
                </form>
              </>
            ) : <button className="secondary danger" onClick={() => remove(p)}>{t.remove}</button>}
            <button className="cancel" onClick={() => setLeaving(null)}>{t.cancel}</button>
          </li>
        ) : (
          <li key={p.ids[0]}>
            <button className="switch-to" onClick={() => turnTo(p)}><Face player={p} /><span><strong>{nameOr(p)}</strong><small>{line(p)}</small></span></button>
            <button className="remove" aria-label={t.removePlayer(nameOr(p))} onClick={() => { setTyped(''); setLeaving(p.ids[0]!); }}><Sign of="remove" /></button>
          </li>
        )))}
        {added === null ? (
          <li className="new"><button className="switch-to" onClick={() => setAdded('')}><span className="face" aria-hidden="true">+</span><strong>{t.addPlayer}</strong></button></li>
        ) : (
          <li className="new adding">
            <form onSubmit={add}>
              <input value={added} maxLength={MAX_NAME} placeholder={t.playerName} aria-label={t.playerName} autoFocus autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" onChange={(e) => setAdded(e.target.value)} />
              <button className="primary" disabled={!tidy(added)}>{t.startPlaying}</button>
            </form>
            <p className="muted">{t.playersText}</p>
          </li>
        )}
      </ul>
    </Sheet>
  );
}
