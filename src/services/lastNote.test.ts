import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode } from "@/types/file";
import { reopenLastNote } from "./lastNote";

const file = (id: string, extra: Partial<FileNode> = {}) =>
  ({ id, type: "file", name: `${id}.txt`, path: `/${id}.txt`, parentId: null, deleted: false, ...extra }) as FileNode;

const openFiles = () => useTabsStore.getState().tabs.map((t) => t.fileId);

beforeEach(() => {
  useTabsStore.getState().resetSession();
  useWorkspaceStore.setState({ nodes: { a: file("a"), b: file("b"), gone: file("gone", { deleted: true }) } });
  useRecentFilesStore.setState({
    recent: ["other-workspace", "gone", "b", "a"].map((fileId) => ({ fileId, openedAt: 1 })),
  });
});

test("opens the newest note that still exists here", () => {
  reopenLastNote();
  assert.deepEqual(openFiles(), ["b"]);
});

test("leaves an open note alone, but not a tab left over from guest mode", () => {
  useTabsStore.getState().openTab("a");
  reopenLastNote();
  assert.deepEqual(openFiles(), ["a"]);

  useTabsStore.getState().resetSession();
  useTabsStore.getState().openTab("guest-file");
  reopenLastNote();
  assert.deepEqual(openFiles(), ["guest-file", "b"]);
});

test("does nothing without a recent note", () => {
  useRecentFilesStore.setState({ recent: [] });
  reopenLastNote();
  assert.deepEqual(openFiles(), []);
});

test("closeMissing keeps notes that exist and the active tab", () => {
  const { openTab, closeMissing } = useTabsStore.getState();
  openTab("guest-file");
  const kept = openTab("b");
  closeMissing((id) => id === "b");
  assert.deepEqual(openFiles(), ["b"]);
  assert.equal(useTabsStore.getState().activeTabId, kept);
  closeMissing(() => false);
  assert.equal(useTabsStore.getState().activeTabId, null);
});
