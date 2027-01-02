import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// A size for every page once took the name of the colour of a round, whose band was then not seen
test('a variable set for the whole page is not also one that a part of it may leave unset', () => {
  const css = readdirSync('src/styles').map((f) => readFileSync(`src/styles/${f}`, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const global = new Set([...css.matchAll(/(?:^|[\s}])(?:#root|:root)\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1]!.matchAll(/(--[\w-]+)\s*:/g)].map((x) => x[1]!)));
  const withFallback = new Set([...css.matchAll(/var\((--[\w-]+),/g)].map((m) => m[1]!));
  expect([...withFallback].filter((x) => global.has(x))).toEqual([]);
});
