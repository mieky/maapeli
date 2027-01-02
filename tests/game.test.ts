import { inPieces } from '../src/ui/geo';
import { parseUnfinished } from '../src/engine/unfinished';
import { recolour } from '../src/engine/colours';
import { canMix, allOpen, bringIn, countRight, FAMILIAR, newest, openAll, parseShown, taste, TO_OPEN, toNext, type Part, type Shown } from '../src/engine/welcome';
import { landmarksIn } from '../src/data/landmarks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addPlayer, putAside, belongings, change, playing, players, removePlayer, switchTo } from '../src/engine/players';
import sources from '../scripts/trivia-sources.json';
import more from '../src/i18n/trivia-more.json';
import { factsOf, moreOf, triviaOf } from '../src/i18n/facts';
import { merge, pack, unpack } from '../src/move';
import { join, together, codeIn, fromCode, sameAs, sumOf, takeIn, toCode, untouched } from '../src/transfer';
import { chime } from '../src/ui/sound';
import { lengthOf, melodies, occasionOf, occasions } from '../src/engine/fanfare';
import { countries, country, regions, SMALL } from '../src/data';
import fs from 'node:fs';
import { askable, isClaim, thingsAbout, identical, lookalikes, modes, NO_CAPITAL } from '../src/data/modes';
import { landmark, landmarks } from '../src/data/landmarks';
import { en } from '../src/i18n/en';
import { fi } from '../src/i18n/fi';
import { changeLang, pickLang, capitalName, countryName, landmarkFact, landmarkName } from '../src/i18n';
import { foundAlready, answer, inOrder, answered, autoNext, cleared, clearedCount, fromMix, plan, strengthen, surprise, unsure, ENDLESS, isFinished, stop, fromQuestions, mapOf, next, pool, startRound, startWith, target, reach, type Round } from '../src/engine/round';
import { type Progress, difficult, masteryOf, parseProgress, record, statusOf, countCountries, together as asOne } from '../src/engine/progress';
import { parseSettings, defaults } from '../src/engine/settings';
import { meaning } from '../src/engine/spelling';
import { mulberry32 } from '../src/engine/shuffle';
import { nowSeen, parseSeen } from '../src/engine/seen';
import { verdict, type Verdict } from '../src/engine/verdict';
import { award, brutalOpen, finishRound, medalCount, MEDALS, nextMedal, partsOf, raised, trophies, type Stats } from '../src/engine/trophies';
import { askedIn, CODES, codeInLink, isOpen, openedWith, specialRound, specials, towards, withOpened } from '../src/engine/specials';
import { states } from '../src/data/states';
import { withShape } from '../src/data/shapes';
import { language, languages } from '../src/data/hello';
import { naturalThing, nature } from '../src/data/nature';
import triviaFi from '../src/i18n/trivia.fi.json';
import landmarksFi from '../src/i18n/landmarks.fi.json';
import natureSources from '../scripts/nature-sources.json';
import { natureMap } from '../src/ui/geo';
import { geoDistance } from 'd3-geo';
import { happening, happenings } from '../src/data/history';
import { APART, measure } from '../src/data/sizes';
import { silhouette } from '../src/ui/geo';
import { neighboursOf, unclear } from '../src/data/borders';
import { goalOf, goalRound, nearest, NEAR } from '../src/engine/goals';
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

describe('zoom buttons', () => {
  // Side by side 104 x 48 px, 14 px from the right edge and 10 from the top; a finger needs some room around a country
  it.each([...regions, 'world', 'us'] as const)('leave every small country of %s in reach', (id) => {
    for (const [w, h] of [[402, 475], [375, 390], [320, 400], [820, 900], [1180, 560]] as const) {
      const own = [...layout(id, w, h).spots.values()].filter((s) => id === 'world' || id === 'us' || country(s.id).region === id);
      // Small ones have only a ring to hit, so it must be clear of the buttons; of larger ones the middle
      const under = own.filter((s) => { const room = s.size < 24 ? 12 : 0; return s.size < 48 && s.x > w - 118 - room && s.y < 58 + room; });
      expect(under.map((s) => s.id), `${w}x${h}`).toEqual([]);
    }
  });
});

describe('progress', () => {
  it('a right answer on the brutal level is worth at least as much as on the hard one', () => {
    expect(masteryOf(record({}, 'FR', 'first', 1, 'brutal'), 'FR')).toBe(2);
    expect(masteryOf(record({}, 'FR', 'first', 1, 'easy'), 'FR')).toBe(1);
  });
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
  it('one missed many times stays among the difficult until it is sure, though it counts as known', () => {
    let p = {};
    for (let i = 0; i < 4; i++) p = record(p, 'FI', 'missed', i);
    const states: [string, boolean][] = [];
    for (let i = 0; i < 5; i++) { p = record(p, 'FI', 'first', 10 + i); states.push([statusOf(p, 'FI'), difficult(p).includes('FI')]); }
    expect(states).toEqual([['learning', true], ['known', true], ['known', true], ['known', true], ['known', false]]);
    // Those not known come first all the same
    expect(difficult({ SE: { streak: 2, misses: 9 }, NO: { streak: 1, misses: 1 } })).toEqual(['NO', 'SE']);
  });
  it('the most missed are asked more often than others', () => {
    const europe = countries.filter((c) => c.region === 'europe').map((c) => c.id);
    const often = (misses: number) => {
      let asked = 0;
      for (let seed = 1; seed <= 10; seed++) {
        const rng = mulberry32(seed);
        let p = Object.fromEntries(europe.map((id, i) => [id, { streak: 2, misses: 0, seen: i * 60_000 }])) as ReturnType<typeof parseProgress>;
        p.FR = { streak: 0, misses, seen: 20 * 60_000 };
        for (let n = 0; n < 12; n++) {
          for (const id of startRound({ mode: 'find', level: 'hard', regions: ['europe'], length: 5 }, p, rng).questions) {
            if (id === 'FR') asked++;
            p = record(p, id, 'first', (100 + n * 10) * 60_000);
          }
        }
      }
      return asked / 10;
    };
    expect(often(5)).toBeGreaterThanOrEqual(5);
    expect(often(1)).toBeLessThan(often(5));
  });
  it('lists the most missed first and drops broken entries', () => {
    let p = record(record({}, 'SE', 'second'), 'NO', 'missed');
    p = record(p, 'NO', 'missed');
    expect(difficult(p)).toEqual(['NO', 'SE']);
    expect(parseProgress({ FI: { streak: 1, misses: 0 }, XX: { streak: 1, misses: 0 }, SE: 'x' })).toEqual({ FI: { streak: 1, misses: 0 } });
    expect(parseProgress(record({}, 'FI', 'first', 5))).toEqual({ FI: { streak: 1, misses: 0, seen: 5 } });
  });
});

describe('round', () => {
  const easy = { mode: 'find' as const, regions: ['europe' as const], level: 'easy' as const };
  it('asks distinct countries from the chosen pool', () => {
    const r = startRound({ ...easy, length: 10 }, {}, mulberry32(1));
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
    let r = startRound({ mode: 'find', regions: ['oceania'], level: 'hard', length: ENDLESS }, {}, rng);
    const missedAt: number[] = [];
    for (let i = 0; i < 200; i++) {
      expect(isFinished(r)).toBe(false);
      const id = target(r);
      const miss = i % 7 === 0;
      if (miss) missedAt.push(i);
      r = next(answer(r, miss ? (id === 'AU' ? 'NZ' : 'AU') : id, rng));
      expect(target(r)).not.toBe(id);
    }
    for (const i of missedAt) if (i < 190) expect(r.questions.slice(i + 1, i + 8)).toContain(r.questions[i]);
    const s = stop(r);
    expect(isFinished(s)).toBe(true);
    expect(s.questions).toHaveLength(200);
  });
  it('a small continent does not show the same flags over and over', () => {
    let again = 0;
    for (let seed = 1; seed <= 100; seed++) {
      let r = startRound({ mode: 'flags', regions: ['south-america'], level: 'easy', length: 5 }, {}, mulberry32(seed));
      const asked = r.questions;
      let before: string[] = [];
      for (let i = 0; i < 5; i++) {
        expect(r.options).toHaveLength(3);
        // From the last question, or the answer to a coming one
        again += r.options.filter((x) => before.includes(x) || asked.slice(i + 1).includes(x)).length;
        before = r.options;
        r = next(answer(r, target(r)), mulberry32(seed + i));
      }
      let e = startRound({ mode: 'flags', regions: ['south-america'], level: 'hard', length: ENDLESS }, {}, mulberry32(seed));
      const all: string[] = [];
      for (let i = 0; i < 40; i++) { expect(all.slice(-6)).not.toContain(target(e)); all.push(target(e)); e = next(answer(e, target(e)), mulberry32(seed + i)); }
    }
    // Hardly ever: look-alikes are left out on the easy level, and then there may be too few others
    expect(again / 1500).toBeLessThan(0.02);
  });
  it('endless works with the smallest pool', () => {
    let r = startRound({ mode: 'find', regions: ['oceania'], level: 'easy', length: ENDLESS }, {}, mulberry32(4));
    for (let i = 0; i < 50; i++) r = next(answer(r, target(r)));
    expect(isFinished(r)).toBe(false);
  });
  it('broken settings fall back to defaults', () => {
    expect(parseSettings({ mode: 'y', regions: ['x'], length: 3 })).toEqual(defaults);
  });
  it('lengths no longer offered become the nearest one', () => {
    expect([5, 10, 15, 20, ENDLESS].map((length) => parseSettings({ length }).length)).toEqual([5, 10, 10, 20, ENDLESS]);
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
    expect([true, false, 'x', undefined].map((auto) => parseSettings({ auto }).auto)).toEqual([undefined, false, undefined, undefined]);
    expect(parseSettings({ mode: 'flags', mixed: true })).toMatchObject({ mode: 'flags', mixed: true });
    expect(parseSettings({ mode: 'flags' }).mixed).toBeUndefined();
    expect(modes).toHaveLength(4);
  });
});

