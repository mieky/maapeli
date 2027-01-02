import { describe, expect, it } from 'vitest';
import { country, SMALL } from '../src/data';
import { modes, type Mode } from '../src/data/modes';
import { ownSpecials } from '../src/data/specials';
import { freeRound, isMixed, levelOf, mainRound, ROUND, roundOf, type Situation } from '../src/engine/choose';
import type { AllProgress } from '../src/engine/progress';
import { answer, next, type Round } from '../src/engine/round';
import { defaults } from '../src/engine/settings';
import { mulberry32 } from '../src/engine/shuffle';
import { SPECIAL_ROUND, type SpecialProgress } from '../src/engine/specials';
import { openAll } from '../src/engine/welcome';

const none = Object.fromEntries(modes.map((m) => [m, {}])) as AllProgress;
const noSpecial = Object.fromEntries(ownSpecials.map((s) => [s, {}])) as SpecialProgress;
const all = openAll({ parts: ['find'], right: 0 });
const at = (x: Partial<Situation> = {}): Situation => ({ settings: defaults, progress: none, special: noSpecial, earned: {}, shown: all, parts: all.parts, ...x });
const rng = () => mulberry32(5);
/** Every answer wrong, to the end. */
const failed = (r: Round): Round => {
  const any = rng();
  while (r.index < r.questions.length) { while (r.phase !== 'done') r = answer(r, '', any); r = next(r, any); }
  return r;
};
const gamesOf = (r: Round): Mode[] => [...new Set(r.mix?.map((q) => q.mode) ?? [r.mode])];

describe('what is asked next', () => {
  it('begins with a taste of every game', () => {
    const r = mainRound(at({ shown: { parts: [], right: 0 }, parts: [] }), undefined, rng());
    expect(r.taste).toBe(true);
    expect(gamesOf(r).sort()).toEqual([...modes].sort());
  });
  it('asks a short round of the newest game until all are open', () => {
    const shown = { parts: ['find', 'flags'] as Mode[], right: 2 };
    const r = mainRound(at({ shown, parts: shown.parts }), undefined, rng());
    expect(gamesOf(r)).toEqual(['flags']);
    expect(r.questions).toHaveLength(5);
  });
  it('then mixes them all, and leaves the choices of free play alone', () => {
    const r = mainRound(at({ settings: { ...defaults, mode: 'capitals', regions: ['oceania'], length: 5, mixed: false } }), undefined, rng());
    expect(r.questions).toHaveLength(ROUND);
    expect(gamesOf(r)).toHaveLength(4);
    expect(r.questions.every((id) => country(id).region === 'europe')).toBe(true);  // a new player's first continent
  });
  it('in free play follows the choices', () => {
    const settings = { ...defaults, mode: 'capitals' as const, regions: ['oceania' as const], length: 5, mixed: false };
    const r = freeRound(at({ settings }), undefined, rng());
    expect([r.mode, r.questions.length]).toEqual(['capitals', 5]);
    expect(r.questions.every((id) => country(id).region === 'oceania')).toBe(true);
    expect(gamesOf(freeRound(at({ settings: { ...settings, length: 20, mixed: true } }), undefined, rng())).length).toBeGreaterThan(1);
  });
  it('mixes in free play only once every game is there', () => {
    const settings = { ...defaults, mixed: true };
    expect(isMixed(at({ settings }))).toBe(true);
    expect(isMixed(at({ settings, parts: ['find', 'flags'] }))).toBe(false);
  });
  it.each([mainRound, freeRound])('brings back what just went wrong, but not only that (%o)', (choose) => {
    const s = at({ settings: { ...defaults, mode: 'find', length: 10, regions: ['europe', 'asia'] } });
    const before = failed(choose(s, undefined, rng()));
    const again = choose(s, before, mulberry32(9)).questions.filter((id) => before.questions.includes(id)).length;
    expect(again).toBeGreaterThanOrEqual(6);
    expect(again).toBeLessThan(10);
  });
  it('plays the brutal level only when it is open', () => {
    const settings = { ...defaults, level: 'brutal' as const };
    expect(levelOf(at({ settings }))).toBe('hard');
    expect(levelOf(at({ settings, earned: { 'code.brutal': 1 } }))).toBe('brutal');
  });
  it('asks a special game as it is, and never as brutal', () => {
    const s = at({ settings: { ...defaults, level: 'brutal' } });
    for (const x of ownSpecials) expect(roundOf(x, s, rng())).toMatchObject({ special: x, level: 'hard' });
    const small = roundOf('small', s, rng());
    expect(small.questions).toHaveLength(SPECIAL_ROUND);
    expect(small.questions.every((id) => SMALL.has(id))).toBe(true);
  });
});
