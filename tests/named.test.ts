import { describe, expect, it } from 'vitest';
import { countries } from '../src/data';
import { NAMED, thingsAbout } from '../src/data/modes';
import { prepare, type Round } from '../src/engine/round';
import { mulberry32 } from '../src/engine/shuffle';
import { en } from '../src/i18n/en';
import trivia from '../src/i18n/trivia.en.json';

describe('a country that a claim names', () => {
  /** The name is part of something else: a river, a race, a gulf, a sea. */
  const ELSE = new Set(['GN2', 'ER2', 'ST3', 'MY2']);
  it('is on the list', () => {
    const found = Object.entries(trivia).flatMap(([id, claims]) => claims.flatMap((text, i) => {
      const claim = id + (i ? i + 1 : '');
      const named = countries.filter((c) => c.id !== id && new RegExp(`\\b${en.countries[c.id]}\\b`).test(text)).map((c) => c.id);
      return named.length > 0 && !ELSE.has(claim) ? [[claim, named.sort()]] : [];
    }));
    expect(Object.fromEntries(found)).toEqual(Object.fromEntries(Object.entries(NAMED).map(([k, v]) => [k, [...v].sort()])));
  });
  it('is never an option', () => {
    for (let seed = 1; seed <= 60; seed++) for (const level of ['easy', 'hard'] as const) {
      const blank: Round = { mode: 'landmarks', level, regions: ['africa'], small: false, endless: false, questions: ['SD'], outcomes: [], index: 0, phase: 'ask', hint: [], wrong: [], options: [], landmark: '', reverse: false, seen: thingsAbout('SD').filter((x) => x !== 'SD') };
      const r = prepare(blank, mulberry32(seed));
      expect(r.landmark).toBe('SD');
      expect(r.options).toContain('SD');
      expect(r.options).not.toContain('EG');
    }
  });
});
