import { describe, expect, it } from 'vitest';
import { countries, regions } from '../src/data';
import fs from 'node:fs';
import { identical, lookalikes, modes, NO_CAPITAL } from '../src/data/modes';
import { capitalName, countryName } from '../src/i18n';
import { answer, ENDLESS, isFinished, stop, fromQuestions, mapOf, next, pool, startRound, target } from '../src/engine/round';
import { difficult, parseProgress, record, statusOf } from '../src/engine/progress';
import { parseSettings, defaults } from '../src/engine/settings';
import { mulberry32 } from '../src/engine/shuffle';
import { award, finishRound, raised, trophies, type Stats } from '../src/engine/trophies';
import { clue, layout, shapeOf } from '../src/ui/geo';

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
  const easy = { mode: 'find' as const, regions: ['europe' as const], level: 'easy' as const };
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
    expect(mapOf(fromQuestions({ mode: 'find', regions: two, level: 'easy' }, ['EG']))).toBe('africa');
    expect(mapOf(fromQuestions({ mode: 'find', regions: two, level: 'hard' }, ['EG']))).toBe('world');
  });
  it('endless: never runs out, never repeats back to back, and brings misses back soon', () => {
    const rng = mulberry32(3);
    let r = startRound({ mode: 'find', regions: ['oceania'], level: 'hard', length: ENDLESS }, rng);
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
    let r = startRound({ mode: 'find', regions: ['oceania'], level: 'easy', length: ENDLESS }, mulberry32(4));
    for (let i = 0; i < 50; i++) r = next(answer(r, target(r)));
    expect(isFinished(r)).toBe(false);
  });
  it('broken settings fall back to defaults', () => {
    expect(parseSettings({ mode: 'y', regions: ['x'], length: 3 })).toEqual(defaults);
  });
});

describe('clue', () => {
  it('compares position and size with the wrong pick', () => {
    expect(clue('AL', 'ES')).toEqual({ direction: 'west', size: 'bigger' });
    expect(clue('SE', 'EE')).toEqual({ direction: 'east', size: 'smaller' });
    expect(clue('EG', 'ZA')).toEqual({ direction: 'south', size: null });
    expect(clue('FJ', 'WS').direction).toBe('east');
  });
});

describe('flags and capitals', () => {
  it('every country has a flag, and a capital unless it is disputed', () => {
    for (const c of countries) {
      expect(fs.existsSync(`public/flags/${c.id.toLowerCase()}.svg`), c.id).toBe(true);
      expect(capitalName(c.id) === '', c.id).toBe(NO_CAPITAL.includes(c.id));
    }
    const names = countries.map((c) => capitalName(c.id)).filter(Boolean);
    expect(new Set(names).size).toBe(names.length);
  });
  it.each(['flags', 'capitals'] as const)('%s: every question has distinct options with the answer among them', (mode) => {
    for (const level of ['easy', 'hard'] as const) for (let seed = 1; seed <= 10; seed++) {
      const rng = mulberry32(seed);
      const s = { mode, level, regions };
      let r = fromQuestions(s, pool(s).map((c) => c.id), rng);
      while (!isFinished(r)) {
        const id = target(r);
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
        expect(r.options).toContain(id);
        if (mode === 'flags') {
          for (const o of r.options) for (const x of identical(o)) expect(r.options, id).not.toContain(x);
          if (level === 'easy') for (const x of lookalikes(id)) expect(r.options).not.toContain(x);
        } else expect(r.options.some((x) => NO_CAPITAL.includes(x))).toBe(false);
        r = next(answer(r, id, rng), rng);
      }
    }
  });
  it('easy: a wrong choice gives a second try', () => {
    let r = fromQuestions({ mode: 'flags', level: 'easy', regions: ['europe'] }, ['FI']);
    r = answer(r, r.options.find((x) => x !== 'FI')!);
    expect(r.phase).toBe('retry');
    expect(answer(r, 'FI').outcomes).toEqual(['second']);
  });
  it('old settings without a mode open the map game', () => {
    expect(parseSettings({ regions: ['asia'], level: 'hard', length: 5 }).mode).toBe('find');
    expect(modes).toHaveLength(3);
  });
});

describe('trophies', () => {
  const none = { find: {}, flags: {}, capitals: {} };
  const zero: Stats = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0 };
  const know = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { streak: 1, misses: 0 }]));
  it('goals rise and bronze is within reach of the easy level', () => {
    for (const x of trophies) {
      expect(x.goals[0] < x.goals[1] && x.goals[1] < x.goals[2], x.id).toBe(true);
      if (x.kind === 'region') expect(x.goals[0], x.id).toBeLessThanOrEqual(pool({ mode: x.mode, level: 'easy', regions: [x.region] }).length);
    }
  });
  it('knowing a whole continent gives gold, and forgetting does not take it away', () => {
    const sa = countries.filter((c) => c.region === 'south-america').map((c) => c.id);
    const before = award({}, none, zero);
    const gold = award(before, { ...none, flags: know(sa) }, zero);
    expect(gold['flags.south-america']).toBe(3);
    expect(gold['find.south-america']).toBe(0);
    expect(raised(before, gold)).toEqual(['flags.south-america']);
    expect(award(gold, none, zero)['flags.south-america']).toBe(3);
  });
  it('counts rounds of at least five answers', () => {
    const play = (n: number) => {
      let r = fromQuestions({ mode: 'find', level: 'easy', regions: ['europe'] }, ['FI', 'SE', 'NO', 'DK', 'FR'].slice(0, n));
      while (!isFinished(r)) r = next(answer(r, target(r)));
      return finishRound(zero, r);
    };
    expect(play(4)).toEqual(zero);
    expect(play(5)).toEqual({ ...zero, rounds: 1, perfect: 1 });
  });
});
