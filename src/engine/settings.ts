import { regions } from '../data';
import { modes, type Mode } from '../data/modes';
import { ENDLESS, LEVELS, type Level, type Settings } from './round';
import { read, write } from './storage';

const KEY = 'settings';
/** A few, as many as on the main path, twice that, or on and on until the player stops. */
export const LENGTHS = [5, 10, 20, ENDLESS];
export const defaults: Settings = { mode: 'find', regions: ['europe'], level: 'easy', length: 5 };

export function parseSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return defaults;
  const o = raw as Record<string, unknown>;
  const picked = Array.isArray(o.regions) ? regions.filter((id) => (o.regions as unknown[]).includes(id)) : [];
  return {
    mode: modes.includes(o.mode as Mode) ? (o.mode as Mode) : defaults.mode,
    regions: picked.length ? picked : defaults.regions,
    level: LEVELS.includes(o.level as Level) ? (o.level as Level) : defaults.level,
    length: LENGTHS.includes(o.length as number) ? (o.length as number) : o.length === 15 ? 10 : defaults.length,  // 15 was once offered
    ...(typeof o.mixed === 'boolean' ? { mixed: o.mixed } : {}),
    ...(o.auto === false ? { auto: false } : {}),
  };
}
export const loadSettings = (): Settings => parseSettings(read(KEY));
export const saveSettings = (s: Settings): void => write(KEY, s);