describe('trophies', () => {
  const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
  const zero: Stats = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0, brutal: 0 };
  const know = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { streak: 1, misses: 0 }]));
  it('goals rise and bronze is within reach of the easy level', () => {
    for (const x of trophies) {
      expect(x.goals.every((g, i) => i === 0 || g > x.goals[i - 1]!), x.id).toBe(true);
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
  it('special games have trophies of their own, which platinum does not need', () => {
    const know = (n: number) => Object.fromEntries(askedIn.states.slice(0, n).map((x) => [x.id, { streak: 1, misses: 0 }]));
    const own = trophies.filter((x) => x.kind === 'special');
    expect(own.map((x) => x.id)).toEqual(['special.neighbours', 'special.shapes', 'special.bigger', 'special.states', 'special.hello', 'special.history', 'special.nature', 'special.islands']);
    for (const [i, goal] of own[3]!.goals.entries()) {
      expect(award({}, { ...none, states: know(goal - 1) }, zero)['special.states']).toBe(i);
      const after = award({}, { ...none, states: know(goal) }, zero);
      expect([after['special.states'], after['special.shapes'], medalCount(after)]).toEqual([i + 1, 0, i + 1]);
    }
    // Won ones stay even where the special games' record is not at hand
    expect(award({ 'special.states': 2 }, none, zero)['special.states']).toBe(2);
  });
  it('gold on every continent finishes a game, and gold in everything gives platinum', () => {
    const all = (m: (typeof modes)[number]) => know(askable(m).map((c) => c.id));
    const one = award({}, { ...none, flags: all('flags') }, zero);
    expect([one['flags.all'], one['find.all'], one.platinum]).toEqual([3, 0, 0]);
    const almost = award({}, Object.fromEntries(modes.map((m) => [m, all(m)])) as typeof none, { rounds: 100, perfect: 20, bestStreak: 50, comebacks: 50, longest: 99, brutal: 0 });
    expect([almost['landmarks.all'], almost.platinum]).toEqual([3, 0]);
    expect(nextMedal(trophies.find((x) => x.id === 'platinum')!, 0)).toEqual({ tier: 4, goal: 31 });
    const done = award(almost, Object.fromEntries(modes.map((m) => [m, all(m)])) as typeof none, { rounds: 100, perfect: 20, bestStreak: 50, comebacks: 50, longest: 100, brutal: 0 });
    expect(done.platinum).toBe(4);
    expect(raised(almost, done)).toEqual(['longest', 'platinum']);
    expect([medalCount({}), medalCount(done), MEDALS]).toEqual([0, 98, 98 + 24 + 3]);  // twenty-four belong to the special games and three to the brutal level
    expect(trophies.every((x) => x.kind === 'special' || x.id === 'brutal' || nextMedal(x, done[x.id]!) === null)).toBe(true);
    expect(award(done, none, zero).platinum).toBe(4);
  });
  it('the brutal level has a trophy of its own, which platinum does not need', () => {
    for (const [n, tier] of [[9, 0], [10, 1], [50, 2], [200, 3]] as const) expect(award({}, none, { ...zero, brutal: n }).brutal).toBe(tier);
    expect(partsOf(trophies.find((x) => x.id === 'platinum')!).some((x) => x.id === 'brutal')).toBe(false);
  });
  it('counts rounds of at least five answers', () => {
    const play = (n: number) => {
      let r = fromQuestions({ mode: 'find', level: 'easy', regions: ['europe'] }, ['FI', 'SE', 'NO', 'DK', 'FR'].slice(0, n));
      while (!isFinished(r)) r = next(answer(r, target(r)));
      return finishRound(zero, r);
    };
    expect(play(4)).toEqual(zero);
    expect(play(5)).toEqual({ ...zero, rounds: 1, perfect: 1 });
    // Stopped after five of six: a round played, but not a flawless one
    let r = fromQuestions({ mode: 'find', level: 'easy', regions: ['europe'] }, ['FI', 'SE', 'NO', 'DK', 'FR', 'ES']);
    for (let i = 0; i < 5; i++) r = next(answer(r, target(r)));
    expect(isFinished(stop(r))).toBe(true);
    expect(finishRound(zero, stop(r))).toEqual({ ...zero, rounds: 1 });
  });
});

describe('question order', () => {
  const europe = countries.filter((c) => c.region === 'europe');
  /** Plays rounds of ten; `right` decides each answer. Returns the questions of every round. */
  const play = (level: 'easy' | 'hard', rounds: number, right: (id: string) => boolean, seed: number) => {
    const rng = mulberry32(seed);
    let progress = {};
    let clock = 1;
    const asked: string[][] = [];
    for (let i = 0; i < rounds; i++) {
      const { questions } = startRound({ mode: 'find', level, regions: ['europe'], length: 10 }, progress, rng);
      asked.push(questions);
      for (const id of questions) progress = record(progress, id, right(id) ? 'first' : 'missed', clock++);
    }
    return asked;
  };
  it('hard: every country comes up before any is repeated', () => {
    for (let seed = 1; seed <= 20; seed++) expect(new Set(play('hard', 5, () => true, seed).flat()).size).toBe(europe.length);
  });
  it('easy: starts from the best-known countries, then covers the whole continent', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const rounds = play('easy', 12, () => true, seed);
      const easy = europe.filter((c) => c.easy).map((c) => c.id);
      expect(rounds[0]!.every((id) => easy.includes(id))).toBe(true);
      expect(new Set(rounds.slice(0, 2).flat()).size).toBe(easy.length);
      expect(new Set(rounds.flat()).size).toBe(europe.length);
      for (const r of rounds) expect(new Set(r).size).toBe(r.length);
    }
  });
  it('missed countries come back without crowding out new ones', () => {
    const rounds = play('hard', 9, (id) => id.charCodeAt(0) % 2 === 0, 3);
    expect(new Set(rounds.flat()).size).toBe(europe.length);
    expect(rounds[1]!.some((id) => rounds[0]!.includes(id))).toBe(true);
  });
  it('endless easy also reaches every country', () => {
    let r = startRound({ mode: 'find', level: 'easy', regions: ['europe'], length: ENDLESS }, {}, mulberry32(6));
    for (let i = 0; i < 120; i++) r = next(answer(r, target(r)));
    expect(new Set(r.questions.slice(0, 120)).size).toBe(europe.length);
  });
  it('a lesser-known country is not the only odd one among the hints', () => {
    const r = answer(fromQuestions({ mode: 'find', level: 'easy', regions: ['europe'] }, ['HR']), 'FR', mulberry32(1));
    expect(r.hint.filter((id) => !europe.find((c) => c.id === id)!.easy).length).toBeGreaterThan(1);
  });
  it.each(['europe', 'asia', 'north-america', 'oceania'] as const)('%s: larger countries first, the smallest more once the others are known', (region) => {
    const here = countries.filter((c) => c.region === region);
    const small = (ids: string[]) => ids.filter((id) => SMALL.has(id)).length;
    const larger = here.filter((c) => !SMALL.has(c.id)).map((c) => c.id);
    const right = Object.fromEntries(larger.map((id) => [id, { streak: 1, misses: 0, seen: 1 }]));
    for (const level of ['easy', 'hard'] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const s = { mode: 'find' as const, level, regions: [region] };
        const first = plan(s, {}, mulberry32(seed));
        expect(new Set(first).size).toBe(level === 'hard' ? here.length : first.length);
        expect(small(first.slice(0, 7))).toBe(0);
        if (larger.length >= 14) expect(small(first.slice(0, 15))).toBeLessThanOrEqual(1);
        // All the larger ones known: now the smallest are what is new
        expect(small(plan(s, right, mulberry32(seed)).slice(0, 5))).toBeGreaterThanOrEqual(level === 'easy' ? 1 : Math.min(3, here.length - larger.length));
      }
    }
    // Only the smallest asked for: nothing to wait for
    expect(small(plan({ mode: 'find', level: 'hard', regions: [region], small: true }, {}, mulberry32(1)).slice(0, 5))).toBe(Math.min(5, here.length - larger.length));
  });
  it('plans each country once', () => {
    const p = plan({ mode: 'find', level: 'hard', regions }, { FI: { streak: 0, misses: 1 }, SE: { streak: 1, misses: 0 } });
    expect(p).toHaveLength(197);
    expect(new Set(p).size).toBe(197);
  });
});

describe('brutal', () => {
  it('has no options, one try, and never asks to type a flag', () => {
    for (const mode of ['flags', 'capitals'] as const) {
      const rng = mulberry32(7);
      let r = startRound({ mode, level: 'brutal', regions, length: 20 }, {}, rng);
      let reversed = 0;
      while (!isFinished(r)) {
        expect(r.options).toEqual([]);
        if (r.reverse) reversed++;
        r = next(answer(r, '', rng), rng);
      }
      expect(r.outcomes.every((o) => o === 'missed')).toBe(true);
      expect(reversed > 0).toBe(mode === 'capitals');
    }
    expect(parseSettings({ level: 'brutal' }).level).toBe('brutal');
  });
  const none = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0, brutal: 0 };
  const LATER = Date.UTC(2027, 5, 1);
  const right = (level: 'easy' | 'hard', ids: string[], at: number) => ids.reduce((acc, id) => record(acc, id, 'first', at, level), {} as Progress);
  const opens = (p: Partial<Record<(typeof modes)[number], Progress>>, earned = {}, stats = none) =>
    brutalOpen(award(earned, { find: {}, flags: {}, capitals: {}, landmarks: {}, shapes: {}, neighbours: {}, bigger: {}, states: {}, hello: {}, history: {}, nature: {}, islands: {}, ...p } as never, stats));
  const all = (m: (typeof modes)[number], level: 'easy' | 'hard') => right(level, askable(m).map((c) => c.id), LATER);
  it('opens in every game at once when half of everything has been right on the hard level, for good', () => {
    const find = all('find', 'hard'), flags = all('flags', 'hard');
    expect(opens({ find, flags })).toBe(true);
    expect(opens({ find })).toBe(false);
    expect(opens(Object.fromEntries(modes.map((m) => [m, all(m, 'easy')])))).toBe(false);
    expect(opens({}, { 'code.brutal': 1 })).toBe(true);
    expect(medalCount({ 'code.brutal': 1 })).toBe(0);
  });
  it('stays with those who had it in one game by the earlier rule', () => {
    const ids = countries.slice(0, 50).map((c) => c.id);
    const before = Date.UTC(2026, 11, 1);
    expect(opens({ find: right('hard', ids, before) })).toBe(true);
    expect(opens({ find: Object.fromEntries(ids.map((id) => [id, { streak: 0, misses: 1, hard: true }])) })).toBe(true);  // from before times were kept
    expect(opens({ find: right('hard', ids.slice(1), before) })).toBe(false);
    expect(opens({ find: right('hard', ids, LATER) })).toBe(false);
    expect(opens({}, {}, { ...none, brutal: 1 })).toBe(true);
  });
  it('accepts every name as written and without accents', () => {
    for (const c of countries) {
      expect(meaning('country', countryName(c.id), c.id)).toBe(c.id);
      expect(meaning('country', countryName(c.id).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), c.id)).toBe(c.id);
      if (capitalName(c.id)) expect(meaning('capital', capitalName(c.id), c.id)).toBe(c.id);
    }
  });
  it('forgives typos but never takes another country for the right one', () => {
    expect(meaning('country', 'norsunluuranikko', 'CI')).toBe('CI');
    expect(meaning('country', 'Hollanti', 'NL')).toBe('NL');
    expect(meaning('capital', 'reikjavik', 'IS')).toBe('IS');
    expect(meaning('country', 'Irak', 'IR')).toBe('IQ');
    expect(meaning('country', 'jotain muuta', 'FI')).toBe('');
    expect(meaning('country', '  ', 'FI')).toBe('');
    for (const a of countries) for (const b of countries) {
      if (a.id !== b.id && meaning('country', countryName(b.id), a.id) === a.id) throw new Error(`${b.id} taken for ${a.id}`);
    }
  });
});

