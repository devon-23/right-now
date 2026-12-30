import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildPuzzle } from "../src/build-puzzle.js";
import { questions } from "../src/questions.js";
import { birthsPerMinute, worldPopulation } from "../src/population.js";

const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const readings = await read("data/readings.json");
const calculate = (id, iso, data = readings) => questions.find((q) => q.id === id).calculate(Date.parse(iso), data);

test("the published file matches the calculations", async () => {
  assert.deepEqual(await read("public/puzzle.json"), buildPuzzle(readings));
});

test("the mix is 2 grounded, 1 live, 1 zany, 1 wildcard, all sourced", () => {
  const { questions: built, maxGuess } = buildPuzzle(readings);
  assert.deepEqual(built.map((q) => q.category).sort(), ["grounded", "grounded", "live", "wildcard", "zany"]);
  for (const question of built) {
    assert.ok(question.answer >= 1 && question.answer <= maxGuess, question.id);
    assert.ok(["COUNTED", "ESTIMATED", "NAPKIN MATH"].includes(question.confidence));
    assert.ok(question.sources.length && question.sources.every(({ url }) => url.startsWith("https://")));
  }
});

test("population matches the UN's mid-year figure", () => {
  // WPP 2024 gives 8,300,678,396 for 1 July 2026; interpolation should land close.
  assert.ok(Math.abs(worldPopulation(Date.parse("2026-07-01T00:00:00Z")) / 8_300_678_396 - 1) < 0.001);
  assert.equal(Math.round(birthsPerMinute(Date.parse("2026-12-30T00:00:00Z"))), 252);
});

test("Feb 29 birthdays are a quarter of a normal day's", () => {
  const leap = calculate("birthday", "2028-02-29T17:00:00Z");
  const normal = calculate("birthday", "2028-02-28T17:00:00Z");
  assert.ok(Math.abs(normal / leap - 4) < 0.02);
});

test("crew lists that disagree are never published", () => {
  const space = { ...readings.space, launchLibrary: 11 };
  assert.throws(() => calculate("space", readings.takenAt, { ...readings, space }), /disagree/);
});
