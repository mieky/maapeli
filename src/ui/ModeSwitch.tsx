import type { ReactNode } from 'react';
import { modes, type Mode } from '../data/modes';
import { t } from '../i18n';
import { Switch } from './Switch';

// Drawn like the symbols of a printed map: a place, a flag, a capital
export const ICONS: Record<Mode, ReactNode> = {
  landmarks: <path d="M12 2 2 7.500V10h20V7.500ZM4 11.500h3.200V18H4Zm6.400 0h3.200V18h-3.200Zm6.400 0H20V18h-3.200ZM2 19.500h20V22H2Z" />,
  find: <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.400a2.6 2.6 0 0 1 0 5.200Z" />,
  flags: <path d="M5 2h2v1h12l-3 5 3 5H7v9H5Z" />,
  capitals: <path fillRule="evenodd" d="M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21Zm0 3.700 2 4.500 4.900.5-3.700 3.200 1.100 4.800L12 15.700l-4.300 2.500 1.100-4.800-3.700-3.200 4.900-.5Z" />,
};

/** Which game: the same on the home and progress pages. */
export function ModeSwitch({ value, onPick }: { value: Mode; onPick: (m: Mode) => void }) {
  return (
    <Switch
      className="modes" label={t.whatToPractise} value={value} onPick={onPick}
      options={modes.map((id) => ({ id, content: <><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[id]}</svg>{t.modes[id]}</> }))}
    />
  );
}