describe('surprise round', () => {
  it('mixes every game evenly, never repeats a country and records each answer in its own game', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const rng = mulberry32(seed);
      const none = Object.fromEntries(modes.map((m) => [m, {}])) as Record<(typeof modes)[number], {}>;
      let r = surprise(none, (m) => (m === 'flags' ? 'hard' : 'easy'), 20, regions, rng);
      expect(new Set(r.questions).size).toBe(20);
      const seen: Record<string, number> = {};
      while (!isFinished(r)) {
        expect(r.mode).toBe(r.mix![r.index]!.mode);
        expect(r.level).toBe(r.mode === 'flags' ? 'hard' : 'easy');
        expect(askable(r.mode).some((c) => c.id === target(r))).toBe(true);
        expect(r.options.length).toBe(r.mode === 'find' ? 0 : r.level === 'hard' ? 6 : 3);
        seen[r.mode] = (seen[r.mode] ?? 0) + 1;
        r = next(answer(r, target(r), rng), rng);
      }
      expect(Math.max(...Object.values(seen)) - Math.min(...Object.values(seen))).toBeLessThanOrEqual(1);
      expect(r.outcomes).toHaveLength(20);
    }
    expect(fromMix([{ id: 'FI', mode: 'capitals', level: 'easy' }]).options).toContain('FI');
  });
  it('stays on the chosen continents, and only a small one repeats a country, in another game', () => {
    const none = Object.fromEntries(modes.map((m) => [m, {}])) as Record<(typeof modes)[number], {}>;
    for (const where of [['oceania'], ['europe'], ['africa', 'south-america']] as const) {
      for (const level of ['easy', 'hard'] as const) {
        for (let seed = 1; seed <= 10; seed++) {
          const r = surprise(none, () => level, 15, [...where], mulberry32(seed));
          expect(r.questions.every((id) => (where as readonly string[]).includes(countries.find((c) => c.id === id)!.region))).toBe(true);
          expect(new Set(r.mix!.map((q) => q.id + q.mode)).size).toBe(r.mix!.length);
          if (where[0] !== 'oceania') expect(new Set(r.questions).size).toBe(15);
          else if (level === 'hard') expect(r.questions).toHaveLength(15);
          else expect(r.questions.length).toBeGreaterThanOrEqual(5);
          let e = surprise(none, () => level, ENDLESS, [...where], mulberry32(seed));
          for (let i = 0; i < 60; i++) e = next(answer(e, target(e)));
          expect(isFinished(e)).toBe(false);
        }
      }
    }
  });
  it('goes on without end, brings misses back soon and stops when asked', () => {
    const none = Object.fromEntries(modes.map((m) => [m, {}])) as Record<(typeof modes)[number], {}>;
    const rng = mulberry32(3);
    let r = surprise(none, () => 'hard', ENDLESS, regions, rng);
    for (let i = 0; i < 400; i++) {
      expect(isFinished(r)).toBe(false);
      expect(r.mode).toBe(r.mix![r.index]!.mode);
      expect(target(r)).toBe(r.mix![r.index]!.id);
      const id = target(r);
      const wrong = i % 7 === 0;
      r = answer(r, wrong ? '' : id, rng);
      if (wrong) expect(r.questions.slice(r.index + 1, r.index + 8)).toContain(id);
      expect(r.questions[r.index + 1]).not.toBe(id);
      r = next(r, rng);
    }
    const end = stop(r);
    expect(isFinished(end)).toBe(true);
    expect([end.questions.length, end.mix!.length, end.outcomes.length]).toEqual([400, 400, 400]);
  });
});

describe('strengthening', () => {
  const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
  const shaky = { streak: 0, misses: 2, seen: 1 };
  const progress = { ...none, find: { FI: shaky, SE: { streak: 3, misses: 0, seen: 1 }, CN: shaky }, flags: { FI: shaky, NO: shaky } };
  it('gathers what is unsure from all the open games, each country once', () => {
    expect(unsure(progress, ['find', 'flags'], ['europe']).map((q) => `${q.id} ${q.mode}`)).toEqual(['FI find', 'NO flags']);
    expect(unsure(progress, ['find', 'flags']).map((q) => q.id).sort()).toEqual(['CN', 'FI', 'NO']);
    expect(unsure(progress, ['find'], ['europe']).map((q) => q.id)).toEqual(['FI']);
    expect(unsure(none, ['find', 'flags'])).toEqual([]);
  });
  it('asks again what went wrong until it is right', () => {
    const rng = mulberry32(4);
    let r = strengthen(unsure(progress, ['find', 'flags'], ['europe']).map((q) => ({ ...q, level: 'hard' as const })), rng);
    const first = target(r);
    for (let i = 0; i < 2; i++) {  // the first one goes wrong, and once more when it comes back
      while (target(r) !== first) r = next(answer(r, target(r), rng), rng);
      r = answer(r, r.mode === 'find' ? 'DE' : r.options.find((x) => x !== first)!, rng);
      expect(r.outcomes.at(-1)).toBe('missed');
      r = next(r, rng);
      expect(isFinished(r)).toBe(false);
    }
    while (!isFinished(r)) r = next(answer(r, target(r), rng), rng);
    expect(r.outcomes.filter((o) => o !== 'missed').length).toBe(2);
    expect(r.questions.length).toBe(4);
    expect(r.mix!.length).toBe(4);
  });
});

describe('landmarks', () => {
  it('each has a photo, a name, a short fact, credits and a known country', () => {
    expect(landmarks.length).toBeGreaterThan(80);
    for (const l of landmarks) {
      expect(countries.some((c) => c.id === l.country)).toBe(true);
      expect(fs.existsSync(`public/landmarks/${l.id}.webp`)).toBe(true);
      expect(landmarkName(l.id)).not.toBe(l.id);
      expect(landmarkFact(l.id).length).toBeGreaterThan(20);
      expect(landmarkFact(l.id).length).toBeLessThanOrEqual(110);
      // The fact is shown after the answer, but the name must be a name and not the whole story
      expect(landmarkName(l.id).length).toBeLessThan(32);
      expect(l.author && l.license && l.source).toBeTruthy();
    }
  });
  it.each(['easy', 'hard'] as const)('%s: shows a landmark of the asked country, with one right option', (level) => {
    const rng = mulberry32(8);
    const shown = new Set<string>();
    let r = startRound({ mode: 'landmarks', level, regions, length: ENDLESS }, {}, rng);
    for (let i = 0; i < 900; i++) {
      shown.add(r.landmark);
      const l = isClaim(r.landmark) ? { country: r.landmark.slice(0, 2), also: [] } : landmark(r.landmark);
      expect(l.country).toBe(target(r));
      expect(r.reverse).toBe(false);
      expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
      expect(r.options).toContain(target(r));
      for (const x of l.also ?? []) expect(r.options).not.toContain(x);
      r = next({ ...answer(r, target(r), rng), seen: nowSeen(r.seen ?? [], r.landmark) }, rng);
    }
    expect(shown.size).toBeGreaterThan(askable('landmarks').flatMap((c) => thingsAbout(c.id)).length * 0.85);
  });
  it('a mountain on a border is right with either country', () => {
    const r = { ...fromQuestions({ mode: 'landmarks', level: 'brutal', regions }, ['NP'], mulberry32(1)), landmark: 'everest' };
    expect(answer(r, 'CN').outcomes).toEqual(['first']);
    expect(answer(r, 'IN').outcomes).toEqual(['missed']);
  });
});

describe('languages', () => {
  it('Finnish for anyone whose browser knows Finnish, English for others, and the own choice first', () => {
    expect(pickLang(null, ['fi-FI', 'en'])).toBe('fi');
    expect(pickLang(null, ['en-US', 'fi'])).toBe('fi');
    expect(pickLang(null, ['sv-SE', 'en'])).toBe('en');
    expect(pickLang(null, ['fil-PH'])).toBe('en');
    expect(pickLang('en', ['fi'])).toBe('en');
    expect(pickLang('xx', ['fi'])).toBe('fi');
    // A shared English link opens in English, unless the player has chosen otherwise
    expect(pickLang(null, ['fi'], true)).toBe('en');
    expect(pickLang('fi', ['en'], true)).toBe('fi');
  });
  it('switches on the fly, typed answers included', () => {
    changeLang('en');
    expect(countryName('FI')).toBe('Finland');
    expect(meaning('country', 'Germany', 'DE')).toBe('DE');
    changeLang('fi');
    expect(countryName('FI')).toBe('Suomi');
    expect(meaning('country', 'Germany', 'DE')).toBe('');
  });
  it('English has everything Finnish has', () => {
    for (const k of ['countries', 'capitals', 'landmarks', 'regions', 'modes'] as const) {
      expect(Object.keys(en[k]).sort()).toEqual(Object.keys(fi[k]).sort());
      expect(Object.values(en[k]).every((v) => v.length > 0)).toBe(true);
    }
    expect(new Set(Object.values(en.countries)).size).toBe(197);
    for (const [name, fact] of Object.values(en.landmarks) as [string, string][]) {
      expect(name.length).toBeLessThan(32);
      expect(fact.length).toBeGreaterThan(20);
      expect(fact.length).toBeLessThanOrEqual(110);
    }
  });
});

describe('moving on by itself', () => {
  const done = (mode: (typeof modes)[number], level: 'easy' | 'hard' | 'brutal', pick: string) =>
    answer(fromQuestions({ mode, level, regions }, ['FI']), pick);
  it('is quick after a right answer and slower when there is something to look at', () => {
    expect(autoNext(done('flags', 'hard', 'FI'))).toBe(2000);
    expect(autoNext(done('flags', 'hard', 'SE'))).toBe(7000);
    expect(autoNext(done('landmarks', 'hard', 'FI'))).toBe(4000);
    expect(autoNext(done('landmarks', 'hard', 'SE'))).toBe(7000);
    expect(autoNext({ ...done('landmarks', 'hard', 'FI'), landmark: 'olavinlinna', fresh: true })).toBe(10000);
    expect(autoNext({ ...done('landmarks', 'hard', 'FI'), landmark: 'FI', fresh: true })).toBe(4000);
    expect(autoNext({ ...done('landmarks', 'hard', 'SE'), landmark: 'olavinlinna', fresh: true })).toBe(10000);
    expect(autoNext({ ...done('landmarks', 'hard', 'SE'), landmark: 'FI', fresh: true })).toBe(7000);
    expect(autoNext({ ...done('flags', 'hard', 'FI'), fresh: true })).toBe(3500);
    expect(autoNext({ ...done('flags', 'hard', 'SE'), fresh: true })).toBe(7000);
  });
  it('waits while the question is open and after typed answers', () => {
    expect(autoNext(fromQuestions({ mode: 'flags', level: 'hard', regions }, ['FI']))).toBeNull();
    expect(autoNext(done('flags', 'easy', 'SE'))).toBeNull();
    expect(autoNext(done('capitals', 'brutal', 'FI'))).toBeNull();
    expect(autoNext(done('find', 'brutal', 'FI'))).toBe(2000);
  });
});

describe('seen landmarks', () => {
  const entry = { streak: 1, misses: 0 };
  it('is taken from progress at first, but only where it is certain', () => {
    const one = countries.find((c) => landmarksIn(c.id).length === 1)!.id;
    const many = countries.find((c) => landmarksIn(c.id).length > 1)!.id;
    expect(parseSeen(null, { [one]: entry, [many]: entry })).toEqual([landmarksIn(one)[0]!.id]);
  });
  it('is read back as saved, without rubbish', () => {
    expect(parseSeen(['a', 'a', 3, null], {})).toEqual(['a']);
  });
});

describe('fanfares', () => {
  const outcomes = (first: number, missed: number) => [...Array(first).fill('first'), ...Array(missed).fill('missed')] as ('first' | 'missed')[];
  it('follow the greatest thing the round brought', () => {
    expect([[1, 4], [3, 2], [4, 1], [5, 0], [15, 0], [1, 0]].map(([a, b]) => occasionOf(outcomes(a!, b!), []))).toEqual(['gentle', 'good', 'great', 'flawless', 'flawlessLong', 'good']);
    const r = outcomes(5, 0);
    expect(occasionOf(r, [], true)).toBe('open');
    expect(([1, 2, 3] as const).map((tier) => occasionOf(r, [{ id: 'find.europe', tier }], true))).toEqual(['bronze', 'silver', 'gold']);
    expect(occasionOf(r, ['find.europe', 'rounds', 'known'].map((id) => ({ id, tier: 1 })))).toBe('silver');
    expect(occasionOf(r, [{ id: 'find.europe', tier: 3 }, { id: 'find.all', tier: 3 }])).toBe('master');
    expect(occasionOf(r, [{ id: 'find.all', tier: 3 }, { id: 'platinum', tier: 4 }])).toBe('platinum');
  });
  it('grow with the success, and are never too loud', () => {
    for (const row of [['gentle', 'good', 'great', 'flawless', 'flawlessLong'], ['bronze', 'silver', 'gold', 'master', 'platinum']] as const) {
      const lengths = row.map((x) => lengthOf(melodies[x]));
      expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    }
    for (const x of occasions) {
      const notes = melodies[x];
      for (const { at } of notes) expect(notes.filter((n) => n.at <= at && at < n.at + n.dur).reduce((sum, n) => sum + n.vol, 0), x).toBeLessThan(0.8);
      expect(lengthOf(notes), x).toBeLessThan(6.5);
    }
  });
});

