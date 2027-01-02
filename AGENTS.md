# Working on Maapeli

What has been decided so far, and why, for whoever changes the game next, human or AI. How things look and behave is in [docs/design.md](docs/design.md): read it before changing anything that is seen. Commands are in the [README](README.md). When a decision changes, change it here in the same commit.

## Who it is for

- Children of about eight, on a phone or a tablet, often without reading every word. Adults play too, but the child decides what is clear.
- It works equally well everywhere: on a phone by touch, on a tablet, and in a browser on a computer with a mouse and a keyboard. No feature is for one of them only, and every change is looked at on a phone and on a large window, in Safari and in Chromium.
- Free, without ads, accounts or tracking. Nothing about a player leaves the device, except in a link the player makes.
- The license is PolyForm Noncommercial: free at home and at school, no commercial use.

## Ways of working

- Code, comments, commits and documents are in English. The game is in Finnish first, and in English too: `src/i18n/fi.ts` defines the strings and the type of `en.ts`. Write Finnish as it is spoken to a child, not as a translation. Maapeli has the name Aapeli in it, and so the game is Globert in English: globe and Robert.
- Small releases, often. A push to `main` is a release: GitHub Actions tests, builds and publishes it. Run `pnpm exec tsc --noEmit`, `pnpm exec vitest run` and `pnpm build` first, and look at the change in a browser.
- The version is `YY.N`, where N counts the commits of the year. Nothing to edit by hand.
- The newest Node, TypeScript and packages: `pnpm outdated` is to be empty after an update, and the same Node is in `deploy.yml` and `@types/node`. An update is a release of its own, where the game looks and plays as before.
- Prefer removing to adding. No component library, no state library; a new dependency needs a good reason.

## Never lose progress

The most important rule. What a child has learned and won must survive every release.

- Everything is in `localStorage` under `maapeli.`. Do not rename keys or change a format so that old data is no longer read. A new field has a default for when it is missing.
- Ids are permanent: countries (`FI`), states (`US-CA`), languages (`L-ES`), claims (`FI`, `FI2`, by their order in the file, so new ones go last), trophies.
- The list of games in `src/transfer.ts` is part of the format of the links: new games go last.
- A medal that has been won is never taken away, and what has opened stays open. A change must not move a medal farther from someone who is close to it.
- Several players share a device. Each has their own progress; joining two never loses anything.

## How the game is built

- `src/engine` is pure rules without React or the DOM, apart from small load and save functions. It takes its randomness as a parameter, so tests can repeat it. `src/ui` shows it. `src/data` is what is asked, `scripts` makes and fetches the data.
- `src/ui/App.tsx` has the pages, the round being played and its sounds. What the player has, and saving it, is in `usePlayer.ts`, and what is asked next in `src/engine/choose.ts`.
- The styles are in `src/styles`, one file for each part of the game, in the order of `src/styles.css`. A rule goes to the file of its part, next to the other rules of the same element, not to the end.
- What is saved goes through `read` and `write` in `src/engine/storage.ts`; only players and moving touch `localStorage` themselves. A new special game is added to `ownSpecials` and `askedIn`, to `CHOOSING` if it has options, and last in `GAMES` of `src/transfer.ts`.
- Trivia is called `landmarks` in the code and in saved data, from when it had only photos.
- The special game of the smallest countries uses the ordinary games and their progress. The other special games have a record of their own.

## Learning

- A country is known after a right answer on the first try. If it has ever gone wrong, it takes two in a row.
- Every new player starts with one game. The others, free play, progress and trophies come one at a time, so there is never much to take in at once.
- The levels are called Helppo, Sopiva and Haastava, in English Easy, Just right (as in Goldilocks) and Challenging: words that encourage, and tell about the game and not about the player. In the code and in saved data they are still `easy`, `hard` and `brutal`.
- Easy has the best-known countries first, three options and a second try. Hard has every country and one try. Brutal has typed answers and a map in one colour, and opens in every game at once when half of the countries of all the games have been right on hard: a level is a choice above the games. Its award is not needed for platinum.
- Trivia about a country comes only after the country has been met on the map or by its flag.
- Wrong options should teach: countries nearby, flags that look alike, other small countries among the small ones. An option must never be right as well, or a matter of opinion.
- A slip of the finger is no answer: on the map, a country found earlier on the same round does not count as a wrong pick, unless it may be asked again.
- After an answer there is one short fact, and time to read it.
- The game does not hurry: what goes wrong comes back later, and the clock to the next question stops at a touch.

## Special games

- Extras that open by doing well, or with a code. Until then the page gives only a riddle and what it takes. They never come up on the main path, and platinum does not need them, so a new one takes nothing away.
- The codes are no secret: they are listed in the README, and an open game tells its own, to give to a friend. A new game gets a code of one Finnish word.

## Facts

- 197 countries: the members of the UN, its two observers, Taiwan and Kosovo. Places that are not asked, such as Western Sahara and Greenland, are grey and say so. On the progress map each of them tells what it is (`src/i18n/areas.ts`), but they count for nothing. Some of them, and islands that are parts of countries, are asked in a special game of their own (`src/data/islands.ts`), never among the countries.
- Nothing that is disputed is asked, such as the capitals of Israel and Palestine, or borders that are not agreed on.
- Every claim is checked against a source, listed in `scripts/`. If it may be true of another country too, it is not asked. Avoid what soon goes out of date.
- A claim may leave a name out so as not to give the answer away, but what is told after the answer then says it (`trivia-more.json`).
- Facts are chosen for a child: inventions, animals, buildings, food and sport. Wars and disasters only when they matter, and gently.
- History (the time machine) asks for the country of today where the place is, as borders and names have changed. An event without one clear place is left out.
- Photos need a free license, and their author and license are shown in the game.

## Lessons learned

- Safari on a phone shows what is outside the page: above it the colour of the body, which also is behind the clock, and below it what is fixed behind the page (`--above` and `--below` in `controls.css`). No other browser shows this, so it has to be looked at on a phone.
- Safari on a phone is the most important browser and the easiest to break. Sounds must start straight from a tap. One long wide line in an SVG can take seconds to draw, so edges are drawn in short pieces.
- A map that looks right from afar may not when zoomed: check both.
- Look at pages at 320 px wide, in the dark theme and in both languages. Finnish words are long, and so are the names of some countries.
- Tests that open the game in a browser must be muted.
