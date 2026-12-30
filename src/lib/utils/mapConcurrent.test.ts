import { test } from "node:test";
import assert from "node:assert/strict";
import { mapConcurrent } from "./mapConcurrent";

test("one slow value does not hold up the others", async () => {
  const done: number[] = [];
  let finishSlow = () => {};
  const slow = new Promise<void>((resolve) => (finishSlow = resolve));
  const all = mapConcurrent([0, 1, 2, 3, 4, 5], 2, async (value) => {
    if (value === 0) await slow;
    done.push(value);
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(done, [1, 2, 3, 4, 5]);
  finishSlow();
  await all;
  assert.deepEqual(done, [1, 2, 3, 4, 5, 0]);
});

test("never runs more than the limit and passes each index once", async () => {
  let running = 0;
  let most = 0;
  const seen: number[] = [];
  await mapConcurrent(["a", "b", "c", "d", "e"], 3, async (_, index) => {
    most = Math.max(most, ++running);
    seen.push(index);
    await new Promise((resolve) => setTimeout(resolve, 1));
    running -= 1;
  });
  assert.equal(most, 3);
  assert.deepEqual(seen.sort(), [0, 1, 2, 3, 4]);
});