describe('chime', () => {
  it('climbs through every scale and keeps growing on a long streak', () => {
    for (let n = 1; n <= 80; n++) {
      const [now, later] = [chime(n), chime(n + 1)];
      if (now.top) expect(later.notes.length).toBeGreaterThanOrEqual(now.notes.length);
      else expect(later.notes[0]).toBeGreaterThan(now.notes[0]!);
      expect(later.notes).not.toEqual(now.notes);
      expect(Math.max(...now.notes)).toBeLessThan(4000);
    }
    expect([8, 16, 24].every((n) => chime(n).top)).toBe(true);
    expect([1, 9, 17].map((n) => chime(n).notes.length)).toEqual([2, 3, 4]);
  });
});

describe('mastery of a country', () => {
  it('goes from bronze to silver on the hard level and to gold with three in a row', () => {
    let p = record({}, 'FI', 'first', 1, 'easy');
    expect(masteryOf(p, 'FI')).toBe(1);
    p = record(p, 'FI', 'first', 2, 'hard');
    expect(masteryOf(p, 'FI')).toBe(2);
    p = record(p, 'FI', 'first', 3, 'easy');
    expect(masteryOf(p, 'FI')).toBe(3);
    p = record(p, 'FI', 'missed', 4, 'hard');
    expect(masteryOf(p, 'FI')).toBe(0);
    expect(masteryOf(p, 'SE')).toBe(0);
  });
});

describe('small countries', () => {
  const none = Object.fromEntries(modes.map((m) => [m, {}])) as Record<(typeof modes)[number], {}>;
  it('asks all of them and nothing else, on the map of their continent', () => {
    expect(SMALL.size).toBe(25);
    for (const level of ['easy', 'hard', 'brutal'] as const) {
      for (const mode of modes) {
        expect(new Set(plan({ mode, level, regions, small: true }, {}))).toEqual(SMALL);
        let r = startRound({ mode, level, regions, small: true, length: ENDLESS }, {}, mulberry32(5));
        for (let i = 0; i < 80; i++) {
          expect(SMALL.has(target(r))).toBe(true);
          if (mode === 'find') expect(mapOf(r)).toBe(countries.find((c) => c.id === target(r))!.region);
          r = next(answer(r, i % 5 ? target(r) : ''));
        }
      }
    }
  });
  it('are mixed from all the games, with others like them as wrong options', () => {
    let r = surprise(none, () => 'hard', 15, regions, mulberry32(2), true);
    expect(new Set(r.questions).size).toBe(15);
    expect(r.questions.every((id) => SMALL.has(id))).toBe(true);
    for (const mode of modes) expect(r.mix!.filter((q) => q.mode === mode).length, mode).toBeGreaterThanOrEqual(3);
    for (; r.index < r.questions.length; r = next(answer(r, target(r)))) expect(r.options.every((id) => SMALL.has(id)), `${r.mode} ${r.options}`).toBe(true);
  });
  it('are no longer chosen in the settings', () => {
    // Once chosen on the home page, now a special game: an old choice must not stay on unseen
    expect(parseSettings({ small: true })).toEqual(defaults);
  });
});

describe('moving to another address', () => {
  const S = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`maapeli.${k}`, typeof v === 'string' ? v : JSON.stringify(v)]));
  const get = (s: Record<string, string>, k: string) => JSON.parse(s[`maapeli.${k}`]!);
  const old = S({ 'progress.find': { FI: { streak: 3, misses: 0, seen: 10, hard: true }, SE: { streak: 1, misses: 0, seen: 50 } }, stats: { rounds: 9, perfect: 1 }, trophies: { rounds: 1, 'find.europe': 2 }, landmarks: ['a', 'b'], lang: 'en', theme: 'dark' });
  it('an empty address gets everything', () => {
    expect(merge({}, old)).toEqual(old);
  });
  it('nothing learned is lost, the later answer counts and choices made here stay', () => {
    const here = S({ 'progress.find': { FI: { streak: 0, misses: 1, seen: 20 }, SE: { streak: 0, misses: 1, seen: 40 }, NO: { streak: 1, misses: 0, seen: 1 } }, stats: { rounds: 3, perfect: 4 }, trophies: { rounds: 2 }, landmarks: ['b', 'c'], lang: 'fi' });
    const m = merge(here, old);
    expect(get(m, 'progress.find')).toEqual({ FI: { streak: 0, misses: 1, seen: 20, hard: true }, SE: { streak: 1, misses: 0, seen: 50 }, NO: { streak: 1, misses: 0, seen: 1 } });
    expect(get(m, 'stats')).toEqual({ rounds: 9, perfect: 4 });
    expect(get(m, 'trophies')).toEqual({ rounds: 2, 'find.europe': 2 });
    expect(get(m, 'landmarks')).toEqual(['b', 'c', 'a']);
    expect([m['maapeli.lang'], m['maapeli.theme']]).toEqual([undefined, 'dark']);
    expect(merge({ ...here, ...m }, old)['maapeli.progress.find']).toBe(m['maapeli.progress.find']);
  });
  it('fits in a link and survives broken ones', async () => {
    const full = S(Object.fromEntries(modes.map((m) => [`progress.${m}`, Object.fromEntries(countries.map((c, i) => [c.id, { streak: i % 9, misses: i % 4, seen: 1798700000000 + i * 7919313, hard: true }]))])));
    const link = await pack(full);
    expect(link.length).toBeLessThan(20000);
    expect(link).toMatch(/^[\w-]+$/);
    expect(await unpack(link)).toEqual(full);
    await expect(unpack('zxx')).rejects.toThrow();
    expect(merge({}, { 'maapeli.progress.find': 'rubbish', 'other.key': 'x' })).toEqual({ 'maapeli.progress.find': '{}' });
  });
});

describe('answers on the map', () => {
  const play = (level: 'easy' | 'hard') => {
    let r = fromQuestions({ mode: 'find', regions: ['europe'], level }, ['FI', 'SE', 'NO', 'DK']);
    r = next(answer(r, 'FI'));
    r = answer(r, 'FR');
    if (r.phase === 'retry') r = answer(r, 'SE');
    r = answer(next(r), 'FR');
    if (r.phase === 'retry') r = answer(r, 'FR');
    return next(r);
  };
  it('stay on the easy level only', () => {
    expect(answered(play('easy'))).toEqual({ FI: 'first', SE: 'second', NO: 'missed' });
    expect(answered(play('hard'))).toEqual({});
  });
  it('a mixed round shows only what was asked on the map', () => {
    const r = play('easy');
    const mix = (['find', 'flags', 'find', 'find'] as const).map((mode, i) => ({ id: r.questions[i]!, mode, level: 'easy' as const }));
    expect(answered({ ...r, mix })).toEqual({ FI: 'first', NO: 'missed' });
  });
});

describe('the strong line of a map', () => {
  it('is cut in short pieces that still meet', () => {
    const ring = Array.from({ length: 200 }, (_, i) => `${i},${i % 7}`);
    const pieces = inPieces(`M${ring.join('L')}ZM1,1L1,1L2,1L2,2ZM5,5L6,5L6,6Z`);
    expect(Math.max(...pieces.map((x) => x.split(/[ML]/).length))).toBeLessThan(140);
    const long = pieces.slice(0, 4).map((x) => x.split('M')[1]!.split('L'));
    long.forEach((x, i) => { if (i) expect(x[0]).toBe(long[i - 1]!.at(-1)); });
    expect(long.at(-1)!.at(-1)).toBe(ring[0]);
    expect(pieces.at(-1)).toContain('M1,1L2,1L2,2L1,1');
  });
});

describe('a round left in the middle', () => {
  const round = startRound({ mode: 'flags', regions: ['europe'], level: 'easy', length: 5 }, {}, mulberry32(4));
  const kept = { format: 1, at: 1000, player: 'a', round, free: true, won: ['x'], opened: [] };
  it('goes on as it was, after any answer', () => {
    const on = answer(round, target(round));
    expect(parseUnfinished(JSON.parse(JSON.stringify({ ...kept, round: on })), 'a', 2000)).toEqual({ round: on, free: true, won: ['x'], opened: [] });
  });
  it('is not for another player, nor after hours, nor when it is over or broken', () => {
    expect(parseUnfinished(kept, 'b', 2000)).toBeNull();
    expect(parseUnfinished(kept, 'a', 1000 + 3 * 3600_000)).toBeNull();
    expect(parseUnfinished({ ...kept, round: { ...round, index: 5 } }, 'a', 2000)).toBeNull();
    expect(parseUnfinished({ ...kept, round: { ...round, options: undefined } }, 'a', 2000)).toBeNull();
    expect(parseUnfinished({ ...kept, format: 0 }, 'a', 2000)).toBeNull();
    for (const x of [null, 3, 'x', [], {}]) expect(parseUnfinished(x, 'a', 2000)).toBeNull();
  });
});

describe('all the games as one', () => {
  const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
  it('a country is as well known as in the game where it is known best', () => {
    const all = { ...none, find: { FI: { streak: 0, misses: 2 }, SE: { streak: 1, misses: 0 } }, flags: { FI: { streak: 3, misses: 0, hard: true }, NO: { streak: 0, misses: 1 } } };
    const one = asOne(all, ['find', 'flags']);
    expect(['FI', 'SE', 'NO', 'DK'].map((id) => statusOf(one, id))).toEqual(['known', 'known', 'learning', 'unseen']);
    expect(masteryOf(one, 'FI')).toBe(3);
  });
  it('a new game never takes anything away, and one not open yet does not count', () => {
    const all = { ...none, find: { FI: { streak: 1, misses: 0 } }, flags: { FI: { streak: 0, misses: 9 }, SE: { streak: 1, misses: 0 } } };
    expect(countCountries(asOne(all, ['find']), 'find', 'known')).toBe(1);
    expect(countCountries(asOne(all, ['find', 'flags']), 'find', 'known')).toBe(2);
  });
});

describe('facts about countries', () => {
  it('every country has them in both languages', () => {
    for (const lang of ['en', 'fi'] as const) {
      changeLang(lang);
      for (const c of countries) {
        expect(factsOf(c.id), c.id).toHaveLength(4);
        const claims = claimsOf(c.id);
        expect(claims.length, c.id).toBeGreaterThanOrEqual(c.region === 'south-america' ? 5 : 3);
        for (const x of claims) {
          expect(x.length, x).toBeGreaterThan(20);
          expect(x.length, x).toBeLessThan(105);
        }
      }
    }
  });
  it('are rounded and short', () => {
    expect(factsOf('FI').map((f) => f.join(': ').replace(/\s/g, ' '))).toEqual(['Asukkaita: 5,6 miljoonaa', 'Pinta-ala: 338 000 km²', 'Kielet: suomi, ruotsi', 'Raha: euro']);
    expect(factsOf('VA').slice(0, 2).map((f) => f[1].replace(/\s/g, ' '))).toEqual(['900', '0,5 km²']);
    expect(factsOf('ZA')[2]![1]).toMatch(/ ym\.$/);
  });
});

describe('map colours', () => {
  it('trade places so that every country looks different from the last time', () => {
    const rng = mulberry32(5);
    let before = recolour(undefined, rng);
    for (let i = 0; i < 200; i++) {
      const now = recolour(before, rng);
      expect([...now].sort()).toEqual([0, 1, 2, 3, 4]);
      expect(now.some((c, k) => c === before[k])).toBe(false);
      before = now;
    }
  });
});

