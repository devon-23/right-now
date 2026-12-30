import test from "node:test";
import assert from "node:assert/strict";
import { formatFactor, formatNumber, parseNumber } from "../public/lib/numbers.js";
import { fromPosition, nudge, toPosition } from "../public/lib/scale.js";

const MAX = 8_330_000_000;

test("numbers read like speech", () => {
  assert.equal(formatNumber(1), "1");
  assert.equal(formatNumber(536_890), "536,890");
  assert.equal(formatNumber(23_000_000), "23 million");
  assert.equal(formatNumber(2_345_678), "2.35 million");
  assert.equal(formatNumber(999_999_999), "1 billion");
  assert.equal(formatNumber(MAX), "8.33 billion");
  assert.equal(formatFactor(2.44), "2.4x");
  assert.equal(formatFactor(9.96), "10x");
  assert.equal(formatFactor(1234.5), "1,235x");
  assert.equal(formatFactor(22_800_000), "22.8 million times");
});

test("typed guesses are understood or refused", () => {
  const good = { "23 million": 23e6, "1.5b": 1.5e9, "12k": 12_000, "1,200": 1200, " 7 ": 7, "2 Billion": 2e9, "10 thousand": 10_000 };
  for (const [text, value] of Object.entries(good)) assert.equal(parseNumber(text), value, text);
  for (const text of ["", "lots", "0", "-5", "1.2.3", "5 trillion", "1e5"]) assert.equal(parseNumber(text), null, text);
});

test("the slider covers 1 to everyone and round-trips", () => {
  assert.equal(fromPosition(0, MAX), 1);
  assert.equal(fromPosition(1, MAX), MAX);
  for (const value of [1, 7, 99, 1200, 23e6, 5.1e9]) assert.equal(fromPosition(toPosition(value, MAX), MAX), value);
});

test("nudging moves to the next two-figure number and stays in range", () => {
  assert.equal(nudge(1, -1, MAX), 1);
  assert.equal(nudge(9, 1, MAX), 10);
  assert.equal(nudge(100, -1, MAX), 99);
  assert.equal(nudge(99, 1, MAX), 100);
  assert.equal(nudge(23e6, 1, MAX), 24e6);
  assert.equal(nudge(23_456_789, 1, MAX), 24e6);
  assert.equal(nudge(23_456_789, -1, MAX), 23e6);
  assert.equal(nudge(MAX, 1, MAX), MAX);
  for (let value = 1; value < MAX; ) {
    const next = nudge(value, 1, MAX);
    assert.ok(next > value);
    if (next < MAX) assert.equal(nudge(next, -1, MAX), value);
    value = next;
  }
});
