import { test } from "node:test";
import assert from "node:assert/strict";
import { countdown, statusOf, localTime } from "../src/time.js";

const now = Date.parse("2026-12-15T20:00:00Z");
const letter = { opened: false, unlock_at: "2026-12-15T20:01:00Z" };

test("a letter changes from sealed to ready at its exact opening time", () => {
  assert.equal(statusOf(letter, now), "Sealed");
  assert.equal(statusOf(letter, now + 59999), "Sealed");
  assert.equal(statusOf(letter, now + 60000), "Ready");
  assert.equal(statusOf({ ...letter, opened: true }, now + 61000), "Opened");
});
test("short countdowns round up, with no negative time after opening", () => {
  assert.equal(countdown(letter.unlock_at, now), "1m 0s");
  assert.equal(countdown(letter.unlock_at, now + 59999), "0m 1s");
  assert.equal(countdown(letter.unlock_at, now + 60001), "0m 0s");
});
test("a local date input and UTC storage round-trip a whole minute", () => {
  assert.equal(Date.parse(localTime(now)), now);
});
