import { beforeEach, describe, expect, it, vi } from 'vitest';
import { markKept, shouldRemind } from '../src/engine/kept';

describe('the reminder that the game is only on this device', () => {
  const box = new Map<string, string>();
  beforeEach(() => {
    box.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) });
  });
  it('comes first when there is something to lose', () => {
    expect(shouldRemind('a', 49)).toBe(false);
    expect(shouldRemind('a', 50)).toBe(true);
  });
  it('comes again only after much more has been learned, for each player apart', () => {
    markKept('a', 60);
    expect(shouldRemind('a', 159)).toBe(false);
    expect(shouldRemind('a', 160)).toBe(true);
    expect(shouldRemind('b', 60)).toBe(true);
  });
  it('bears a broken record', () => {
    box.set('maapeli.reminded', '[1');
    expect(shouldRemind('a', 50)).toBe(true);
    markKept('a', 50);
    expect(shouldRemind('a', 51)).toBe(false);
  });
});
