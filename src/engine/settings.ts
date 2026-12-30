import { regions } from '../data';
import { modes, type Mode } from '../data/modes';
import { ENDLESS, LEVELS, type Level, type Settings } from './round';

const KEY = 'maapeli.settings';
export const LENGTHS = [5, 10, 20, ENDLESS];
export const defaults: Settings = { mode: 'find', regions: ['europe'], level: 'easy', length: 10 };

export function parseSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return defaults;
  const o = raw as Record<string, unknown>;
  const picked = Array.isArray(o.regions) ? regions.filter((id) => (o.regions as unknown[]).includes(id)) : [];
  return {
    mode: modes.includes(o.mode as Mode) ? (o.mode as Mode) : defaults.mode,
    regions: picked.length ? picked : defaults.regions,
    level: LEVELS.includes(o.level as Level) ? (o.level as Level) : defaults.level,
    length: LENGTHS.includes(o.length as number) ? (o.length as number) : defaults.length,
  };
}
export function loadSettings(): Settings {
  try { return parseSettings(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return defaults; }
}
export function saveSettings(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no storage */ }
}
