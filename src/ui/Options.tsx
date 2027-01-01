import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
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

const OptionsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h9m6 0h3M3 17h3m6 0h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="15" cy="7" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="9" cy="17" r="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

interface Props {
  sound: boolean;
  onSound: () => void;
  /** Whether the next question comes by itself. */
  auto: boolean;
  onAuto: (on: boolean) => void;
  onLang: () => void;
  onCredits: () => void;
  /** Only for as long as there is something to open. */
  onOpenAll: (() => void) | undefined;
}

/** What concerns all playing, and is seldom changed: a list behind one button, each thing by its name. */
export function Options({ sound, onSound, auto, onAuto, onLang, onCredits, onOpenAll }: Props) {
  const [dark, setDark] = useState(theme() === 'dark');
  useEffect(() => onDeviceTheme(() => setDark(theme() === 'dark')), []);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!menu.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); menu.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const state = (on: boolean) => <span>{on ? t.on : t.off}</span>;
  return (
    <div className="menu" ref={menu}>
      <button className="round-btn options" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={t.options}><OptionsIcon /></button>
      {open && (
        <div className="menu-box">
          <button className="sound" aria-pressed={sound} onClick={onSound}><SoundIcon on={sound} />{t.sounds}{state(sound)}</button>
          <button className="auto" aria-pressed={auto} onClick={() => onAuto(!auto)}><OnIcon />{t.auto}{state(auto)}</button>
          <button aria-pressed={dark} onClick={() => { changeTheme(dark ? 'light' : 'dark'); setDark(!dark); }}><ThemeIcon dark={dark} />{t.dark}{state(dark)}</button>
          <button className="lang" onClick={onLang}><b aria-hidden="true">{t.short}</b>{t.otherLang.name}</button>
          {onOpenAll && <button className="open-all" onClick={() => { setOpen(false); onOpenAll(); }}><SkipIcon />{t.openAll}</button>}
          <button onClick={onCredits}><b aria-hidden="true">?</b>{t.about}</button>
        </div>
      )}
    </div>
  );
}
