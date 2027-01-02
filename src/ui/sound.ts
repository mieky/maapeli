// Small sound effects using Web Audio (no audio files).
import { melodies, type Occasion } from '../engine/fanfare';

const KEY = 'maapeli.sound';
let ctx: AudioContext | null = null;

export function soundEnabled(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function setSoundEnabled(on: boolean): void {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* no storage */ }
}

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
    }
    // iOS may leave it in the 'suspended' or 'interrupted' state (e.g. after a call or a lock).
    if (ctx.state !== 'running') ctx.resume().catch(() => {});  // without a working audio device there is just no sound
    return ctx;
  } catch { return null; }
}

function audio(): AudioContext | null {
  return soundEnabled() ? getCtx() : null;
}

// iOS Safari: audio can only be "unlocked" directly from a touch event. We unlock it on every
// touch (cheap) by playing a silent sample – after that later playback works.
function unlock() {
  const ac = getCtx();
  if (!ac) return;
  try {
    const src = ac.createBufferSource();
    src.buffer = ac.createBuffer(1, 1, 22050);
    src.connect(ac.destination);
    src.start(0);
  } catch { /* harmless */ }
}
if (typeof document !== 'undefined') {
  for (const ev of ['touchend', 'pointerdown', 'keydown'] as const) {
    document.addEventListener(ev, unlock, { passive: true, capture: true });
  }
}

function tone(ac: AudioContext, freq: number, start: number, dur: number, vol = 0.18, type: OscillatorType = 'sine') {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(output ?? ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

// Only one sound plays at a time. Its notes go through a shared output, so a new sound
// can cut the previous one off instead of piling on top of it.
let output: GainNode | null = null;
let latest = 0;
const MAX_WAIT_MS = 600;

function silence(): void {
  const old = output;
  output = null;
  if (!old) return;
  try {
    old.gain.setTargetAtTime(0, old.context.currentTime, 0.015);  // a short fade avoids a click
    setTimeout(() => old.disconnect(), 120);
  } catch { /* harmless */ }
}

/** Plays once the AudioContext is running: waking up takes a moment, and during that time
 *  currentTime stands still. Sounds requested meanwhile are dropped, except the latest;
 *  otherwise they would all burst out together when the device wakes up. */
function play(fn: (ac: AudioContext, t: number) => void, lead = 0.03): void {
  const ac = audio();
  if (!ac) return;
  const id = ++latest;
  const asked = performance.now();
  const run = () => {
    if (id !== latest || performance.now() - asked > MAX_WAIT_MS) return;
    silence();
    output = ac.createGain();
    output.connect(ac.destination);
    fn(ac, ac.currentTime + lead);
  };
  if (ac.state === 'running') run();
  else ac.resume().then(run, () => {});
}

// Nothing may keep sounding, or continue later, once the game is in the background
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { latest++; silence(); }
  });
}

const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];  // major scale, semitones
const BASES = [784, 587, 659, 740];         // G5, then D5, E5, F#5: lower, as the chord grows upwards
const CHORD = [0, 7, 12, 16];

/**
 * Notes for the nth right answer in a row. They climb a scale of eight steps. After the top a new
 * scale begins, one note richer each time, so that a long streak keeps growing without getting shrill.
 */
export function chime(streak: number): { notes: number[]; top: boolean } {
  const n = Math.max(streak, 1) - 1;
  const step = n % SCALE.length;
  const round = Math.floor(n / SCALE.length);
  // Beyond the last base the bases go around, but the chord stays full
  const base = BASES[round < BASES.length ? round : 1 + ((round - 1) % (BASES.length - 1))]!;
  const notes = CHORD.slice(0, 2 + round).map((c) => base * 2 ** ((SCALE[step]! + c) / 12));
  return { notes, top: step === SCALE.length - 1 };
}

/** Chime for a correct answer; it climbs with the streak. */
export function playCorrect(streak: number): void {
  const { notes, top } = chime(streak);
  play((ac, t) => {
    notes.forEach((f, i) => tone(ac, f, t + i * 0.08, i === notes.length - 1 ? 0.35 : 0.18, i < 2 ? 0.18 : 0.12));
    tone(ac, notes[1]! * 2, t + 0.08, 0.25, 0.04, 'triangle');  // sparkle
    // The top of a scale: a little run that says "next level"
    if (top) [12, 16, 19, 24].forEach((c, i) => tone(ac, 523 * 2 ** (c / 12), t + 0.3 + i * 0.06, i === 3 ? 0.4 : 0.12, 0.09, 'triangle'));
  });
}

/** What was achieved, in the size of it. */
export function playFanfare(what: Occasion): void {
  play((ac, t) => melodies[what].forEach((n) => tone(ac, 523.25 * 2 ** (n.pitch / 12), t + n.at, n.dur, n.vol, n.soft ? 'sine' : 'triangle')));
}

