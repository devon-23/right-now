import test from "node:test";
import assert from "node:assert/strict";
import { factorOf, pointsFor, scoreGuess, summarize } from "../public/lib/scoring.js";

test("points follow the published curve", () => {
  assert.equal(scoreGuess(250, 250).points, 1000);
  assert.equal(scoreGuess(2500, 250).points, 500);
  assert.equal(scoreGuess(25, 250).points, 500);
  assert.equal(scoreGuess(25_000, 250).points, 0);
  assert.equal(scoreGuess(8_300_000_000, 10).points, 0);
  assert.equal(pointsFor(2), 849);
});

test("high and low misses cost the same", () => {
  assert.equal(factorOf(300, 100), factorOf(100, 300));
  assert.equal(scoreGuess(300, 100).direction, "high");
  assert.equal(scoreGuess(100, 300).direction, "low");
  assert.equal(scoreGuess(100, 100).direction, "exact");
});

test("rejects anything below 1 or not a number", () => {
  for (const bad of [0, -5, NaN, Infinity, undefined]) {
    assert.throws(() => factorOf(bad, 10), RangeError);
    assert.throws(() => factorOf(10, bad), RangeError);
  }
});

test("the headline is a geometric mean", () => {
  const { factor, total } = summarize([{ factor: 1, points: 1000 }, { factor: 100, points: 0 }]);
  assert.ok(Math.abs(factor - 10) < 1e-9);
  assert.equal(total, 1000);
  assert.throws(() => summarize([]), RangeError);
});