describe('clearing the map on an endless round', () => {
  const right = (r: ReturnType<typeof startRound>) => answer(r, target(r));
  it('happens after every country once, when all are right', () => {
    for (const level of ['easy', 'hard'] as const) {
      let r = right(startRound({ mode: 'find', level, regions: ['europe'], length: ENDLESS }, {}, mulberry32(2)));
      let n = 1;
      while (!cleared(r) && n < 300) { r = right(next(r)); n++; }
      expect([cleared(r), n, clearedCount(r, 'all'), autoNext(r)]).toEqual(['all', 46, 46, null]);
      // Going on starts a new lap with a clean map
      r = next(r);
      expect(answered(r)).toEqual({});
      r = right(r); n = 1;
      while (!cleared(r) && n < 300) { r = right(next(r)); n++; }
      expect(n).toBeLessThanOrEqual(46 + 6);
    }
  });
  it('waits until the missed ones are right', () => {
    const rng = mulberry32(8);
    let r = startRound({ mode: 'find', level: 'easy', regions: ['oceania'], length: ENDLESS }, {}, rng);
    for (let n = 0; n < 400; n++) {
      const id = target(r);
      const wrong = countries.find((c) => c.region === 'oceania' && c.id !== id)!.id;
      if (n % 9 === 2) r = answer(r, wrong, rng);
      r = answer(r, id, rng);
      if (cleared(r)) break;
      r = next(r, rng);
      expect(target(r)).not.toBe(id);
    }
    expect(cleared(r)).toBe('all');
    expect(Object.values(answered(r)).every((o) => o === 'first')).toBe(true);
    expect(Object.keys(answered(r))).toHaveLength(14);
  });
  it('tells each continent once, and then all of them', () => {
    let r = right(startRound({ mode: 'flags', level: 'easy', regions: ['oceania', 'south-america'], length: ENDLESS }, {}, mulberry32(3)));
    const told: string[] = [];
    for (let n = 0; n < 60; n++) {
      const c = cleared(r);
      if (c) told.push(c);
      if (c === 'all') break;
      r = right(next(r));
    }
    expect(told).toHaveLength(2);
    expect(told[1]).toBe('all');
  });
  it('is not for rounds of a set length', () => {
    let r = right(startRound({ mode: 'find', level: 'easy', regions: ['oceania'], length: 5 }, {}, mulberry32(1)));
    while (r.index < 4) { expect(cleared(r)).toBe(null); r = right(next(r)); }
    expect(cleared(r)).toBe(null);
  });
});

/** All the claims about a country in the current language. */
function claimsOf(id: string): string[] {
  const all: string[] = [];
  for (let n = 1, x; (x = triviaOf(n === 1 ? id : `${id}${n}`)); n++) all.push(x);
  return all;
}

describe('claims', () => {
  it('are as many in both languages, all different, each with a source', () => {
    const count = (lang: 'fi' | 'en') => { changeLang(lang); return countries.map((c) => claimsOf(c.id)); };
    const [en, fi] = [count('en'), count('fi')];
    expect(fi.map((x) => x.length)).toEqual(en.map((x) => x.length));
    for (const all of [en.flat(), fi.flat()]) expect(new Set(all).size).toBe(all.length);
    countries.forEach((c, i) => expect((sources as Record<string, string[]>)[c.id], c.id).toHaveLength(fi[i]!.length));
  });
  it('have explanations in both languages, each for a claim that exists', () => {
    for (const lang of ['en', 'fi'] as const) {
      changeLang(lang);
      for (const id of Object.keys(more)) {
        expect(claimsOf(id.slice(0, 2)), id).toContain(triviaOf(id));
        expect(moreOf(id), id).toMatch(/^\S.{10,78}\.$/);
      }
      expect(moreOf('FI')).toBe('');
    }
    expect(moreOf('IT')).toBe('Maan sisällä olevat pikkuvaltiot ovat San Marino ja Vatikaani.');
  });
  it('are not repeated before everything about the country has been asked', () => {
    const rng = mulberry32(5);
    let seen: string[] = ['kaieteur', 'GY'];
    const asked: string[] = [];
    for (let n = 0; n < 14; n++) {
      const r = startWith(fromQuestions(startRound({ mode: 'landmarks', level: 'easy', regions: ['south-america'], length: 5 }, {}, rng), ['GY']), seen, rng);
      asked.push(r.landmark);
      seen = nowSeen(seen, r.landmark);
    }
    const all = thingsAbout('GY');
    expect(all).toHaveLength(6);
    expect(new Set(asked.slice(0, 4)).size).toBe(4);
    expect(asked.slice(0, 4)).not.toContain('kaieteur');
    expect(asked.slice(4, 6)).toEqual(['kaieteur', 'GY']);
    asked.slice(6).forEach((x, i) => expect(x).toBe(asked[i]));
  });
  it('never give the country away by its name', () => {
    for (const lang of ['en', 'fi'] as const) {
      changeLang(lang);
      for (const c of countries) {
        // Finnish inflects, so the beginning of the name is enough
        const name = countryName(c.id).toLowerCase();
        const stem = lang === 'fi' && name.length > 5 ? name.slice(0, -1) : name;
        for (const x of claimsOf(c.id)) expect(x.toLowerCase(), c.id).not.toContain(stem);
      }
    }
  });
  it('are asked about nearly every country, some with photos too', () => {
    expect(askable('landmarks').length).toBeGreaterThan(190);
    expect(thingsAbout('FI')).toEqual(['olavinlinna', 'FI', 'FI2', 'FI3']);
    expect(thingsAbout('SO')).toEqual(['SO2', 'SO3']);
  });
});

describe('aiming at a medal', () => {
  const stats: Stats = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0, brutal: 0 };
  const none = () => Object.fromEntries(modes.map((m) => [m, {}])) as Parameters<typeof nearest>[0];
  const trophy = (id: string) => trophies.find((x) => x.id === id)!;
  it('any medal is won by getting the rounds right, whatever was missed before', () => {
    const rng = mulberry32(5);
    for (const x of trophies.filter((y) => y.kind === 'region')) {
      const p = none();
      // Some already known, some missed
      askable(x.mode).filter((c) => c.region === x.region).forEach((c, i) => { if (i % 3) p[x.mode] = record(p[x.mode], c.id, i % 3 === 1 ? 'first' : 'missed', 1); });
      let earned = award({}, p, stats);
      for (let rounds = 0; goalOf(x, p, stats, earned); rounds++) {
        expect(rounds, x.id).toBeLessThan(20);
        const g = goalOf(x, p, stats, earned)!;
        let r = goalRound(g, p, 'easy', rng);
        expect(r.questions.length).toBeLessThanOrEqual(15);
        expect(r.questions.length).toBeGreaterThan(0);
        const small = r.questions.length < 15 && g.left <= 5;
        while (!isFinished(r)) {
          expect(countries.find((c) => c.id === target(r))!.region).toBe(x.region);
          p[x.mode] = record(p[x.mode], target(r), 'first', 1);
          r = next(answer(r, target(r), rng), rng);
        }
        earned = award(earned, p, stats);
        if (small) expect(earned[x.id], x.id).toBeGreaterThanOrEqual(g.tier);
      }
      expect(earned[x.id]).toBe(3);
    }
  });
  it('suggests the nearest medal, in the game just played when there are equals, and nothing far away', () => {
    const p = none();
    const near = nearest(p, stats, {}, { mode: 'flags', regions })!;
    expect(near.trophy.mode).toBe('flags');
    expect(near.left).toBe(Math.min(...trophies.filter((x) => x.kind === 'region').map((x) => x.goals[0]!)));
    const all = Object.fromEntries(trophies.map((x) => [x.id, 3])) as Parameters<typeof nearest>[2];
    expect(nearest(p, stats, all, { mode: 'flags', regions })).toBeNull();
    expect(nearest(p, stats, { ...all, 'find.europe': 2 }, { mode: 'flags', regions })).toBeNull();
    expect(46).toBeGreaterThan(NEAR);
    expect(goalOf(trophy('rounds'), p, stats, {})).toBeNull();
  });
  it('stays on the continent just played while it has medals left', () => {
    const p = none();
    const all = Object.fromEntries(trophies.map((x) => [x.id, 3])) as Parameters<typeof nearest>[2];
    const played = { mode: 'find' as const, regions: ['north-america' as const] };
    expect(nearest(p, stats, {}, played)!.trophy.region).toBe('north-america');
    // Another game on the same continent before the same game elsewhere
    const left = { ...all, 'flags.north-america': 0 as const, 'find.oceania': 0 as const };
    expect(nearest(p, stats, left, played)!.trophy.id).toBe('flags.north-america');
    // A medal still far away here does not send the player elsewhere
    expect(nearest(p, stats, { ...all, 'find.north-america': 2, 'find.oceania': 0 }, played)).toBeNull();
    // Nothing left here, or only in a game not open yet
    expect(nearest(p, stats, { ...all, 'find.oceania': 0 }, played)!.trophy.id).toBe('find.oceania');
    expect(nearest(p, stats, left, played, ['find'])!.trophy.id).toBe('find.oceania');
  });
});

describe('special games', () => {
  const stats: Stats = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0, brutal: 0 };
  it('has 50 states with names, and all of them fit on the map', () => {
    expect(states).toHaveLength(50);
    for (const names of [fi.stateNames, en.stateNames]) expect(Object.keys(names).sort()).toEqual(states.map((s) => s.id).sort());
    expect(countryName('US-CA')).toBe('Kalifornia');
    for (const [w, h] of [[390, 480], [1180, 600]] as const) {
      const { spots } = layout('us', w, h);
      for (const s of states) {
        const p = spots.get(s.id)!;
        expect(p.x > 0 && p.x < w && p.y > 0 && p.y < h, s.id).toBe(true);
      }
    }
  });
  it.each(['easy', 'hard', 'brutal'] as const)('%s: every state comes up and can be learned', (level) => {
    const rng = mulberry32(2);
    let p = {};
    let now = 0;
    for (let i = 0; i < 40 && askedIn.states.filter((x) => statusOf(p, x.id) === 'known').length < 50; i++) {
      let r = specialRound('states', p, level, rng);
      expect(mapOf(r)).toBe('us');
      expect(new Set(r.questions).size).toBe(r.questions.length);
      while (!isFinished(r)) {
        const id = target(r);
        if (level === 'easy' && now % 5 === 0) {
          r = answer(r, id === 'US-TX' ? 'US-FL' : 'US-TX', rng);
          expect(r.phase).toBe('retry');
          expect(r.hint).toContain(id);
          expect(new Set(r.hint).size).toBe(4);
          expect(r.hint.every((x) => x.startsWith('US-'))).toBe(true);
        }
        r = answer(r, id, rng);
        p = record(p, id, r.outcomes[r.index]!, ++now, r.level);
        r = next(r, rng);
      }
    }
    expect(Object.keys(p).length).toBe(50);
  });
  it('a special game is half familiar on easy, and mostly about the unknown on hard', () => {
    const sure = states.slice(0, 20).map((s) => s.id);
    const p = Object.fromEntries(sure.map((id, i) => [id, { streak: 3, misses: 0, seen: i + 1 }]));
    for (const [level, familiar] of [['easy', 5], ['hard', 2], ['brutal', 2]] as const) {
      const r = specialRound('states', p, level, mulberry32(3));
      expect(r.questions.length).toBe(10);
      expect(r.questions.filter((id) => sure.includes(id)).length, level).toBe(familiar);
      expect(sure).toContain(r.questions[0]);
    }
    expect(specialRound('states', {}, 'easy', mulberry32(3)).questions.length).toBe(10);
  });
  it('states open with silver from the map of North America, and stay open', () => {
    const p = Object.fromEntries(modes.map((m) => [m, {}])) as Parameters<typeof towards>[1];
    expect(isOpen('states', { 'find.north-america': 1 })).toBe(false);
    expect(isOpen('states', { 'find.north-america': 2 })).toBe(true);
    expect(isOpen('states', { 'flags.north-america': 3 })).toBe(false);
    expect(towards('states', p, stats, {})).toEqual({ n: 0, goal: 16 });
    expect(towards('small', p, stats, {})).toEqual({ n: 0, goal: 10 });
  });
  it('gives no direction to the states drawn in the corner', () => {
    expect(clue('US-TX', 'US-AK')).toEqual({ direction: null, size: 'bigger' });
    expect(clue('US-FL', 'US-CA').direction).toBe('west');
    expect(fi.stateClue({ direction: null, size: null })).toBe('Oikea osavaltio on yksi värillisistä.');
    expect(fi.clue({ direction: 'north', size: 'bigger' })).toBe('Oikea maa on pohjoisempana ja isompi. Se on yksi värillisistä.');
  });
});

