/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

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

export default defineConfig({
  base: '/maapeli/',
  define: { __VERSION__: JSON.stringify(version), __COMMIT__: JSON.stringify(commit) },
  plugins: [
    react(),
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
        start_url: '/maapeli/',
        scope: '/maapeli/',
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
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
