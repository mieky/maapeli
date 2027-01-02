import { useId } from 'react';
import type { Level } from '../engine/round';

/** Small symbols for the main actions, so that they are found without reading. */
export const SIGNS = {
  /** Drawn, as the characters for these differ in size and place from one font to another. */
  close: <path className="line" d="m5.500 5.500 13 13m0-13-13 13" />,
  remove: <path className="line" d="M4 6.500h16M9 6V3.500h6V6M6 6.500 7 20.500h10L18 6.500M10 10.500v6m4-6v6" />,
  endless: <path className="line" d="M12 12C9.500 8.500 8 7.300 6.300 7.300a4.700 4.700 0 0 0 0 9.400C8 16.700 9.500 15.500 12 12s4-4.700 5.700-4.700a4.700 4.700 0 0 1 0 9.400C16 16.700 14.500 15.500 12 12Z" />,
  back: <path className="line" d="M20 12H4.500m7-7-7 7 7 7" />,
  play: <path d="M7 3.500v17L21 12Z" />,
  again: <path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3.500L18 5.500 12 .500Z" />,
  home: <path d="M12 2 1.500 11.500 3.500 13.500 5 12.200V21h5.500v-6h3v6H19v-8.800l1.500 1.300 2-2Z" />,
  known: <path fillRule="evenodd" d="m2 5 6.500-2.500L15.500 5 22 2.500V19l-6.500 2.500L8.500 19 2 21.500Zm7.500.200v11.900l5 1.800V7Z" />,
  /** The brutal level, on its medal. On the buttons the levels are faces. */
  brutal: <path fillRule="evenodd" d="M12 1.500a9.500 9.500 0 0 0-5.500 17.200V22h3v-2.500h1.500V22h2v-2.500h1.500V22h3v-3.300A9.500 9.500 0 0 0 12 1.500ZM8.300 9.200a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800Zm7.400 0a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800ZM12 14.200l1.500 2.600h-3Z" />,
  /** A bright idea: something to know. */
  hint: <path d="M12 1.500a7.500 7.500 0 0 0-4.500 13.500c.8.6 1.200 1.400 1.200 2.300v.7h6.600v-.7c0-.9.4-1.700 1.200-2.300A7.500 7.500 0 0 0 12 1.500ZM8.700 19.300h6.600v1.200c0 1.100-.9 2-2 2h-2.600c-1.100 0-2-.9-2-2Z" />,
  about: <path className="line" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM12 11v6m0-10v.100" />,
  medals: <path d="M6 1.500h4.500l1.500 4 1.500-4H18l-3 7.200a7 7 0 1 1-6 0Z" />,
};
export const Sign = ({ of }: { of: keyof typeof SIGNS }) => <svg className={`symbol sign-${of}`} viewBox="0 0 24 24" aria-hidden="true">{SIGNS[of]}</svg>;

/** The levels as faces: happy, grinning, and with its mouth open in wonder. In one colour, so that they are not taken for the globe of the game. What is drawn here is cut out of the face. */
const MOODS = {
  easy: <><path className="line" d="M-7.500.2a2.200 2.500 0 0 1 4.400 0M3.100.2a2.200 2.500 0 0 1 4.400 0" /><path d="M-3 3.300h6c0 3-1.300 4.400-3 4.400s-3-1.400-3-4.400z" /></>,
  hard: <><circle cx="-5.200" cy="-1.200" r="2" /><circle cx="5.200" cy="-1.200" r="2" /><path d="M-4.500 2.300h9c.2 4.200-1.800 6.200-4.500 6.200s-4.700-2-4.500-6.200z" /></>,
  brutal: <><circle cx="-5.200" cy="-1.400" r="2.100" /><circle cx="5.200" cy="-1.400" r="2.100" /><ellipse cy="5" rx="2.900" ry="3.500" /></>,
};
export function Mood({ of }: { of: Level }) {
  const face = useId();
  return (
    <svg className={`mood mood-${of}`} viewBox="-13.2 -13.2 26.4 26.4" aria-hidden="true">
      <mask id={face}><circle r="13.2" fill="#fff" />{MOODS[of]}</mask>
      <circle r="13.2" mask={`url(#${face})`} />
    </svg>
  );
}
