# Right Now

A daily guessing game: how many people on Earth were doing something at one frozen moment?
Five questions, one guess each.

Static HTML, CSS and JavaScript with no dependencies. Needs Node 22 or later for the scripts.

```
npm run dev     # build the puzzle and serve http://localhost:3000
npm test
```

Open `http://localhost:3000/?reset` to wipe your guesses and play again.

## Status

Stage 1: one fixed puzzle, no backend. Its answers are readable in `public/puzzle.json`.
Stage 2 moves them behind a Cloudflare Worker by replacing the two functions in `public/lib/api.js`.

## Layout

```
data/readings.json    live readings, all taken at one moment
src/questions.js      each question: its math, label, explanation and sources
src/population.js     UN World Population Prospects 2024 figures
scripts/              builds public/puzzle.json; local server
public/               the game
public/lib/           scoring, slider scale, numbers, New York time, saved progress
test/                 unit tests
```

After editing a question, run `npm run build`. A test fails if `public/puzzle.json` is stale.

The typeface is Archivo, under the SIL Open Font License (`public/fonts/OFL.txt`).
