import type { ReactNode } from 'react';
import { modes, type Mode } from '../data/modes';
import { t } from '../i18n';
import { Switch } from './Switch';

// Drawn like the symbols of a printed map: a place, a flag, a capital; and a question. The accent is seen where there is room for a second colour
export const ICONS: Record<Mode, ReactNode> = {
  landmarks: <><path fillRule="evenodd" d="M5 2h14a3.500 3.500 0 0 1 3.500 3.500v9A3.500 3.500 0 0 1 19 18h-5.500L7.500 23v-5H5a3.500 3.500 0 0 1-3.500-3.500v-9A3.500 3.500 0 0 1 5 2Zm7 2.300c-2.300 0-3.900 1.400-4 3.500h2.300c.1-.9.700-1.500 1.700-1.500.9 0 1.600.5 1.600 1.300 0 .7-.4 1.100-1.300 1.700-1.100.7-1.500 1.400-1.400 2.700v.3h2.200v-.3c0-.8.3-1.100 1.200-1.700 1.100-.7 1.700-1.600 1.700-2.800 0-1.900-1.600-3.200-4-3.200Zm0 8.900a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z" /><path className="accent" d="M12 4.300c-2.300 0-3.900 1.400-4 3.500h2.300c.1-.9.700-1.500 1.700-1.500.9 0 1.600.5 1.600 1.300 0 .7-.4 1.100-1.300 1.700-1.100.7-1.500 1.400-1.400 2.700v.3h2.200v-.3c0-.8.3-1.100 1.200-1.700 1.100-.7 1.700-1.600 1.700-2.800 0-1.900-1.600-3.200-4-3.200Zm0 8.900a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z" /></>,
  find: <><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.400a2.6 2.6 0 0 1 0 5.200Z" /><path className="accent" d="M12 6.400a2.600 2.600 0 1 0 0 5.200 2.600 2.600 0 0 0 0-5.200Z" /></>,
  flags: <><path fillRule="evenodd" d="M2.500 1.500h3V3H22.500l-3.500 5.800 3.500 5.800H5.500v7.900h-3ZM11.800 6.200a2.600 2.600 0 1 0 0 5.200 2.600 2.600 0 0 0 0-5.200Z" /><path className="accent" d="M11.800 6.200a2.600 2.600 0 1 0 0 5.200 2.600 2.600 0 0 0 0-5.200Z" /></>,
  capitals: <><path fillRule="evenodd" d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm0 3.700 2 4.500 4.900.5-3.700 3.200 1.100 4.800L12 15.700l-4.300 2.500 1.100-4.800-3.700-3.200 4.900-.5Z" /><path className="accent" d="M12 5.200l2 4.500 4.900.5-3.700 3.200 1.100 4.800L12 15.700l-4.300 2.500 1.100-4.800-3.700-3.200 4.900-.5Z" /></>,
};

export const GLOBE = <path d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm1.200 18.200v-6.500h2.900c-.200 3-1.300 5.500-2.900 6.500Zm-2.400 0c-1.600-1-2.700-3.500-2.900-6.500h2.900Zm0-8.900H7.900c.200-3 1.300-5.500 2.900-6.500Zm2.400 0V4.300c1.600 1 2.700 3.500 2.900 6.500Z" />;
/** All the continents at once: a shortcut, and not one among them. */
export const WholeWorld = () => <><svg viewBox="0 0 24 24" aria-hidden="true">{GLOBE}</svg>{t.world}</>;

/** The sign of a game: of the mix a dot for each, of the special games a piece of a puzzle. */
export const GameIcon = ({ game }: { game: Mode | 'mix' | 'specials' }) => (game === 'mix'
  ? <span className="all-games" aria-hidden="true">{modes.map((m) => <i key={m} className={`of-${m}`} />)}</span>
  : <svg viewBox="0 0 24 24" aria-hidden="true">{game === 'specials' ? PUZZLE : ICONS[game]}</svg>);
const PUZZLE = <path d="M3 7h5.700a3.300 3.300 0 1 1 5.600 0H18v4.700a3.300 3.300 0 1 1 0 5.600V22h-5a2.700 2.700 0 1 0-5 0H3Z" />;

/** Which game, on the progress page: all of them, or one. Only the chosen one has its name beside the picture. */
export function ModeSwitch({ value, onPick, open }: { value: Mode | 'mix'; onPick: (m: Mode | 'mix') => void; open: Mode[] }) {
  return (
    <Switch
      className={`modes picked-${value}`} label={t.whatToPractise} value={value} onPick={onPick}
      options={(['mix', ...modes.filter((id) => open.includes(id))] as const).map((id) => ({ id, content: <span className={`of-${id}`}><GameIcon game={id} /><span>{id === 'mix' ? t.allGames : t.modes[id]}</span></span> }))}
    />
  );
}
