# Maapeli

A browser game for learning the countries of the world, made for kids and touch screens. The game is in Finnish.

**Play: https://mieky.github.io/maapeli/**

- Find countries on the map, one continent at a time or the whole world
- Easy level (best-known countries, a hint and a second try) and hard level (all 197 countries, one try)
- Progress map, and practice rounds for the countries you don't know yet
- Works offline when added to the home screen; progress stays on the device

## Development

```sh
npm install
npm run dev      # add -- --host to test on a phone or tablet
npm test
npm run build
npm run data     # regenerate the map and country data
```

Pushing to `main` deploys to GitHub Pages. UI text and country names live in `src/i18n`.

Map data: [Natural Earth](https://www.naturalearthdata.com/) (public domain) via [world-atlas](https://github.com/topojson/world-atlas).
