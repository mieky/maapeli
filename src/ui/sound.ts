// Small sound effects using Web Audio (no audio files).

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
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    // iOS may leave it in the 'suspended' or 'interrupted' state (e.g. after a call or a lock).
    if (ctx.state !== 'running') void ctx.resume();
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

/** A small fanfare for a full round. */
export function playFanfare(): void {
  play((ac, t) => {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => tone(ac, f, t + i * 0.11, i === notes.length - 1 ? 0.7 : 0.16, 0.16, 'triangle'));
    tone(ac, 262, t + 0.66, 0.7, 0.1, 'sine');
  });
}

/** A new trophy: a herald's call, "ta-ta-ta taa, ta-daa!", and then a glitter that falls with the confetti. */
export function playTrophy(): void {
  play((ac, t) => {
    const horn = (f: number, at: number, dur: number) => {
      tone(ac, f, t + at, dur, 0.15, 'triangle');
      tone(ac, f / 2, t + at, dur, 0.07, 'triangle');  // an octave below for body
    };
    for (const at of [0, 0.12, 0.24]) horn(784, at, 0.11);  // G5 x 3
    horn(1047, 0.36, 0.34);                                 // C6
    horn(880, 0.72, 0.13);                                  // A5
    [523, 784, 1047, 1319].forEach((f) => tone(ac, f, t + 0.88, 1.3, 0.1, 'triangle'));  // C major
    [2637, 2093, 2349, 1568, 2093, 1319, 1568, 1047].forEach((f, i) => tone(ac, f, t + 1.05 + i * 0.13, 0.4, 0.045));
  });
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
const TAPS: [string, number][] = [
  ['header .round-btn:not(.tools *), .sheet-body > .secondary', -3],  // back, close
  ['.tools, .version, .settings', 0],
  ['.chips, .tabs, .modes', 2],
  ['.summary, .mine, .trophies li, .won li', 4],                      // opens something
  ['.primary, .start', 7],                                            // plays
];
/** In semitones. */
export const tapStep = (button: Element): number => TAPS.find(([part]) => button.closest(part))?.[1] ?? 0;

/**
 * A tap is heard when the finger comes down, as waiting for it to rise feels late. Not where the touch may
 * be the start of a scroll, nor in a round, where the answer has a sound of its own when the finger rises.
 */
export function soundsOnTouch(button: Element): boolean {
  if (button.closest('.game:not(.progress)')) return false;
  for (let e = button.parentElement; e; e = e.parentElement) {
    const root = e === document.documentElement;
    const { overflowX, overflowY } = getComputedStyle(e);
    const scrolls = (overflow: string) => root || overflow === 'auto' || overflow === 'scroll';
    if ((scrolls(overflowX) && e.scrollWidth > e.clientWidth + 1) || (scrolls(overflowY) && e.scrollHeight > e.clientHeight + 1)) return false;
  }
  return true;
}

/** A soft pop for buttons: the pitch drops at once, so it is heard as a touch and not as a note. */
export function playTap(button?: Element): void {
  const from = 430 * 2 ** ((button ? tapStep(button) : 0) / 24);  // half the steps: a hint is enough
  play((ac, t) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(from * 0.42, t + 0.045);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.13, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    osc.connect(gain).connect(output ?? ac.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }, 0.008);  // hardly any lead: a touch must be heard at once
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

/** End of a round that was not perfect. */
export function playRoundEnd(): void {
  play((ac, t) => [523, 659, 784].forEach((f, i) => tone(ac, f, t + i * 0.13, i === 2 ? 0.5 : 0.16, 0.14, 'triangle')));
}
