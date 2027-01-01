import { regions } from '../data';
import { modes, type Mode } from '../data/modes';
import { ENDLESS, LEVELS, type Level, type Settings } from './round';

const KEY = 'maapeli.settings';
/** A few, a proper round, or on and on until the player stops. */
export const LENGTHS = [5, 15, ENDLESS];
const OLD_LENGTHS = [10, 20];  // once offered; 15 is the nearest now
export const defaults: Settings = { mode: 'find', regions: ['europe'], level: 'easy', length: 5 };

export function parseSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return defaults;
  const o = raw as Record<string, unknown>;
  const picked = Array.isArray(o.regions) ? regions.filter((id) => (o.regions as unknown[]).includes(id)) : [];
  return {
    mode: modes.includes(o.mode as Mode) ? (o.mode as Mode) : defaults.mode,
    regions: picked.length ? picked : defaults.regions,
    level: LEVELS.includes(o.level as Level) ? (o.level as Level) : defaults.level,
    length: LENGTHS.includes(o.length as number) ? (o.length as number) : OLD_LENGTHS.includes(o.length as number) ? 15 : defaults.length,
    ...(typeof o.mixed === 'boolean' ? { mixed: o.mixed } : {}),
    ...(typeof o.auto === 'boolean' ? { auto: o.auto } : {}),
  };
}
export function loadSettings(): Settings {
  try { return parseSettings(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return defaults; }
}
export function saveSettings(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no storage */ }
}
