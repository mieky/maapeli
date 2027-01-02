import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TAPS } from '../src/ui/sound';

const code = readdirSync('src/ui').map((f) => readFileSync(`src/ui/${f}`, 'utf8')).join('\n');
/** Made of two parts in the code, such as of-${mode}. */
const MADE = /^(of|picked|enamel|land|m|is|sign|mood|at)-|^tier\d$|^c\d$/;
const classesIn = (selectors: string) => [...new Set([...selectors.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]!))];
const unknown = (selectors: string) => classesIn(selectors).filter((c) => !MADE.test(c) && !new RegExp(`(?<![\\w.-])${c}(?![\\w-])`).test(code));

describe('styles', () => {
  const files = readdirSync('src/styles');
  const css = files.map((f) => readFileSync(`src/styles/${f}`, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  it('are all in use', () => {
    const used = [...readFileSync('src/styles.css', 'utf8').matchAll(/@import '\.\/styles\/(.+?)'/g)].map((m) => m[1]);
    expect(used.sort()).toEqual(files.sort());
  });
  it('are only for what there is', () => {
    expect(unknown([...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1]).join(' '))).toEqual([]);
  });
  it('give every kind of a button a tap of its own', () => {
    expect(unknown(TAPS.map(([part]) => part).join(' '))).toEqual([]);
  });
});
