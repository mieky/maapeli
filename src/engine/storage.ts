// What is kept in the browser. Storage may be full, forbidden or hold something broken: the game goes on without.
export const PREFIX = 'maapeli.';

/** null for what is missing or broken. */
export const json = (s: string | null | undefined): unknown => { try { return JSON.parse(s ?? 'null'); } catch { return null; } };

export function read(key: string): unknown {
  try { return json(localStorage.getItem(PREFIX + key)); } catch { return null; }
}
export function write(key: string, value: unknown): void {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* no storage */ }
}
