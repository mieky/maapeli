import { colorOf, type Player } from '../engine/players';

/** Light enough for dark letters in both looks. */
export const PALETTE = ['#f6cf55', '#f4a261', '#ef8a9b', '#c3a5f0', '#7dbcf2', '#63ccb8', '#a3d36c', '#d3bd9a'];

/** The first letter on a colour of the player's own, or a figure until there is a name. */
export function Face({ player: p }: { player: Player }) {
  const letter = [...p.name.trim()][0]?.toUpperCase();
  return (
    <span className="face" style={{ background: PALETTE[colorOf(p)] }} aria-hidden="true">
      {letter ?? <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.5" /><path d="M3.500 21a8.500 7 0 0 1 17 0Z" /></svg>}
    </span>
  );
}