describe('moving progress with a link', () => {
  const at = Date.UTC(2026, 11, 31, 10);
  const learned = (ids: string[]) => Object.fromEntries(ids.map((id, i) => [id, { streak: i % 9, misses: i % 4, seen: at + i * 600_000, ...(i % 3 ? { hard: true } : {}) }]));
  const S = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`maapeli.${k}`, JSON.stringify(v)]));
  const full = S({
    ...Object.fromEntries(modes.map((m) => [`progress.${m}`, learned(countries.map((c) => c.id))])), 'progress.states': learned(states.map((s) => s.id)),
    stats: { rounds: 120, perfect: 7 }, trophies: Object.fromEntries(trophies.map((x) => [x.id, 2])), landmarks: landmarks.map((l) => l.id),
  });
  const viima = { ids: ['abc123defg'], name: 'Viima' };
  it('brings everything learned and won, states too, and stays short', async () => {
    const code = await toCode({ ...full, 'maapeli.lang': 'en' }, viima);
    expect(code).toMatch(/^[\w-]+$/);
    expect(code.length).toBeLessThan(7000);
    const { things: back, who } = await fromCode(code);
    expect(who).toEqual(viima);
    for (const k of Object.keys(full)) expect(JSON.parse(back[k]!), k).toEqual(JSON.parse(full[k]!));
    expect(back['maapeli.lang']).toBeUndefined();
    expect(sumOf(back)).toEqual(sumOf(full));
    expect(Object.keys(JSON.parse(merge({}, back)['maapeli.progress.states']!))).toHaveLength(50);
    const half = S({ 'progress.find': learned(countries.slice(0, 40).map((c) => c.id)) });
    expect((await toCode(half, viima)).length).toBeLessThan(600);
    expect((await fromCode(await toCode({}, viima))).things).toEqual({ 'maapeli.stats': '{}', 'maapeli.trophies': '{}' });
  });
  it('notices a changed or cut link', async () => {
    const code = await toCode(full, viima);
    for (const i of [0, 8, 40, code.length - 3]) await expect(fromCode(code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1)), String(i)).rejects.toThrow();
    await expect(fromCode(code.slice(0, -20))).rejects.toThrow();
    await expect(fromCode('')).rejects.toThrow();
    expect(codeIn(`Tässä: https://maapeli.mike.fi/#progress=${code} terveisin`)).toBe(code);
    expect(codeIn('https://maapeli.mike.fi/')).toBeNull();
  });
});

describe('players on the same device', () => {
  const box = new Map<string, string>();
  // As much of localStorage as is used: spreading it gives what is stored
  const fake = () => new Proxy({
    getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if (failAt-- === 0) throw new Error('no room'); box.set(k, String(v)); }, removeItem: (k: string) => { box.delete(k); },
  }, { ownKeys: () => [...box.keys()], getOwnPropertyDescriptor: (_, k) => (box.has(String(k)) ? { value: box.get(String(k)), enumerable: true, configurable: true } : undefined) }) as unknown as Storage;
  let failAt = -1;
  const entry = (n: number) => ({ streak: n, misses: 1, seen: Date.UTC(2026, 11, 1), hard: true });
  const VIIMA = {
    'maapeli.progress.find': JSON.stringify({ FI: entry(4), SE: entry(2) }), 'maapeli.progress.flags': JSON.stringify({ NO: entry(3) }), 'maapeli.progress.states': JSON.stringify({ 'US-TX': entry(2) }),
    'maapeli.stats': '{"rounds":41,"perfect":3}', 'maapeli.trophies': '{"find.europe":2,"rounds":2}', 'maapeli.landmarks': '["olavinlinna"]', 'maapeli.settings': '{"mode":"flags","regions":["asia"],"level":"hard","length":15}',
  };
  const own = () => Object.fromEntries([...box].filter(([k]) => k in VIIMA));
  beforeEach(() => { box.clear(); failAt = -1; for (const [k, v] of Object.entries(VIIMA)) box.set(k, v); box.set('maapeli.theme', 'dark'); vi.stubGlobal('localStorage', fake()); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('whoever has played so far becomes the first player and keeps everything to the letter', () => {
    expect(players()).toHaveLength(1);
    expect(own()).toEqual(VIIMA);
    expect(JSON.parse(box.get('maapeli.copy.first')!)).toEqual(VIIMA);
    change(playing(), { name: '  Viima ' });
    expect(playing().name).toBe('Viima');
    expect(own()).toEqual(VIIMA);
  });
  it('what the home page has had so far is each player\'s own, and starts over when progress is brought in', () => {
    box.set('maapeli.shown', '["choices"]');
    const viima = playing();
    const halla = addPlayer('Halla');
    switchTo(halla);
    expect(box.has('maapeli.shown')).toBe(false);
    box.set('maapeli.shown', '[]');
    putAside(halla, { 'maapeli.stats': '{"rounds":9}' });
    expect(box.has('maapeli.shown')).toBe(false);
    switchTo(viima);
    expect(box.get('maapeli.shown')).toBe('["choices"]');
    expect(own()).toEqual(VIIMA);
    putAside(halla, { 'maapeli.shown': '[]' });
    expect(belongings(halla)).toEqual({ 'maapeli.stats': '{"rounds":9}' });
  });
  it('others start from nothing, and changing back and forth loses nothing', () => {
    const viima = playing();
    const halla = addPlayer('Halla');
    switchTo(halla);
    expect(own()).toEqual({});
    expect(box.get('maapeli.theme')).toBe('dark');
    box.set('maapeli.progress.find', '{"DK":{"streak":1,"misses":0}}');
    for (let i = 0; i < 5; i++) {
      switchTo(viima);
      expect(own()).toEqual(VIIMA);
      switchTo(halla);
      expect(own()).toEqual({ 'maapeli.progress.find': '{"DK":{"streak":1,"misses":0}}' });
    }
    // The one playing cannot be removed
    removePlayer(halla);
    expect(players()).toHaveLength(2);
    const oops = addPlayer('Virhe');
    removePlayer(oops);
    expect(players().map((p) => p.name)).toEqual(['', 'Halla']);
  });
  it('removing one leaves the others as they were, and a copy just in case', () => {
    const viima = playing();
    const halla = addPlayer('Halla');
    switchTo(halla);
    removePlayer(viima);
    expect(players().map((p) => p.name)).toEqual(['Halla']);
    expect(own()).toEqual({});
    expect(JSON.parse(box.get('maapeli.copy.removed')!)).toEqual(VIIMA);
    expect([...box.keys()].filter((k) => k.startsWith('maapeli.player.'))).toEqual([]);
  });
  it('joining keeps what both have learned, and links find the joined one', () => {
    const viima = playing();
    change(viima, { name: 'Viima' });
    const twin = addPlayer('Viima 2', ['twin000001']);
    switchTo(twin);
    box.set('maapeli.progress.find', JSON.stringify({ DK: entry(5), SE: { ...entry(7), seen: Date.UTC(2026, 11, 20) } }));
    box.set('maapeli.trophies', '{"find.europe":1,"flags.asia":3}');
    switchTo(viima);
    const start = new Map(box);
    const check = () => {
      expect(players().map((p) => p.name)).toEqual(['Viima']);
      expect(playing().ids).toEqual([viima.ids[0], 'twin000001']);
      const find = JSON.parse(box.get('maapeli.progress.find')!);
      expect(Object.keys(find).sort()).toEqual(['DK', 'FI', 'SE']);
      expect(find.SE.streak).toBe(7);
      expect(JSON.parse(box.get('maapeli.trophies')!)).toEqual({ 'find.europe': 2, 'flags.asia': 3, rounds: 2 });
      for (const k of ['maapeli.progress.flags', 'maapeli.progress.states', 'maapeli.landmarks', 'maapeli.settings']) expect(JSON.parse(box.get(k)!), k).toEqual(JSON.parse(VIIMA[k as keyof typeof VIIMA]));
    };
    join(twin);
    check();
    // Interrupted at any write: nobody is lost, and trying again finishes it
    for (let i = 0; i < 12; i++) {
      box.clear();
      for (const [k, v] of start) box.set(k, v);
      failAt = i;
      try { join(twin); } catch { /* as if the page had closed */ }
      failAt = -1;
      if (players().length === 2) { expect(belongings(twin)['maapeli.progress.find']).toContain('DK'); join(twin); }
      check();
    }
  });
  it('joining separate histories adds them up, but the same one only once', () => {
    const viima = playing();
    const things = { 'maapeli.stats': '{"rounds":9,"perfect":1,"bestStreak":30}', 'maapeli.progress.find': JSON.stringify({ FI: { streak: 0, misses: 3, seen: Date.UTC(2026, 11, 30) }, IS: entry(3) }) };
    const all = together(viima, things, ['padpad0001']);
    expect(JSON.parse(all['maapeli.stats']!)).toEqual({ rounds: 50, perfect: 4, bestStreak: 30 });
    // Known by one is known, though the other missed it later
    expect(JSON.parse(all['maapeli.progress.find']!).FI.streak).toBe(4);
    expect(sumOf(all).known).toBe(sumOf(VIIMA).known + 1);
    const news = { things, who: { ids: ['padpad0001'], name: 'Viima' } };
    takeIn(news, viima);
    for (let i = 0; i < 3; i++) takeIn(news, playing());
    expect(JSON.parse(box.get('maapeli.stats')!).rounds).toBe(50);
  });
  it('a change interrupted at any point, or without room, loses nothing', () => {
    const viima = playing();
    const halla = addPlayer('Halla');
    const start = new Map(box);
    for (let at = 0; at < 12; at++) {
      for (const from of [viima, halla]) {
        box.clear(); for (const [k, v] of start) box.set(k, v);
        failAt = -1;
        if (from === halla) switchTo(halla);
        failAt = at;
        try { switchTo(from === viima ? halla : viima); } catch { /* cut here */ }
        failAt = -1;
        expect(players(), `${at}`).toHaveLength(2);
        expect(belongings(viima), `${at} ${from === viima}`).toEqual(VIIMA);
        expect(belongings(halla)).toEqual({});
      }
    }
  });
  it('a lost list of players loses no progress', () => {
    const viima = playing();
    switchTo(addPlayer('Halla'));
    box.delete('maapeli.players');
    expect(players().some((p) => p.ids[0] === viima.ids[0] && JSON.stringify(belongings(p)) === JSON.stringify(VIIMA))).toBe(true);
  });
  it('a link goes to the right player, a stranger becomes a new one, and others stay untouched', async () => {
    const viima = playing();
    change(viima, { name: 'Viima' });
    const theirs = (id: string, name: string, find: object) => ({ things: { 'maapeli.progress.find': JSON.stringify(find), 'maapeli.stats': '{"rounds":2}', 'maapeli.trophies': '{}' }, who: { ids: [id], name } });
    expect(untouched()).toBeUndefined();
    const news = theirs('halla00001', 'Halla', { DK: entry(1) });
    expect(sameAs(news.who)).toBeUndefined();
    takeIn(news);
    expect(playing().name).toBe('Halla');
    expect(belongings(viima)).toEqual(VIIMA);
    // The same link again finds the same player
    expect(sameAs(news.who)!.name).toBe('Halla');
    takeIn(theirs('halla00001', 'Halla', { IS: entry(1) }), sameAs(news.who));
    expect(Object.keys(JSON.parse(box.get('maapeli.progress.find')!))).toEqual(['DK', 'IS']);
    expect(players()).toHaveLength(2);
    // Viima started separately on the other device: once told to be the same, known from then on
    const pad = theirs('viimapad01', 'Vii', { FR: entry(1) });
    takeIn(pad, players().find((p) => p.name === 'Viima'));
    expect(playing().name).toBe('Viima');
    expect(Object.keys(JSON.parse(box.get('maapeli.progress.find')!)).sort()).toEqual(['FI', 'FR', 'SE']);
    expect(JSON.parse(box.get('maapeli.trophies')!)).toEqual({ 'find.europe': 2, rounds: 2 });
    expect(sameAs(pad.who)!.ids).toEqual([viima.ids[0], 'viimapad01']);
    expect((await fromCode(await toCode(belongings(playing()), playing()))).who).toEqual({ ids: [viima.ids[0], 'viimapad01'], name: 'Viima', color: viima.color });
  });
  it('on an unused device the one in the link moves in', () => {
    box.clear();
    takeIn({ things: { ...VIIMA }, who: { ids: ['viima00001'], name: 'Viima' } }, untouched());
    expect(players()).toHaveLength(1);
    expect(playing().name).toBe('Viima');
    expect(JSON.parse(box.get('maapeli.progress.find')!)).toEqual(JSON.parse(VIIMA['maapeli.progress.find']));
  });
});

describe('neighbours', () => {
  it('are mutual, and the familiar ones are right', () => {
    for (const c of countries) for (const n of neighboursOf(c.id)) expect(neighboursOf(n), `${c.id} ${n}`).toContain(c.id);
    expect(neighboursOf('FI')).toEqual(['NO', 'RU', 'SE']);
    expect(neighboursOf('FR')).toEqual(['AD', 'BE', 'CH', 'DE', 'ES', 'IT', 'LU', 'MC']);
    expect(neighboursOf('PT')).toEqual(['ES']);
    expect(neighboursOf('IS')).toEqual([]);
    expect(unclear('GB', 'FR') && unclear('FR', 'GB')).toBe(true);
  });
  it.each(['easy', 'hard'] as const)('%s: exactly one option is a neighbour, and none is unclear', (level) => {
    const rng = mulberry32(9);
    for (let i = 0; i < 60; i++) {
      let r = specialRound('neighbours', {}, level, rng);
      while (!isFinished(r)) {
        const id = target(r);
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
        expect(r.options.filter((x) => neighboursOf(id).includes(x))).toEqual([r.neighbour]);
        expect(r.options.some((x) => x === id || unclear(id, x))).toBe(false);
        if (level === 'easy') { r = answer(r, r.options.find((x) => x !== r.neighbour)!, rng); expect(r.phase).toBe('retry'); }
        r = answer(r, r.neighbour!, rng);
        expect(r.outcomes[r.index]).toBe(level === 'easy' ? 'second' : 'first');
        r = next(r, rng);
      }
    }
    expect(askedIn.neighbours.length).toBeGreaterThan(145);
  });
  it('a code opens a game without giving medals, and the opening stays with the player', async () => {
    const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
    const zero = { rounds: 0, perfect: 0, bestStreak: 0, comebacks: 0, longest: 0, brutal: 0 };
    expect(openedWith('')).toBeNull();
    expect(openedWith('EI OLE KOODI')).toBeNull();
    for (const x of specials) expect(openedWith(` ${CODES[x].toLowerCase()} `)).toEqual([x]);
    expect(openedWith('https://maapeli.mike.fi/#koodi=kompassi')).toEqual(specials);
    expect(codeInLink('Kokeile: https://maapeli.mike.fi/#koodi=abc%20d ja pelaa')).toBe('abc d');
    expect(codeInLink('https://maapeli.mike.fi/#progress=abc')).toBeNull();
    expect(codeInLink('#koodi=%')).toBeNull();
    const before = award({}, none, zero);
    const now = withOpened(before, ['states']);
    expect(specials.filter((x) => isOpen(x, now))).toEqual(['states']);
    expect(medalCount(now)).toBe(medalCount(before));
    expect(isOpen('states', award(now, none, zero))).toBe(true);
    const moved = await fromCode(await toCode({ 'maapeli.trophies': JSON.stringify(now) }, { ids: ['a'], name: 'V' }));
    expect(isOpen('states', JSON.parse(moved.things['maapeli.trophies']!))).toBe(true);
    expect(isOpen('states', JSON.parse(merge({ 'maapeli.trophies': '{"find.europe":1}' }, moved.things)['maapeli.trophies']!))).toBe(true);
  });
  it('open with silver from the map of two continents', () => {
    expect(isOpen('neighbours', { 'find.europe': 2, 'flags.asia': 3, 'find.asia': 1 })).toBe(false);
    expect(isOpen('neighbours', { 'find.europe': 2, 'find.south-america': 3 })).toBe(true);
  });
});

describe('shapes', () => {
  it.each(['easy', 'hard'] as const)('%s: options are different countries with an outline, the right one among them', (level) => {
    const rng = mulberry32(4);
    const ok = new Set(withShape.map((c) => c.id));
    for (let i = 0; i < 40; i++) {
      let r = specialRound('shapes', {}, level, rng);
      while (!isFinished(r)) {
        const id = target(r);
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
        expect(r.options).toContain(id);
        expect(r.options.every((x) => ok.has(x))).toBe(true);
        r = next(answer(r, id, rng), rng);
      }
      expect(r.outcomes.every((o) => o === 'first')).toBe(true);
    }
  });
  it('every asked country has an outline to draw', () => {
    for (const c of withShape) expect(silhouette(c.id).length, c.id).toBeGreaterThan(100);
  });
  it('open with silver from the flags of two continents', () => {
    expect(isOpen('shapes', { 'find.europe': 3, 'find.asia': 3, 'flags.asia': 2 })).toBe(false);
    expect(isOpen('shapes', { 'flags.europe': 2, 'flags.asia': 2 })).toBe(true);
  });
});

describe('the largest country', () => {
  it.each(['easy', 'hard'] as const)('%s: the right one is clearly the largest, in figures and as drawn', (level) => {
    const rng = mulberry32(5);
    const [least] = APART[level];
    const kinds = new Set<string>();
    for (let i = 0; i < 40; i++) {
      let r = specialRound('bigger', {}, level, rng);
      while (!isFinished(r)) {
        const id = target(r);
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 4);
        for (const x of r.options.filter((o) => o !== id)) expect(measure(r.by!)(id) / measure(r.by!)(x), `${id} ${x}`).toBeGreaterThanOrEqual(least);
        kinds.add(`${r.by}${r.order ? ' in order' : ''}`);
        r = next(answer(r, r.order ? inOrder(r).join(' ') : id, rng), rng);
      }
      expect(r.outcomes.every((o) => o === 'first')).toBe(true);
    }
    expect([...kinds].sort()).toEqual(level === 'easy' ? ['area', 'people'] : ['area', 'area in order', 'people', 'people in order']);
  });
  it('in order: neighbours in the row differ clearly, and any other order is wrong', () => {
    const rng = mulberry32(9);
    let n = 0;
    for (let i = 0; i < 60; i++) for (let r = specialRound('bigger', {}, 'hard', rng); !isFinished(r); ) {
      if (r.order) {
        n++;
        const row = inOrder(r);
        const of = measure(r.by!);
        row.slice(1).forEach((x, k) => expect(of(x) / of(row[k]!)).toBeGreaterThanOrEqual(APART.order[0]));
        const [a, b, ...rest] = row;
        expect(answer(r, [b, a, ...rest].join(' ')).outcomes.at(-1)).toBe('missed');
      }
      r = next(answer(r, target(r), rng), rng);
    }
    expect(n).toBeGreaterThan(200);
  });
  it('opens with silver from the capitals of two continents', () => {
    expect(isOpen('bigger', { 'capitals.europe': 2, 'flags.asia': 3 })).toBe(false);
    expect(isOpen('bigger', { 'capitals.europe': 2, 'capitals.asia': 2 })).toBe(true);
  });
});

