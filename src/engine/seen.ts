import { landmarksIn } from '../data/landmarks';
import type { Progress } from './progress';

const KEY = 'maapeli.landmarks';

/**
 * Landmarks whose answer the player has seen. Kept apart from progress, which is by country: some
 * countries have several. Before this record existed, only a country's sole landmark is certain.
 */
export function parseSeen(raw: unknown, progress: Progress): string[] {
  if (Array.isArray(raw)) return [...new Set(raw.filter((id): id is string => typeof id === 'string'))];
  return Object.keys(progress).flatMap((id) => { const all = landmarksIn(id); return all.length === 1 ? [all[0]!.id] : []; });
}
export function loadSeen(progress: Progress): string[] {
  try { return parseSeen(JSON.parse(localStorage.getItem(KEY) ?? 'null'), progress); } catch { return []; }
}
export function saveSeen(ids: string[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* no storage */ }
}
