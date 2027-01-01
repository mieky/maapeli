# Design rules

What a button looks like tells what it does. Before adding a new look, use one of these.

## Actions

| Role | Look | Use | Examples |
| --- | --- | --- | --- |
| **Primary** | Yellow, raised | Takes the game forward. One on a screen, the thing most players want next. | Play, Next, Check, Practise |
| **Secondary** | Paper with a dark outline, raised | Another way on, next to the primary one. | New round, Home |
| **Mix** | Dark blue with a dot in each game's colour, raised | Starts a round of all games. Nothing else has this look. | Mix it up |
| **Close** | Petrol blue, raised, full width, last in the sheet | Leaves a sheet. Same in every sheet, whether it says Done or Close. | Done, Close |
| **Danger** | As secondary, in red | Removes something for good. Always asks first. | Remove |
| **Quiet** | Text only, petrol blue | Rarely needed, or cancels. | I have a code, Cancel |

- Yellow is never used for closing, choosing or decoration.
- A list may repeat a small primary on its rows (Play on each special game).
- The way back from a page is the round button at the top left: ← from a page, ✕ from a round.

## Choices and cards

- **Switch** (one of a few): a sunken track, the chosen one raised. Petrol blue, or the game's own colour when choosing a game.
- **Chips** (any of several): outlined, filled when chosen. "Whole world" is squarer and blue, as it stands for all the others.
- **Card** (opens a page or a sheet): paper without an outline, left-aligned, with a chevron or a word on the right.
- **Answers** look like cards, and turn green or red. Green and red mean right and wrong, nothing else, apart from the games' own colours.
- Colour is never the only sign: right has ✓ and wrong has ✕, and in the progress bar a miss is a thin line. Red and green look alike to many.

## Heights on a phone

| Height | For |
| --- | --- |
| 44 px | Chips, and buttons inside a row |
| 48 px | Round buttons |
| 56 px | Primary, secondary, close, switches, answers |
| 72 px | Cards, and the game switch: two lines, or a picture and a name |

Nothing that can be pressed is lower than 44 px. Low screens may use 62–64 px for the last group.

## Colour and surface

- Flat colour; light and shade only as fine edges. No wide gradients in pictures or medals.
- Medals: the enamel tells the subject, the metal (bronze, silver, gold) how good it is.
- Every colour is a variable with a light and a dark value, at the top of `src/styles.css`.