describe('languages', () => {
  it('each has a greeting, a country and an id of its own', () => {
    expect(new Set(languages.map((l) => l.id)).size).toBe(languages.length);
    for (const l of languages) {
      expect(l.countries.length, l.code).toBeGreaterThan(0);
      expect(l.id).toMatch(/^L-[A-Z]{2}$/);
      expect([l.hello, l.say.fi, l.say.en].every((x) => x.length > 1), l.code).toBe(true);
      expect([l.means.fi || l.code === 'fi', l.means.en || l.code === 'en'].every(Boolean), l.code).toBe(true);
    }
  });
  it.each(['easy', 'hard'] as const)('%s: official in exactly one of the options', (level) => {
    const rng = mulberry32(6);
    for (let i = 0; i < 60; i++) {
      let r = specialRound('hello', {}, level, rng);
      while (!isFinished(r)) {
        const l = language(target(r));
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
        expect(r.options.filter((x) => l.avoid.has(x)), l.code).toEqual([r.neighbour]);
        expect(l.countries).toContain(r.neighbour);
        r = next(answer(r, r.neighbour!, rng), rng);
      }
      expect(r.outcomes.every((o) => o === 'first')).toBe(true);
    }
  });
  it('what is known moves to another device', async () => {
    const known = { 'L-ES': { streak: 2, misses: 1, seen: Date.UTC(2026, 11, 1) }, 'L-ZG': { streak: 1, misses: 0, seen: Date.UTC(2026, 11, 2) } };
    const code = await toCode({ 'maapeli.progress.hello': JSON.stringify(known) }, { ids: ['a'], name: 'X' });
    const back = await fromCode(code);
    expect(JSON.parse(back!.things['maapeli.progress.hello']!)).toEqual(known);
  });
});

describe('waters and mountains', () => {
  it('each has an id, a place, a source, and a name and a fact in both languages', () => {
    expect(new Set(nature.map((x) => x.id)).size).toBe(nature.length);
    expect(Object.keys(natureSources).sort()).toEqual(nature.map((x) => x.id).sort());
    for (const x of nature) {
      expect(x.id).toMatch(/^N-[A-Z]{2}$/);
      for (const l of ['fi', 'en'] as const) { expect(x.name[l], x.id).toBeTruthy(); expect(x.fact[l], x.id).toMatch(/^.{15,105}\.$/); }
      const { lands, it: shape, at } = natureMap(x.id);
      expect(lands.length, x.id).toBeGreaterThan(50);
      expect(x.kind === 'peak' || shape.length > 10, x.id).toBe(true);
      expect(at.every(Number.isFinite), x.id).toBe(true);
    }
  });
  it('a thousand is never split over two lines, in any text', () => {
    const all = JSON.stringify([nature, happenings, more, triviaFi, landmarksFi]);
    expect(all.match(/\d \d{3}(?!\d)/g)).toBeNull();
  });
  it.each(['easy', 'hard'] as const)('%s: options are of the same kind, far enough from each other to be told apart', (level) => {
    const rng = mulberry32(8);
    for (let i = 0; i < 40; i++) {
      let r = specialRound('nature', {}, level, rng);
      while (!isFinished(r)) {
        const it = naturalThing(target(r))!;
        const others = r.options.filter((x) => x !== it.id).map((x) => naturalThing(x)!);
        expect(new Set(r.options).size).toBe(level === 'easy' ? 3 : 6);
        expect(r.options).toContain(it.id);
        for (const x of others) { expect(x.kind).toBe(it.kind); expect(geoDistance(x.point, it.point) * 6371, `${x.id} ${it.id}`).toBeGreaterThan(500); }
        r = next(answer(r, it.id, rng), rng);
      }
      expect(r.outcomes.every((o) => o === 'first')).toBe(true);
    }
  });
  it('what is known moves to another device', async () => {
    const known = { 'N-NI': { streak: 2, misses: 1, seen: Date.UTC(2027, 0, 1) } };
    const back = await fromCode(await toCode({ 'maapeli.progress.nature': JSON.stringify(known) }, { ids: ['a'], name: 'X' }));
    expect(JSON.parse(back!.things['maapeli.progress.nature']!)).toEqual(known);
  });
});

