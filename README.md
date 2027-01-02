# Maapeli

A browser game for learning the countries of the world, made for kids and touch screens. In Finnish and English, where it is called Globert; the browser's language decides which comes first.

**Play: [in English](https://maapeli.mike.fi/en/) · Pelaa: [suomeksi](https://maapeli.mike.fi/)**

- Four games: find the country on the map, recognise its flag, know its capital, and trivia: tell the country from a photo of a landmark or a claim (sources in `scripts/trivia-sources.json`)
- "Mix it up": all games in one round
- One continent at a time or the whole world
- Easy level (starts from the best-known countries and widens gradually, a hint and a second try), “just right” level (all 197 countries, one try) and challenging level (a map in one colour, typed answers; opens by playing on “just right”)
- Moves on by itself after an answer; touching the screen stops the clock
- Trophies from bronze to gold for each continent and for playing, one for finishing each game, and platinum for everything
- Special games that open by doing well: the smallest countries, neighbours, countries by their shape, the largest of a few, the US states, languages, a time machine that asks where something in history happened (sources in `scripts/history-sources.json`), rivers, lakes and mountains (sources in `scripts/nature-sources.json`), and islands and areas (sources in `scripts/island-sources.json`)
- Progress map, and practice rounds for the countries you don't know yet
- Several players on one device, each with their own progress
- Works offline when added to the home screen; progress stays on the device, and a link carries it to another

## Codes of the special games

A special game opens by doing well, or at once with a code: type it on the page of the special games, or open `https://maapeli.mike.fi/#koodi=` with the code at the end.

| Code | Opens |
| --- | --- |
| `MURU` | Small countries |
| `AITA` | Neighbours |
| `VARJO` | Shapes |
| `NORSU` | The largest of a few |
| `TILKKU` | US states |
| `PAPUKAIJA` | Languages |
| `TIIMALASI` | Time machine |
| `PURO` | Waters and mountains |
| `PALMU` | Islands and areas |
| `KOMPASSI` | All of them |

## Development

```sh
pnpm install
pnpm dev      # add --host to test on a phone or tablet
pnpm test
pnpm build
pnpm data     # regenerate the map and country data
pnpm landmarks  # download the landmark photos again
```

Add `?testmode` to the address to see and hear the result pages and new trophies without playing.

Pushing to `main` deploys to GitHub Pages. UI text and country names live in `src/i18n`. How buttons, colours and sizes are used: [docs/design.md](docs/design.md). What has been decided and why: [AGENTS.md](AGENTS.md).

## License

© Mike Arvela, [PolyForm Noncommercial 1.0.0](LICENSE). Play, share and change it freely at home, at school and for other noncommercial purposes, and keep the license and the `Required Notice` line with every copy. Selling it or other commercial use is not allowed.

The license does not cover what others have made, which stays under its own terms:

Landmark photos: Wikimedia Commons, credited one by one in the game and in `src/data/landmarks.json`. Flags: [country-flags](https://github.com/hampusborgos/country-flags) (public domain) and [flag-icons](https://github.com/lipis/flag-icons) (MIT). Map data: [Natural Earth](https://www.naturalearthdata.com/) (public domain) via [world-atlas](https://github.com/topojson/world-atlas).
