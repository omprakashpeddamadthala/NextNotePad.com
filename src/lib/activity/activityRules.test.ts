import { test } from "node:test";
import assert from "node:assert/strict";
import { activityDay, formatDuration, onlineSince, secondsToAdd } from "./activityRules";

const now = new Date("2027-01-01T10:00:00Z");
const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

test("a regular signal counts, a long gap or a first visit does not", () => {
  assert.equal(secondsToAdd(ago(60), now), 60);
  assert.equal(secondsToAdd(ago(90), now), 90);
  assert.equal(secondsToAdd(ago(91), now), 0);
  assert.equal(secondsToAdd(undefined, now), 0);
  assert.equal(secondsToAdd(ago(-5), now), 0);
});

test("two tabs add up to the real time, not double", () => {
  // Signals at 0, 30, 60, 90 and 120 seconds, from two tabs half a minute apart.
  const signals = [120, 90, 60, 30, 0].map(ago);
  const total = signals.slice(1).reduce((sum, at, i) => sum + secondsToAdd(signals[i], at), 0);
  assert.equal(total, 120);
});

test("a day starts at midnight in India", () => {
  assert.equal(activityDay(new Date("2026-12-31T18:29:59Z")), "2026-12-31");
  assert.equal(activityDay(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
});

test("online means a signal in the last two minutes", () => {
  assert.equal(onlineSince(now).getTime(), ago(120).getTime());
});

test("durations read as hours and minutes", () => {
  assert.equal(formatDuration(59), "0m");
  assert.equal(formatDuration(3540), "59m");
  assert.equal(formatDuration(3900), "1h 5m");
});
