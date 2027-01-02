import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t, type Lang } from '../i18n';
import { useAway } from './keys';
import { GLOBE } from './ModeSwitch';
import { changeTheme, onDeviceTheme, theme } from './theme';

/** Drawn in the text colour like the other symbols; an emoji looks different on every device. */
const SoundIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9v6h4l5 4.500V4.500L7 9Z" fill="currentColor" />
    <path d={on ? 'M15.500 8.500a5 5 0 0 1 0 7M18 5.500a9 9 0 0 1 0 13' : 'm16 9.500 5 5m0-5-5 5'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** The sun by day, the moon by night. */
const ThemeIcon = ({ dark }: { dark: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {!dark
      ? <><circle cx="12" cy="12" r="4.500" fill="currentColor" /><path d="M12 2.5v2M12 19.500v2M2.5 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>
      : <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" fill="currentColor" />}
  </svg>
);

/** Past the beginning, as on a player. */
const SkipIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.500v15l8-7.500Zm8.500 0v15l8-7.500ZM19 4.500h2.500v15H19Z" fill="currentColor" /></svg>;

/** On to the next one. */
const OnIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h9V4.500L21.500 12 12 19.500V14H3Z" fill="currentColor" /></svg>;

const AboutIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.500 4.500h3v3h-3Zm0 4.500h3v6.500h-3Z" fill="currentColor" fillRule="evenodd" /></svg>;

const OptionsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h9m6 0h3M3 17h3m6 0h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="15" cy="7" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="9" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

/** One of two, both in sight. Only a picture: the whole row turns it to the other. */
const Two = ({ second, children: [a, b] }: { second: boolean; children: [ReactNode, ReactNode] }) => <span className={`two${second ? ' second' : ''}`} aria-hidden="true"><b>{a}</b><b>{b}</b></span>;

interface Props {
  sound: boolean;
  onSound: () => void;
  /** Whether the next question comes by itself. */
  auto: boolean;
  onAuto: (on: boolean) => void;
  onLang: (to: Lang) => void;
  onCredits: () => void;
  /** Only for as long as there is something to open. */
  onOpenAll: (() => void) | undefined;
}

/** What concerns all playing, and is seldom changed: a list behind one button, each thing by its name. The whole row is the switch. */
export function Options({ sound, onSound, auto, onAuto, onLang, onCredits, onOpenAll }: Props) {
  const [dark, setDark] = useState(theme() === 'dark');
  useEffect(() => onDeviceTheme(() => setDark(theme() === 'dark')), []);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useAway(menu, open, () => setOpen(false));
  return (
    <div className="menu" ref={menu}>
      <button className="round-btn options" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={t.options}><OptionsIcon /></button>
      {open && (
        <div className="menu-box">
          <button className="sound" role="switch" aria-checked={sound} onClick={onSound}><SoundIcon on={sound} />{t.sounds}<i /></button>
          <button className="auto" role="switch" aria-checked={auto} onClick={() => onAuto(!auto)}><OnIcon />{t.auto}<i /></button>
          <button className="theme" aria-label={`${t.look}: ${dark ? t.dark : t.light}`} onClick={() => { changeTheme(dark ? 'light' : 'dark'); setDark(!dark); }}><ThemeIcon dark={dark} />{t.look}<Two second={dark}><ThemeIcon dark={false} /><ThemeIcon dark /></Two></button>
          <button className="lang" aria-label={`${t.language}: ${t.lang === 'fi' ? 'Suomi' : 'English'}`} onClick={() => onLang(t.lang === 'fi' ? 'en' : 'fi')}><svg viewBox="0 0 24 24" aria-hidden="true">{GLOBE}</svg>{t.language}<Two second={t.lang === 'en'}>{'FI'}{'EN'}</Two></button>
          {/* These are not settings, so they are a little apart */}
          <div className="apart">
          {onOpenAll && <button className="open-all" onClick={() => { setOpen(false); onOpenAll(); }}><SkipIcon />{t.openAll}</button>}
          <button onClick={onCredits}><AboutIcon />{t.about}<em aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
