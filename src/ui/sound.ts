// Small sound effects using Web Audio (no audio files).

const KEY = 'maapeli.sound';
let ctx: AudioContext | null = null;

export function soundEnabled(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function setSoundEnabled(on: boolean): void {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* no storage */ }
}

// Put the audio device to sleep ourselves after a short silence. Otherwise Chromium does it
// after about 30 s in its own way: the context still claims to be running, and sounds made while
// the device wakes up are buffered and then played one after another.
const IDLE_MS = 5000;
let idle: ReturnType<typeof setTimeout> | undefined;
function sleep(): void {
  if (ctx?.state === 'running') void ctx.suspend().catch(() => {});
}
function stayAwake(): void {
  clearTimeout(idle);
  idle = setTimeout(sleep, IDLE_MS);
}

/** The latest sounds, for finding out who is to blame if odd ones are heard: run maapeliSounds() in the console. */
interface LogEntry { at: string; sound: string; result: 'played' | 'dropped' | 'waiting'; state: string; waitedMs: number; latency: number }
const log: LogEntry[] = [];
if (typeof window !== 'undefined') {
  (window as unknown as { maapeliSounds: () => LogEntry[] }).maapeliSounds = () => { console.table(log); return log; };
}

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    // iOS may leave it in the 'suspended' or 'interrupted' state (e.g. after a call or a lock).
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    stayAwake();
    return ctx;
  } catch { return null; }
}

function audio(): AudioContext | null {
  return soundEnabled() ? getCtx() : null;
}

// iOS Safari: audio can only be "unlocked" directly from a touch event. We unlock it on every
// touch (cheap) by playing a silent sample – after that later playback works.
function unlock() {
  if (!soundEnabled()) return;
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
function play(sound: string, fn: (ac: AudioContext, t: number) => void): void {
  const ac = audio();
  if (!ac) return;
  const id = ++latest;
  const asked = performance.now();
  const entry: LogEntry = { at: new Date().toISOString().slice(11, 23), sound, result: 'waiting', state: ac.state, waitedMs: 0, latency: ac.outputLatency ?? 0 };
  log.push(entry);
  if (log.length > 60) log.shift();
  const run = () => {
    entry.waitedMs = Math.round(performance.now() - asked);
    if (id !== latest || entry.waitedMs > MAX_WAIT_MS) { entry.result = 'dropped'; return; }
    entry.result = 'played';
    silence();
    output = ac.createGain();
    output.connect(ac.destination);
    fn(ac, ac.currentTime + 0.03);
  };
  if (ac.state === 'running') run();
  else ac.resume().then(run, () => {});
}

// Nothing may keep sounding, or continue later, once the game is in the background
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { latest++; silence(); sleep(); }
  });
}

const streakShift = (streak: number) => Math.pow(2, Math.min(Math.max(streak - 1, 0), 7) / 12);

/** Chime for a correct answer; the pitch rises with the streak (max +7 semitones). */
export function playCorrect(streak: number): void {
  const shift = streakShift(streak);
  play('correct', (ac, t) => {
  tone(ac, 784 * shift, t, 0.18);          // G5
  tone(ac, 1175 * shift, t + 0.08, 0.35);  // D6
  tone(ac, 2350 * shift, t + 0.08, 0.25, 0.04, 'triangle'); // sparkle
  });
}

/** A small fanfare for a full round. */
export function playFanfare(): void {
  play('fanfare', (ac, t) => {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => tone(ac, f, t + i * 0.11, i === notes.length - 1 ? 0.7 : 0.16, 0.16, 'triangle'));
    tone(ac, 262, t + 0.66, 0.7, 0.1, 'sine');
  });
}

/** A soft low note for a wrong answer. */
export function playWrong(): void {
  play('wrong', (ac, t) => {
    tone(ac, 294, t, 0.18, 0.12, 'triangle');
    tone(ac, 233, t + 0.12, 0.3, 0.12, 'triangle');
  });
}

/** A short tick for buttons. */
export function playTap(): void {
  play('tap', (ac, t) => tone(ac, 660, t, 0.06, 0.06, 'triangle'));
}

/** "Try again": two notes that end upward, friendlier than a wrong answer. */
export function playHint(): void {
  play('hint', (ac, t) => {
    tone(ac, 330, t, 0.14, 0.12, 'triangle');
    tone(ac, 440, t + 0.13, 0.22, 0.12, 'triangle');
  });
}

/** A difficult country is now known: a quick rising run. */
export function playMastered(): void {
  play('mastered', (ac, t) => [784, 988, 1175, 1568].forEach((f, i) => tone(ac, f, t + i * 0.07, i === 3 ? 0.45 : 0.14, 0.15, 'triangle')));
}

/** End of a round that was not perfect. */
export function playRoundEnd(): void {
  play('roundend', (ac, t) => [523, 659, 784].forEach((f, i) => tone(ac, f, t + i * 0.13, i === 2 ? 0.5 : 0.16, 0.14, 'triangle')));
}
