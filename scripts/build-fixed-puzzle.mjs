import { readFile, writeFile } from "node:fs/promises";
import { buildPuzzle } from "../src/build-puzzle.js";

const root = new URL("../", import.meta.url);
const readings = JSON.parse(await readFile(new URL("data/readings.json", root), "utf8"));
await writeFile(new URL("public/puzzle.json", root), `${JSON.stringify(buildPuzzle(readings), null, 2)}\n`);
console.log("Wrote public/puzzle.json");
