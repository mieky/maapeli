import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { addPlayer, belongings, change, colorOf, hasPlayed, isPlaying, MAX_NAME, players, playing, removePlayer, switchTo, tidy, type Player } from '../engine/players';
import type { Stored } from '../move';
import { join, sumOf, together } from '../transfer';
import { t } from '../i18n';
import { Sheet } from './Sheet';
import { DevicesIcon, TransferSheet } from './Transfer';

/** Light enough for dark letters in both looks. */
const PALETTE = ['#f6cf55', '#f4a261', '#ef8a9b', '#c3a5f0', '#7dbcf2', '#63ccb8', '#a3d36c', '#d3bd9a'];

/** The first letter on a colour of the player's own, or a figure until there is a name. */
export function Face({ player: p }: { player: Player }) {
  const letter = [...p.name.trim()][0]?.toUpperCase();
  return (
    <span className="face" style={{ background: PALETTE[colorOf(p)] }} aria-hidden="true">
      {letter ?? <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.5" /><path d="M3.500 21a8.500 7 0 0 1 17 0Z" /></svg>}
    </span>
  );
}

/** The pages have been seen without the player's face, so its first appearance is still to come. */
let faceless = false;

/**
 * Whose turn it is, in the same corner of every page; opens the players.
 * A name is not the first thing to ask, so on the home page this appears once something has been played.
 */
export function Who({ played }: { played?: boolean }) {
  const shown = played !== false || players().length > 1;
  const [arriving] = useState(faceless && shown);
  const [open, setOpen] = useState<'players' | 'transfer' | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (played !== undefined) faceless = !shown; }, [played, shown]);
  if (!shown) return null;
  return (
    <>
      <button ref={button} className={`round-btn who${arriving ? ' arriving' : ''}`} aria-haspopup="dialog" aria-label={`${t.whoPlays} ${playing().name || t.nameless}`} onClick={() => setOpen('players')}><Face player={playing()} /></button>
      {/* Outside the header, whose looks are not for the sheet */}
      {open && createPortal(open === 'players' ? <PlayersSheet onTransfer={() => setOpen('transfer')} onClose={() => setOpen(null)} /> : <TransferSheet onClose={() => setOpen(null)} />, button.current!.closest('main')!)}
    </>
  );
}

/** The name of the one playing, a change of player, and new players. */
export function PlayersSheet({ onTransfer, onClose }: { onTransfer: () => void; onClose: () => void }) {
  const me = playing();
  const [name, setName] = useState(me.name);
  const [added, setAdded] = useState<string | null>(null);
  const [, redraw] = useState(0);
  // Everything on the page belongs to the player, so it starts again
  const turnTo = (p: Player) => { switchTo(p); location.reload(); };
  const sumLine = (s: Stored) => { const { medals, known } = sumOf(s); return t.sum(medals, known); };
  const line = (p: Player) => sumLine(belongings(p));
  const add = (e: FormEvent) => { e.preventDefault(); if (added && tidy(added)) turnTo(addPlayer(added)); };
  const [leaving, setLeaving] = useState<string | null>(null);
  const remove = (p: Player) => { removePlayer(p); setLeaving(null); };
  return (
    <Sheet label={t.players} className="players" onClose={onClose}>
      <h2>{t.players}</h2>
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
        </li>
        {players().filter((p) => !isPlaying(p)).map((p) => (leaving === p.ids[0] ? (
          <li key={p.ids[0]} className="leaving" role="group" aria-label={t.confirmRemove(p.name || t.nameless)}>
            <strong>{t.confirmRemove(p.name || t.nameless)}</strong>
            {hasPlayed(p) && <><p>{line(p)}. {t.joinText}</p><button className="secondary" onClick={() => { join(p); location.reload(); }}>{t.joinTo(name)}<small>{t.inAll(sumLine(together(me, belongings(p), p.ids)))}</small></button></>}
            <button className="secondary danger" onClick={() => remove(p)}>{hasPlayed(p) ? t.removeAll : t.remove}</button>
            <button className="secondary" onClick={() => setLeaving(null)}>{t.cancel}</button>
          </li>
        ) : (
          <li key={p.ids[0]}>
            <button className="switch-to" onClick={() => turnTo(p)}><Face player={p} /><span><strong>{p.name || t.nameless}</strong><small>{line(p)}</small></span></button>
            <button className="remove" aria-label={t.removePlayer(p.name || t.nameless)} onClick={() => setLeaving(p.ids[0]!)}>✕</button>
          </li>
        )))}
      </ul>
      <p className="muted">{t.playersText}</p>
      {added === null ? <button className="secondary" onClick={() => setAdded('')}>{t.addPlayer}</button> : (
        <form onSubmit={add}>
          <input value={added} maxLength={MAX_NAME} placeholder={t.playerName} aria-label={t.playerName} autoFocus autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" onChange={(e) => setAdded(e.target.value)} />
          <button className="primary" disabled={!tidy(added)}>{t.startPlaying}</button>
        </form>
      )}
      <button className="secondary send" onClick={onTransfer}><DevicesIcon />{t.transfer}</button>
    </Sheet>
  );
}
