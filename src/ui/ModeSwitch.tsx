import type { ReactNode } from 'react';
import { modes, type Mode } from '../data/modes';
import { t } from '../i18n';
import { Switch } from './Switch';

// Drawn like the symbols of a printed map: a place, a flag, a capital; and a bright idea
export const ICONS: Record<Mode, ReactNode> = {
  landmarks: <path d="M12 1.500a7.500 7.500 0 0 0-4.500 13.500c.8.6 1.200 1.400 1.200 2.300v.7h6.600v-.7c0-.9.4-1.700 1.200-2.300A7.500 7.500 0 0 0 12 1.500ZM8.700 19.300h6.600v1.200c0 1.100-.9 2-2 2h-2.600c-1.100 0-2-.9-2-2Z" />,
  find: <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.400a2.6 2.6 0 0 1 0 5.200Z" />,
  flags: <path d="M5 2h2v1h12l-3 5 3 5H7v9H5Z" />,
  capitals: <path fillRule="evenodd" d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm0 3.700 2 4.500 4.900.5-3.700 3.200 1.100 4.800L12 15.700l-4.300 2.500 1.100-4.800-3.700-3.200 4.900-.5Z" />,
};

export const GLOBE = <path d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm1.200 18.200v-6.500h2.900c-.200 3-1.300 5.500-2.900 6.500Zm-2.400 0c-1.600-1-2.700-3.500-2.900-6.500h2.900Zm0-8.900H7.900c.200-3 1.300-5.500 2.900-6.500Zm2.400 0V4.300c1.600 1 2.700 3.500 2.900 6.500Z" />;
/** All the continents at once: a shortcut, and not one among them. */
export const WholeWorld = () => <><svg viewBox="0 0 24 24" aria-hidden="true">{GLOBE}</svg>{t.world}</>;

/** The sign of a game: of the mix a dot for each, of the special games a piece of a puzzle. */
export const GameIcon = ({ game }: { game: Mode | 'mix' | 'specials' }) => (game === 'mix'
  ? <span className="all-games" aria-hidden="true">{modes.map((m) => <i key={m} className={`of-${m}`} />)}</span>
  : <svg viewBox="0 0 24 24" aria-hidden="true">{game === 'specials' ? PUZZLE : ICONS[game]}</svg>);
const PUZZLE = <path d="M9 2 4 5l1 5-3 4 4 3 1 5 5-2 4 2 1-6 5-3-3-4 1-5-6 1Z" />;

/** Which game, on the progress page. */
export function ModeSwitch({ value, onPick, open }: { value: Mode; onPick: (m: Mode) => void; open: Mode[] }) {
  return (
    <Switch
      className={`modes picked-${value}`} label={t.whatToPractise} value={value} onPick={onPick}
      options={modes.filter((id) => open.includes(id)).map((id) => ({ id, content: <><svg className={`of-${id}`} viewBox="0 0 24 24" aria-hidden="true">{ICONS[id]}</svg>{t.modes[id]}</> }))}
    />
  );
}
