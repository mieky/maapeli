import { describe, expect, it } from 'vitest';
import { countries, regions } from '../src/data';
import { countryName } from '../src/i18n';
import { answer, ENDLESS, isFinished, stop, fromQuestions, mapOf, next, pool, startRound, target } from '../src/engine/round';
import { difficult, parseProgress, record, statusOf } from '../src/engine/progress';
import { parseSettings, defaults } from '../src/engine/settings';
import { mulberry32 } from '../src/engine/shuffle';
import { layout, shapeOf } from '../src/ui/geo';

describe('data', () => {
  it('has 197 unique countries with Finnish names', () => {
    expect(countries).toHaveLength(197);
    expect(new Set(countries.map((c) => c.id)).size).toBe(197);
    expect(new Set(countries.map((c) => countryName(c.id))).size).toBe(197);
    for (const c of countries) expect(countryName(c.id)).not.toBe(c.id);
  });
  it('every country except Tuvalu has a shape', () => {
    expect(countries.filter((c) => !shapeOf.has(c.id)).map((c) => c.id)).toEqual(['TV']);
  });
  it.each(regions)('every country of %s fits on its iPad and phone map', (id) => {
    for (const [w, h] of [[820, 950], [1180, 600], [390, 560]] as const) {
      const { spots } = layout(id, w, h);
      for (const c of countries.filter((x) => x.region === id)) {
        const s = spots.get(c.id)!;
        expect(s.x > 0 && s.x < w && s.y > 0 && s.y < h, `${c.id} ${w}x${h}: ${s.x},${s.y}`).toBe(true);
      }
    }
  });
});

describe('progress', () => {
  it('a country found on the first try at first sight is known', () => {
    const p = record({}, 'FI', 'first');
    expect(statusOf(p, 'FI')).toBe('known');
    expect(difficult(p)).toEqual([]);
  });
  it('after a miss it takes two first-try answers in a row', () => {
    let p = record({}, 'FI', 'missed');
    p = record(p, 'FI', 'first');
    expect(difficult(p)).toEqual(['FI']);
    p = record(p, 'FI', 'first');
    expect(statusOf(p, 'FI')).toBe('known');
  });
  it('lists the most missed first and drops broken entries', () => {
    let p = record(record({}, 'SE', 'second'), 'NO', 'missed');
    p = record(p, 'NO', 'missed');
    expect(difficult(p)).toEqual(['NO', 'SE']);
    expect(parseProgress({ FI: { streak: 1, misses: 0 }, XX: { streak: 1, misses: 0 }, SE: 'x' })).toEqual({ FI: { streak: 1, misses: 0 } });
  });
});

describe('round', () => {
  const easy = { regions: ['europe' as const], level: 'easy' as const };
  it('asks distinct countries from the chosen pool', () => {
    const r = startRound({ ...easy, length: 10 }, mulberry32(1));
    expect(new Set(r.questions).size).toBe(10);
    const ids = pool(easy).map((c) => c.id);
    expect(r.questions.every((q) => ids.includes(q))).toBe(true);
  });
  it('easy: a miss gives a hint containing the answer, then a second try', () => {
    let r = answer(fromQuestions(easy, ['FI', 'SE']), 'NO', mulberry32(2));
    expect(r.phase).toBe('retry');
    expect(r.hint).toHaveLength(4);
    expect(r.hint).toContain('FI');
    expect(r.hint).not.toContain('NO');
    r = answer(r, 'FI');
    expect(r.outcomes).toEqual(['second']);
    expect(target(next(r))).toBe('SE');
  });
  it('hard: one try only', () => {
    expect(answer(fromQuestions({ ...easy, level: 'hard' }, ['FI']), 'NO').outcomes).toEqual(['missed']);
  });
  it('several regions: easy shows the right continent, hard the whole world', () => {
    const two = ['europe' as const, 'africa' as const];
    expect(mapOf(fromQuestions({ regions: two, level: 'easy' }, ['EG']))).toBe('africa');
    expect(mapOf(fromQuestions({ regions: two, level: 'hard' }, ['EG']))).toBe('world');
  });
  it('endless: never runs out, never repeats back to back, and brings misses back soon', () => {
    const rng = mulberry32(3);
    let r = startRound({ regions: ['oceania'], level: 'hard', length: ENDLESS }, rng);
    const missedAt: number[] = [];
    for (let i = 0; i < 200; i++) {
      expect(isFinished(r)).toBe(false);
      const id = target(r);
      const miss = i % 7 === 0;
      if (miss) missedAt.push(i);
      r = next(answer(r, miss ? (id === 'AU' ? 'NZ' : 'AU') : id, rng));
      expect(target(r)).not.toBe(id);
    }
    for (const i of missedAt) if (i < 190) expect(r.questions.slice(i + 1, i + 6)).toContain(r.questions[i]);
    const s = stop(r);
    expect(isFinished(s)).toBe(true);
    expect(s.questions).toHaveLength(200);
  });
  it('endless works with the smallest pool', () => {
    let r = startRound({ regions: ['oceania'], level: 'easy', length: ENDLESS }, mulberry32(4));
    for (let i = 0; i < 50; i++) r = next(answer(r, target(r)));
    expect(isFinished(r)).toBe(false);
  });
  it('broken settings fall back to defaults', () => {
    expect(parseSettings({ regions: ['x'], length: 3 })).toEqual(defaults);
  });
});
