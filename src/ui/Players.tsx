import { useState, type FormEvent } from 'react';
import { addPlayer, belongings, canRemove, change, isPlaying, MAX_NAME, players, playing, removePlayer, switchTo, tidy, type Player } from '../engine/players';
import { sumOf } from '../transfer';
import { t } from '../i18n';
import { Sheet } from './Sheet';

/** The first letter on a colour of the player's own. */
export function Face({ player: p }: { player: Player }) {
  const colour = Math.max(0, players().findIndex((x) => x.ids[0] === p.ids[0])) % 5;
  return <span className="face" style={{ background: `var(--c${colour})` }} aria-hidden="true">{[...p.name][0]?.toUpperCase() ?? '?'}</span>;
}

/** The name of the one playing, a change of player, and new players. */
export function PlayersSheet({ onClose }: { onClose: () => void }) {
  const me = playing();
  const [name, setName] = useState(me.name);
  const [added, setAdded] = useState<string | null>(null);
  const [, redraw] = useState(0);
  // Everything on the page belongs to the player, so it starts again
  const turnTo = (p: Player) => { switchTo(p); location.reload(); };
  const line = (p: Player) => { const { medals, known } = sumOf(belongings(p)); return t.sum(medals, known); };
  const add = (e: FormEvent) => { e.preventDefault(); if (added && tidy(added)) turnTo(addPlayer(added)); };
  const remove = (p: Player) => {
    if (!window.confirm(t.confirmRemove(p.name || t.nameless))) return;
    removePlayer(p);
    redraw((n) => n + 1);
  };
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
        </li>
        {players().filter((p) => !isPlaying(p)).map((p) => (
          <li key={p.ids[0]}>
            <button className="switch-to" onClick={() => turnTo(p)}><Face player={p} /><span><strong>{p.name || t.nameless}</strong><small>{line(p)}</small></span></button>
            {canRemove(p) && <button className="remove" aria-label={t.removePlayer(p.name || t.nameless)} onClick={() => remove(p)}>✕</button>}
          </li>
        ))}
      </ul>
      <p className="muted">{t.playersText}</p>
      {added === null ? <button className="secondary" onClick={() => setAdded('')}>{t.addPlayer}</button> : (
        <form onSubmit={add}>
          <input value={added} maxLength={MAX_NAME} placeholder={t.playerName} aria-label={t.playerName} autoFocus autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" onChange={(e) => setAdded(e.target.value)} />
          <button className="primary" disabled={!tidy(added)}>{t.startPlaying}</button>
        </form>
      )}
    </Sheet>
  );
}
