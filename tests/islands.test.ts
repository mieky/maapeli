import { geoDistance } from 'd3-geo';
import { describe, expect, it } from 'vitest';
import sources from '../scripts/island-sources.json';
import { islands } from '../src/data/islands';
import { naturalThing } from '../src/data/nature';
import { answer, isFinished, next, target } from '../src/engine/round';
import { mulberry32 } from '../src/engine/shuffle';
import { CODES, isOpen, openedWith, specialRound } from '../src/engine/specials';
import { fromCode, toCode } from '../src/transfer';
import { natureMap } from '../src/ui/geo';

describe('islands and areas', () => {
  it('each has an id, a source, a name and a fact in both languages, and is found on the map', () => {
    expect(new Set(islands.map((x) => x.id)).size).toBe(islands.length);
    expect(Object.keys(sources).sort()).toEqual(islands.map((x) => x.id).sort());
    for (const x of islands) {
      expect(x.id).toMatch(/^I-[A-Z]{2}$/);
      for (const l of ['fi', 'en'] as const) { expect(x.name[l], x.id).toBeTruthy(); expect(x.fact[l], x.id).toMatch(/^.{15,105}\.$/); }
      const { it: shape, at } = natureMap(x.id);
      expect(shape.length, x.id).toBeGreaterThan(8);
      expect(at[0] > 20 && at[0] < 380 && at[1] > 20 && at[1] < 280, `${x.id} ${at.join()}`).toBe(true);
    }
  });
  it.each(['easy', 'hard'] as const)('%s: options are of the same kind and can be told apart', (level) => {
    const rng = mulberry32(8);
    for (let i = 0; i < 40; i++) {
      let r = specialRound('islands', {}, level, rng);
      while (!isFinished(r)) {
        const it = naturalThing(target(r))!;
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
        expect(r.options).toContain(it.id);
        for (const x of r.options.filter((o) => o !== it.id).map((o) => naturalThing(o)!)) { expect(x.kind).toBe(it.kind); expect(geoDistance(x.point, it.point) * 6371, `${x.id} ${it.id}`).toBeGreaterThan(500); }
        r = next(answer(r, it.id, rng), rng);
      }
    }
  });
  it('opens with silver from the flags of three continents, or with a code', () => {
    const two = { 'flags.europe': 2, 'flags.asia': 2 } as const;
    expect([isOpen('islands', two), isOpen('islands', { ...two, 'flags.africa': 2 })]).toEqual([false, true]);
    expect(openedWith(CODES.islands)).toEqual(['islands']);
  });
  it('what is known moves to another device', async () => {
    const known = { 'I-GL': { streak: 2, misses: 1, seen: Date.UTC(2027, 0, 1) } };
    const back = await fromCode(await toCode({ 'maapeli.progress.islands': JSON.stringify(known) }, { ids: ['a'], name: 'X' }));
    expect(JSON.parse(back!.things['maapeli.progress.islands']!)).toEqual(known);
  });
});
