import { test } from "node:test";
import assert from "node:assert/strict";
import { describeSaveState, trackSave, useSyncStatusStore } from "./syncStatusStore";

const calm = { cloud: true, online: true, saving: false, failedCount: 0, unsaved: false, lastSavedAt: null };

test("the status never claims a save that did not happen", () => {
  assert.equal(describeSaveState(calm).label, "Notes save to Google Drive");
  assert.match(describeSaveState({ ...calm, lastSavedAt: Date.now() }).label, /^Saved to Google Drive at /);
  assert.equal(describeSaveState({ ...calm, unsaved: true, lastSavedAt: 1 }).phase, "unsaved");
  assert.equal(describeSaveState({ ...calm, failedCount: 2, lastSavedAt: 1 }).label, "2 files not saved");
  assert.equal(describeSaveState({ ...calm, online: false }).label, "Offline");
  assert.equal(describeSaveState({ ...calm, online: false, unsaved: true }).label, "Offline — keep this page open");
});

test("guests are not affected by the connection", () => {
  const guest = { ...calm, cloud: false, online: false };
  assert.equal(describeSaveState(guest).label, "Notes save in this browser");
});

test("trackSave records failures, rethrows, and clears them on the next save", async () => {
  await assert.rejects(trackSave("a", () => Promise.reject(new Error("no"))), /no/);
  assert.deepEqual(useSyncStatusStore.getState().failed, { a: "no" });
  assert.equal(useSyncStatusStore.getState().lastSavedAt, null);
  await trackSave("a", () => Promise.resolve());
  assert.deepEqual(useSyncStatusStore.getState().failed, {});
  assert.deepEqual(useSyncStatusStore.getState().saving, {});
  assert.ok(useSyncStatusStore.getState().lastSavedAt);
});
