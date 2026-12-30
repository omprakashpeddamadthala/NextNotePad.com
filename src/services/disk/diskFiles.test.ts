import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { useDiskFilesStore } from "@/store/diskFilesStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { DiskConflictError, hasUnsavedDiskFiles, openDiskFile, writeFileContent } from "./diskFiles";

(globalThis as { window?: unknown }).window ??= { addEventListener: () => undefined };

/** A file on a pretend disk. */
class FakeHandle {
  kind = "file" as const;
  lastModified = 1;
  permission: PermissionState = "granted";
  failWrite = false;
  constructor(
    public name: string,
    public data: string,
  ) {}
  isSameEntry(other: unknown) {
    return Promise.resolve(other === this);
  }
  requestPermission() {
    return Promise.resolve(this.permission);
  }
  getFile() {
    const bytes = new TextEncoder().encode(this.data);
    return Promise.resolve({ lastModified: this.lastModified, arrayBuffer: () => Promise.resolve(bytes.buffer) });
  }
  createWritable() {
    let next = "";
    return Promise.resolve({
      write: (text: string) => {
        if (this.failWrite) return Promise.reject(new Error("disk full"));
        next += text;
        return Promise.resolve();
      },
      close: () => {
        this.data = next;
        this.lastModified += 1;
        return Promise.resolve();
      },
      abort: () => Promise.resolve(),
    });
  }
  changeOutside(data: string) {
    this.data = data;
    this.lastModified += 1;
  }
}

async function openWithEditor(handle: FakeHandle) {
  await openDiskFile(handle as unknown as FileSystemFileHandle);
  const { tabs, activeTabId } = useTabsStore.getState();
  const id = tabs.find((tab) => tab.id === activeTabId)!.fileId;
  return { id, model: modelRegistry.getOrCreatePlainModel(id, handle.data) };
}

beforeEach(() => useTabsStore.getState().resetSession());

test("saves in place and never adds the file to the notes", async () => {
  const handle = new FakeHandle("a.txt", "one");
  const { id, model } = await openWithEditor(handle);
  model.setValue("two");
  assert.ok(hasUnsavedDiskFiles());
  await writeFileContent(id, "two");
  modelRegistry.markSaved(id, "two");
  assert.equal(handle.data, "two");
  assert.ok(!hasUnsavedDiskFiles());
  assert.deepEqual(useWorkspaceStore.getState().nodes, {});
  assert.equal(useDiskFilesStore.getState().files[id].name, "a.txt");
});

test("a change by another program is not overwritten", async () => {
  const handle = new FakeHandle("b.txt", "one");
  const { id } = await openWithEditor(handle);
  handle.changeOutside("from git");
  await assert.rejects(writeFileContent(id, "mine"), DiskConflictError);
  assert.equal(handle.data, "from git");
});

test("a new date with the same text is not a conflict", async () => {
  const handle = new FakeHandle("c.txt", "one");
  const { id } = await openWithEditor(handle);
  handle.changeOutside("one");
  await writeFileContent(id, "mine");
  assert.equal(handle.data, "mine");
});

test("opening a file again uses the same tab and shows its newest text", async () => {
  const handle = new FakeHandle("d.txt", "one");
  const { id, model } = await openWithEditor(handle);
  handle.changeOutside("two");
  assert.equal((await openWithEditor(handle)).id, id);
  assert.equal(useTabsStore.getState().tabs.length, 1);
  assert.equal(model.getValue(), "two");
  model.setValue("my edit");
  handle.changeOutside("three");
  await openWithEditor(handle);
  assert.equal(model.getValue(), "my edit");
  modelRegistry.disposeModel(id);
});

test("a failed or refused save leaves the file as it was", async () => {
  const handle = new FakeHandle("e.txt", "one");
  const { id } = await openWithEditor(handle);
  handle.failWrite = true;
  await assert.rejects(writeFileContent(id, "two"), /disk full/);
  handle.failWrite = false;
  handle.permission = "denied";
  await assert.rejects(writeFileContent(id, "two"), /not allowed/);
  assert.equal(handle.data, "one");
});
