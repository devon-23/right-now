import test from "node:test";
import assert from "node:assert/strict";
import { createProgress } from "../public/lib/progress.js";

function fakeStorage() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
}

test("a reload keeps progress and refuses a second guess", () => {
  const storage = fakeStorage();
  createProgress("p", storage).lock("a", 50);
  const reloaded = createProgress("p", storage);
  assert.equal(reloaded.lock("a", 99), 50);
  reloaded.goTo(1);
  assert.equal(createProgress("p", storage).read().index, 1);
});

test("another tab's guess counts too", () => {
  const storage = fakeStorage();
  const [one, two] = [createProgress("p", storage), createProgress("p", storage)];
  one.lock("a", 50);
  assert.equal(two.lock("a", 99), 50);
});

test("works with storage blocked or corrupted", () => {
  const blocked = createProgress("p", null);
  assert.equal(blocked.lock("a", 50), 50);
  assert.equal(blocked.lock("a", 99), 50);
  const storage = fakeStorage();
  storage.setItem("right-now:progress:p", "{oops");
  assert.deepEqual(createProgress("p", storage).read(), { index: 0, guesses: {} });
});
