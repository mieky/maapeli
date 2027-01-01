/// <reference types="vitest/config" />
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Calendar version from the commits: 26.12.5 is the fifth one of December 2026.
 * Months are Finnish ones wherever this is built. Needs the whole history (fetch-depth: 0 in CI).
 */
const [version, commit] = (() => {
  try {
    const git = (args: string) => execSync(`git ${args}`, { env: { ...process.env, TZ: 'Europe/Helsinki' }, maxBuffer: 1 << 26 }).toString().trim();
    const months = git('log --format=%cd --date=format-local:%Y-%m').split('\n');
    const [y, m] = months[0]!.split('-').map(Number) as [number, number];
    return [`${y % 100}.${m}.${months.filter((x) => x === months[0]).length}`, git('rev-parse --short HEAD')];
  } catch { return ['dev', '']; }
})();

/** The only place to change when the game moves: see also src/move.ts. */
const SITE = process.env.SITE ?? 'https://maapeli.mike.fi/';
const BASE = new URL(SITE).pathname;
const PAGES = {
  fi: {
    url: SITE, image: 'share-globe.jpg', locale: 'fi_FI', name: 'Maapeli', title: 'Maapeli: opi maailman maat',
    text: 'Löydä maat kartalta, tunnista liput, pääkaupungit ja nähtävyydet, ja kerää palkintoja.',
    alt: 'Maapallo, jossa karttaneula osoittaa keltaista Suomea',
  },
  en: {
    url: `${SITE}en/`, image: 'share-globe-en.jpg', locale: 'en_GB', name: 'Countries', title: 'Countries: learn the world',
    text: 'Find countries on the map, learn flags, capitals and landmarks, and win trophies.',
    alt: 'A globe with a pin on Finland, which is yellow',
  },
};
/** Title and link preview. Previews need full addresses. */
const pageInfo = (p: (typeof PAGES)['fi']) => `<title>${p.name}</title>
    <meta name="description" content="${p.text}" />
    <link rel="canonical" href="${p.url}" />
    <link rel="alternate" hreflang="fi" href="${PAGES.fi.url}" />
    <link rel="alternate" hreflang="en" href="${PAGES.en.url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${p.name}" />
    <meta property="og:title" content="${p.title}" />
    <meta property="og:description" content="${p.text}" />
    <meta property="og:url" content="${p.url}" />
    <meta property="og:locale" content="${p.locale}" />
    <meta property="og:image" content="${SITE}${p.image}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${p.alt}" />
    <meta name="twitter:card" content="summary_large_image" />`;

/** Services that show link previews do not run the page, so English has an address and a page of its own: the same game with other texts here. */
const bothLanguages = (): Plugin => {
  let out = 'dist';
  const swap = (html: string, from: string, to: string) => {
    if (!html.includes(from)) throw new Error(`index.html has no ${from.slice(0, 60)}`);
    return html.replace(from, () => to);
  };
  return {
    name: 'both-languages',
    configResolved(c) { out = resolve(c.root, c.build.outDir); },
    transformIndexHtml: { order: 'pre', handler: (html) => swap(html, '<!--page-info-->', pageInfo(PAGES.fi)) },
    writeBundle() {
      let html = readFileSync(join(out, 'index.html'), 'utf8');
      html = swap(html, pageInfo(PAGES.fi), pageInfo(PAGES.en));
      html = swap(html, '<html lang="fi"', '<html lang="en"');
      html = swap(html, 'apple-mobile-web-app-title" content="Maapeli"', 'apple-mobile-web-app-title" content="Countries"');
      mkdirSync(join(out, 'en'), { recursive: true });
      writeFileSync(join(out, 'en/index.html'), html);
      // Tells the game at the old address that this one is ready
      if (BASE === '/') writeFileSync(join(out, 'ready.json'), '{"game":"maapeli"}');
    },
  };
};

export default defineConfig({
  base: BASE,
  define: { __VERSION__: JSON.stringify(version), __COMMIT__: JSON.stringify(commit) },
  plugins: [
    react(),
    bothLanguages(),
    VitePWA({
      // 'prompt': a new worker waits until src/ui/update.ts activates it on the home screen
      registerType: 'prompt',
      strategies: 'generateSW',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webp,png,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: 'Maapeli',
        short_name: 'Maapeli',
        lang: 'fi',
        display: 'standalone',
        start_url: BASE,
        scope: BASE,
        background_color: '#c5e4ee',
        theme_color: '#17324d',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Some tests go through every country, which is slow on a busy computer
  test: { testTimeout: 30_000, 
    include: ['tests/**/*.test.ts'],
  },
});
