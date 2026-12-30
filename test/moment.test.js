import test from "node:test";
import assert from "node:assert/strict";
import { describeMoment, etParts, skyAt } from "../public/lib/moment.js";

const at = (iso) => Date.parse(iso);

test("New York time follows daylight saving", () => {
  // Spring forward, 2027-03-14: 1:59am EST is followed by 3:00am EDT.
  assert.equal(etParts(at("2027-03-14T06:59:00Z")).hour, 1);
  assert.equal(etParts(at("2027-03-14T07:00:00Z")).hour, 3);
  // Fall back, 2027-11-07: 1:30am happens twice.
  assert.equal(etParts(at("2027-11-07T05:30:00Z")).hour, 1);
  assert.equal(etParts(at("2027-11-07T06:30:00Z")).hour, 1);
});

test("days are New York days", () => {
  const moment = at("2026-12-30T04:35:08Z");
  assert.deepEqual(describeMoment(moment, at("2026-12-30T04:50:00Z")), { day: "Today", clock: "11:35", suffix: "pm ET" });
  assert.equal(describeMoment(moment, at("2026-12-30T05:01:00Z")).day, "Yesterday");
  assert.equal(describeMoment(moment, at("2027-01-05T12:00:00Z")).day, "Tuesday, December 29");
  assert.equal(describeMoment(at("2027-01-01T05:00:00Z"), 0).clock, "12:00");
});

test("the sky matches the hour", () => {
  assert.equal(skyAt(at("2026-12-30T04:35:00Z")), "night");
  assert.equal(skyAt(at("2026-12-30T12:00:00Z")), "dawn");
  assert.equal(skyAt(at("2026-12-30T17:00:00Z")), "day");
  assert.equal(skyAt(at("2026-12-30T23:00:00Z")), "dusk");
});