describe('mixing in free play', () => {
  it('is there as soon as all four games are, before Play mixes them', () => {
    expect(canMix(['find', 'flags', 'landmarks', 'choices'])).toBe(false);
    expect(canMix(['find', 'flags', 'landmarks', 'capitals'])).toBe(true);
  });
});

describe('time machine', () => {
  it('each event has an id, a year, a country and its texts, which do not name the country', () => {
    expect(new Set(happenings.map((h) => h.id)).size).toBe(happenings.length);
    expect(new Set(happenings.map((h) => countries.find((c) => c.id === h.country)!.region)).size).toBe(regions.length);
    for (const h of happenings) {
      expect(h.id).toMatch(/^H-[A-Z]{2}$/);
      expect(Number.isInteger(h.year), h.id).toBe(true);
      for (const l of ['fi', 'en'] as const) {
        expect([h.what[l].length > 10, h.what[l].length <= 72, h.more[l].length > 10, h.more[l].length <= 110], `${h.id} ${h.what[l]} ${h.more[l]}`).toEqual([true, true, true, true]);
      }
    }
  });
  it.each(['easy', 'hard'] as const)('%s: the place is found on a map it is on', (level) => {
    const rng = mulberry32(3);
    for (let i = 0; i < 20; i++) {
      let r = specialRound('history', {}, level, rng);
      while (!isFinished(r)) {
        const at = happening(target(r))!.country;
        expect(mapOf(r)).toBe(level === 'easy' ? countries.find((c) => c.id === at)!.region : 'world');
        const wrong = answer(r, at === 'FR' ? 'DE' : 'FR', rng);
        expect(wrong.phase).toBe(level === 'easy' ? 'retry' : 'done');
        if (level === 'easy') expect(wrong.hint).toContain(at);
        r = next(answer(r, at, rng), rng);
      }
      expect(r.outcomes.every((o) => o === 'first')).toBe(true);
    }
  });
  it('opens with silver from three continents, and what is known moves to another device', async () => {
    const two = { 'landmarks.europe': 2, 'landmarks.asia': 2 } as const;
    expect([isOpen('hello', two), isOpen('history', two), isOpen('history', { ...two, 'landmarks.africa': 2 })]).toEqual([true, false, true]);
    const known = { 'H-PO': { streak: 1, misses: 0, seen: Date.UTC(2026, 11, 1) } };
    const back = await fromCode(await toCode({ 'maapeli.progress.history': JSON.stringify(known) }, { ids: ['a'], name: 'X' }));
    expect(JSON.parse(back!.things['maapeli.progress.history']!)).toEqual(known);
  });
});

describe('what is said of a round', () => {
  // f = first try, s = second, m = missed
  const of = (marks: string, level: 'easy' | 'hard' = 'easy') => verdict({ level, outcomes: [...marks].map((x) => (x === 'f' ? 'first' : x === 's' ? 'second' : 'missed')) });
  it.each<[string, Verdict]>([
    ['fffff', 'flawless'], ['f'.repeat(15), 'amazing'], ['ff', 'goodStart'],
    ['ffffs', 'close'], ['mffff', 'close'], ['f'.repeat(18) + 'mm', 'close'],
    ['ffmfffffmf', 'great'], ['mmmsmfffff', 'finish'], ['sssss', 'foundAll'], ['ffsfs', 'foundAll'],
    ['fmffm', 'good'], ['fmfmm', 'half'], ['fmmsm', 'some'], ['mmmsm', 'start'], ['m', 'goOn'], ['fmm', 'goOn'],
  ])('%s: %s', (marks, expected) => expect(of(marks)).toBe(expected));
  it('trying a harder level is brave', () => expect([of('fmmmm', 'hard'), of('mmmmm', 'hard'), of('ffmmf', 'hard')]).toEqual(['brave', 'brave', 'good']));
});

describe('a new player', () => {
  const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
  const one = { FI: { streak: 1, misses: 0, seen: 1 } };
  const shown = (parts: Part[], right = 0): Shown => ({ parts, right });
  it('starts with a taste of every game, from things that most know', () => {
    for (let n = 0; n < 60; n++) {
      let r = taste(mulberry32(n));
      const games: string[] = [];
      expect(new Set(r.questions).size).toBe(5);
      while (!isFinished(r)) {
        games.push(r.mode);
        expect(FAMILIAR.has(target(r))).toBe(true);
        if (r.mode === 'landmarks') expect(isClaim(r.landmark)).toBe(false);
        r = next(answer(r, target(r)), mulberry32(n));
      }
      expect(games).toEqual(['find', 'flags', 'landmarks', 'capitals', 'find']);
    }
  });
  it('gets one new thing after a round: a game when it is earned, otherwise something else', () => {
    let s = shown([]);
    const order: Part[][] = [];
    for (let round = 0; round < 12; round++) {
      const before = s.parts;
      const game = newest(s);
      if (game) for (let i = 0; i < 5; i++) s = countRight(s, game);
      s = bringIn(s, { perfect: 1 });
      order.push(s.parts.filter((x) => !before.includes(x)));
    }
    expect(order).toEqual([['find'], ['choices'], ['flags'], ['progress'], ['landmarks'], ['trophies'], ['capitals'], [], ['mix'], [], [], []]);
    expect(allOpen(s)).toBe(true);
    expect(toNext(s)).toBe(null);
  });
  it('only right answers in the newest game open the next, however many rounds they take', () => {
    let s = shown(['find', 'flags', 'choices', 'progress']);
    for (let i = 0; i < 20; i++) s = countRight(s, 'find');
    expect(toNext(s)).toEqual({ mode: 'flags', left: TO_OPEN });
    expect(bringIn(s, {})).toEqual(s);
    for (let i = 0; i < TO_OPEN; i++) s = bringIn(countRight(s, 'flags'), {});
    expect(s).toEqual(shown(['find', 'flags', 'choices', 'progress', 'landmarks']));
  });
  it('nobody who has played before the steps, or chose otherwise, loses anything', () => {
    const all: Part[] = ['find', 'flags', 'landmarks', 'capitals', 'choices', 'mix'];
    expect(parseShown(null, none, {})).toEqual(shown([]));
    expect(parseShown(null, { ...none, find: one }, {}).parts).toEqual([...all, 'progress']);
    expect(parseShown(['choices'], { ...none, find: one }, { perfect: 1 }).parts).toEqual([...all, 'progress', 'trophies']);  // the first form of the record
    expect(parseShown(null, none, {}, { ...defaults, regions: ['africa'] }).parts).toEqual(all);
    expect(parseShown({ parts: ['find', 'xx'], right: 3 }, { ...none, find: one }, {})).toEqual(shown(['find'], 3));
    expect(openAll(shown(['find'], 3)).parts).toEqual(all);
  });
  it('is asked first about familiar countries, wherever and in whatever game', () => {
    for (const mode of ['find', 'flags', 'capitals', 'landmarks'] as const) for (const region of regions) for (let n = 0; n < 10; n++) {
      const r = startRound({ mode, level: 'easy', regions: [region], length: 5 }, {}, mulberry32(n), FAMILIAR);
      expect(r.questions).toHaveLength(5);
      for (const id of r.questions.slice(0, region === 'oceania' ? 4 : 5)) expect(FAMILIAR.has(id), `${mode} ${region} ${id}`).toBe(true);
    }
    const long = startRound({ mode: 'find', level: 'easy', regions: ['oceania'], length: ENDLESS }, {}, mulberry32(1), FAMILIAR);
    expect(long.questions.slice(0, 4).every((id) => FAMILIAR.has(id))).toBe(true);
  });
});

describe('a new round', () => {
  const at = Date.UTC(2027, 0, 1);
  it('asks uncertain countries every other time, as long as there are any', () => {
    const unsure = ['FI', 'SE', 'PL', 'IT', 'GR', 'PT'];
    const progress = Object.fromEntries(unsure.map((id) => [id, { streak: 0, misses: 2, seen: at }]));
    for (let seed = 1; seed <= 20; seed++) {
      const ids = plan({ mode: 'flags', regions: ['europe'], level: 'easy' }, progress, mulberry32(seed)).slice(0, 10);
      expect(ids.filter((id) => unsure.includes(id)).length).toBe(5);
    }
  });
  it('of all games asks first what just went wrong, in the same game', () => {
    const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
    const again = [{ id: 'MT', mode: 'flags' as const, level: 'hard' as const }, { id: 'AL', mode: 'capitals' as const, level: 'hard' as const }];
    for (let seed = 1; seed <= 20; seed++) {
      const r = surprise(none, () => 'hard', 15, regions, mulberry32(seed), false, again);
      expect(r.mix!.slice(1, 3).filter((q) => again.some((x) => x.id === q.id && x.mode === q.mode))).toHaveLength(2);
      expect(r.mix).toHaveLength(15);
    }
  });
  const knows = (ids: string[], more = {}) => Object.fromEntries(ids.map((id) => [id, { streak: 3, misses: 0, seen: at, ...more }]));
  const easyOf = (...where: string[]) => countries.filter((c) => where.includes(c.region) && c.easy).map((c) => c.id);
  it('opens one continent at a time, the best-known one next', () => {
    const none = { find: {}, flags: {}, capitals: {}, landmarks: {} };
    expect(reach(none)).toEqual(['europe']);
    expect(reach({ ...none, find: knows(easyOf('europe')), flags: knows(easyOf('africa').slice(0, 3)) })).toEqual(['europe', 'africa']);
    expect(reach({ ...none, find: knows(countries.map((c) => c.id)) })).toEqual(regions);
  });
  it('of all games is gentle on the easy level and demanding on the hard one', () => {
    const familiar = knows(easyOf('europe'));
    const unsure = Object.fromEntries(['JP', 'CN', 'IN', 'BR', 'EG', 'CA'].map((id) => [id, { streak: 0, misses: 1, seen: at }]));
    const all = { ...familiar, ...unsure };
    const progress = { find: all, flags: all, capitals: all, landmarks: all };
    const fresh = reach(progress);
    for (const level of ['easy', 'hard'] as const) for (let seed = 1; seed <= 20; seed++) {
      const r = surprise(progress, () => level, 15, regions, mulberry32(seed), false, [], fresh);
      const kinds = r.mix!.map((q) => (q.id in unsure ? 'unsure' : q.id in familiar ? 'known' : 'new'));
      const n = (k: string) => kinds.filter((x) => x === k).length;
      for (const q of r.mix!) if (!(q.id in all)) {
        expect(fresh).toContain(countries.find((c) => c.id === q.id)!.region);
        expect(['find', 'flags']).toContain(q.mode);
      }
      if (level === 'easy') {
        expect([kinds[0], kinds.at(-1)]).toEqual(['known', 'known']);
        expect(n('new')).toBeLessThanOrEqual(3);
        expect(n('known')).toBeGreaterThanOrEqual(7);
      } else expect(n('known')).toBeLessThan(n('unsure') + n('new'));
    }
  });
});

describe('a country found earlier on the round', () => {
  const at = (more: Partial<Round>) => ({ ...fromQuestions({ mode: 'find', level: 'hard', regions }, ['NO', 'DK', 'SE'], mulberry32(1)), index: 2, outcomes: ['first', 'missed'], ...more }) as Round;
  it('is no answer to another question', () => {
    expect(['NO', 'DK', 'SE', 'FI'].map((id) => foundAlready(at({}), id))).toEqual([true, false, false, false]);
  });
  it('is one where it may be asked again', () => {
    expect(foundAlready(at({ endless: true }), 'NO')).toBe(false);
    expect(foundAlready(at({ questions: ['NO', 'DK', 'NO'] }), 'NO')).toBe(false);
  });
});