/** A soft low note for a wrong answer. */
export function playWrong(): void {
  play((ac, t) => {
    tone(ac, 294, t, 0.18, 0.12, 'triangle');
    tone(ac, 233, t + 0.12, 0.3, 0.12, 'triangle');
  });
}

/**
 * Each part of the page has a tap of its own, only a little apart: going on is higher, going back lower.
 * All steps are from one pentatonic scale, so that any taps in a row sound good together.
 */
export const TAPS: [string, number][] = [
  ['header .round-btn:not(.tools *, .who), .sheet-head .round-btn', -3],  // back, close
  ['.games, .chips, .continents, .modes', 2],                             // chooses
  ['.mine, .trophies li, .won li', 4],                                    // opens something
  ['.primary, .start', 7],                                                // plays
];
/** In semitones. */
const tapStep = (button: Element): number => TAPS.find(([part]) => button.closest(part))?.[1] ?? 0;

/** A breath of noise, for what clicks. Made once. */
let hiss: AudioBuffer | null = null;
function noise(ac: AudioContext): AudioBuffer {
  if (hiss?.sampleRate === ac.sampleRate) return hiss;
  hiss = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.03), ac.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hiss;
}

/** A barely noticeable click for buttons: it swells for a moment rather than strikes, and is over before it is a note. */
export function playTap(button?: Element): void {
  const pitch = 2 ** ((button ? tapStep(button) : 0) / 24);  // half the steps: a hint is enough
  play((ac, t) => {
    const swell = (vol: number, rise: number, dur: number) => {
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + rise);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      gain.connect(output ?? ac.destination);
      return gain;
    };
    const snap = ac.createBufferSource();
    const soft = ac.createBiquadFilter();
    snap.buffer = noise(ac);
    soft.type = 'lowpass';
    soft.frequency.value = 1500 * pitch;
    snap.connect(soft).connect(swell(0.05, 0.002, 0.014));
    snap.start(t);
    const tick = ac.createOscillator();
    tick.frequency.setValueAtTime(980 * pitch, t);
    tick.frequency.exponentialRampToValueAtTime(640 * pitch, t + 0.02);
    tick.connect(swell(0.06, 0.003, 0.03));
    tick.start(t);
    tick.stop(t + 0.034);
  }, 0.008);  // hardly any lead: a touch must be heard at once
}

/** How high the cheer of the globe may be: a pentatonic scale, in semitones, so that any two in a row sound good together. */
const CHEERS = [-3, 0, 2, 4, 7, 9, 12];
let cheer = 1;

/** The globe is happy to be tapped: two chirps that slip upwards, like a small bird or a toy. Pure tones without the overtones of a voice, so that it is not a human.
 *  Each time at another height, never the same twice in a row. */
export function playCheer(): void {
  cheer = (cheer + 1 + Math.floor(Math.random() * (CHEERS.length - 1))) % CHEERS.length;
  const up = 2 ** (CHEERS[cheer]! / 12);
  play((ac, t) => {
    const chirp = (from: number, to: number, end: number, at: number, dur: number, vol: number) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.setValueAtTime(from * up, at);
      osc.frequency.exponentialRampToValueAtTime(to * up, at + dur * .45);
      osc.frequency.exponentialRampToValueAtTime(end * up, at + dur);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(vol, at + 0.012);
      gain.gain.setValueAtTime(vol, at + dur * .5);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(gain).connect(output ?? ac.destination);
      osc.start(at);
      osc.stop(at + dur + 0.02);
    };
    chirp(700, 930, 930, t, 0.09, 0.13);
    chirp(880, 1560, 1400, t + 0.11, 0.26, 0.13);
    chirp(1760, 3120, 2800, t + 0.11, 0.2, 0.018);  // a little sparkle on top
  }, 0.008);
}

/** "Try again": two notes that end upward, friendlier than a wrong answer. */
export function playHint(): void {
  play((ac, t) => {
    tone(ac, 330, t, 0.14, 0.12, 'triangle');
    tone(ac, 440, t + 0.13, 0.22, 0.12, 'triangle');
  });
}

/** A difficult country is now known: a quick rising run. */
export function playMastered(): void {
  play((ac, t) => [784, 988, 1175, 1568].forEach((f, i) => tone(ac, f, t + i * 0.07, i === 3 ? 0.45 : 0.14, 0.15, 'triangle')));
}

/** A tap of every button, heard when it acts: as the finger rises, like in the device's own apps. Returns what stops it. */
export function soundTaps(): () => void {
  const onClick = (e: MouseEvent) => {
    const button = (e.target as Element).closest('button');
    // The sound button answers for itself: silence when turned off, a tap when turned on. So does the globe
    if (button && !button.disabled && !button.closest('.sound, .logo')) playTap(button);
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}
