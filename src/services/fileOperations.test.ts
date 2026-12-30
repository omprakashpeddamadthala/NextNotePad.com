import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { openTodayDailyNote } from "@/services/dailyNotes";
import { createFile, createFolder } from "@/services/fileOperations";
import { configureDriveDataClient } from "@/services/storage/driveDataClient";
import { useAuthStore } from "@/store/authStore";
import { useMultiWorkspaceStore } from "@/store/multiWorkspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";

globalThis.requestAnimationFrame ??= ((run: () => void) => setTimeout(run, 0)) as unknown as typeof requestAnimationFrame;

let created: string[] = [];
let failNext = false;

/** A slow Google Drive that, like the real one, happily creates two things with the same name. */
globalThis.fetch = (async (url: string, init: RequestInit) => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (failNext) {
    failNext = false;
    return new Response("{}", { status: 500 });
  }
  const { name, parentId } = JSON.parse(String(init.body)) as { name: string; parentId: string | null };
  const type = url.startsWith("/api/folders") ? "folder" : "file";
  created.push(`${type} ${name}`);
  return Response.json({ id: `id${created.length}`, type, name, parentId, path: `/${name}`, deleted: false, version: 1, updatedAt: 1 });
}) as typeof fetch;

beforeEach(() => {
  created = [];
  useAuthStore.setState({ status: "authenticated" });
  useMultiWorkspaceStore.setState({ activeWorkspaceId: "w1" });
  useWorkspaceStore.setState({ nodes: {} });
  useTabsStore.getState().resetSession();
  configureDriveDataClient("user");
});

test("clicking Today again while Drive is still working makes one folder and one log", async () => {
  const first = openTodayDailyNote();
  await new Promise((resolve) => setTimeout(resolve, 5));
  const second = openTodayDailyNote();
  await new Promise((resolve) => setTimeout(resolve, 25)); // The folder is there, the log is not.
  await Promise.all([first, second, openTodayDailyNote()]);
  assert.equal(created.length, 2, created.join());
  assert.equal(useTabsStore.getState().tabs.length, 1);
  await openTodayDailyNote();
  assert.equal(created.length, 2);
});

test("the same new folder or note is created once, different ones are not mixed up", async () => {
  const ids = await Promise.all([createFolder(null, "Ops"), createFolder(null, "ops"), createFile(null, "a.txt"), createFile(null, "b.txt")]);
  assert.equal(ids[0], ids[1]);
  assert.equal(new Set(ids).size, 3);
});

test("two notes with one name but different text: the second is refused, not lost silently", async () => {
  const first = createFile(null, "a.txt", "one");
  await assert.rejects(createFile(null, "a.txt", "two"), /duplicate-name/);
  assert.ok(await first);
});

test("after a failure it can be tried again", async () => {
  failNext = true;
  await assert.rejects(createFolder(null, "Ops"));
  assert.ok(await createFolder(null, "Ops"));
  assert.deepEqual(created, ["folder Ops"]);
});
