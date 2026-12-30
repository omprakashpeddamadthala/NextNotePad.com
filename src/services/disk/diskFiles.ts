import { createStore, del, get, set, type UseStore } from "idb-keyval";
import { toast } from "sonner";
import { detectLanguageFromFilename } from "@/lib/constants/languages";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { closeAllSpecialViews } from "@/services/specialViews";
import { useDiskFilesStore } from "@/store/diskFilesStore";
import { useSyncStatusStore } from "@/store/syncStatusStore";
import { useTabsStore } from "@/store/tabsStore";
import { decodeDiskText, encodeDiskText, isDiskFile, newDiskFileId, type DiskText } from "./diskText";

/**
 * Opens files on the user's computer and saves them in place, using the File
 * System Access API (Chrome and Edge). Nothing here talks to Drive or to the
 * notes in the browser. Files are saved only when the user asks, never by
 * autosave.
 */

interface OpenFile {
  handle: FileSystemFileHandle;
  lastModified: number;
  saved: DiskText;
}

const openFiles = new Map<string, OpenFile>();

/** Shown to the user as a question, so callers must not show it as an error too. */
export class DiskConflictError extends Error {}

export function canEditDiskFiles(): boolean {
  return typeof window !== "undefined" && "showOpenFilePicker" in window && "showDirectoryPicker" in window;
}

function wasCancelled(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

function errorText(err: unknown): string {
  if (err instanceof DOMException && err.name === "NotFoundError") return "The file was moved or deleted.";
  if (err instanceof DOMException && err.name === "NotAllowedError") return "The browser was not allowed to use this file.";
  return err instanceof Error ? err.message : "Unknown error.";
}

function getOpenFile(fileId: string): OpenFile {
  const open = openFiles.get(fileId);
  if (!open) throw new Error("Open this file from your computer again.");
  return open;
}

async function readFromDisk(handle: FileSystemFileHandle): Promise<Pick<OpenFile, "lastModified" | "saved">> {
  const file = await handle.getFile();
  return { lastModified: file.lastModified, saved: decodeDiskText(new Uint8Array(await file.arrayBuffer())) };
}

// ---------------------------------------------------------------------------
// Opening
// ---------------------------------------------------------------------------

export async function openDiskFile(handle: FileSystemFileHandle, path = handle.name): Promise<void> {
  watchForLostEdits();
  try {
    let id: string | undefined;
    for (const [openId, open] of openFiles) if (await open.handle.isSameEntry(handle)) id = openId;
    if (id) {
      await refreshFromDisk(id);
    } else {
      const content = await readFromDisk(handle);
      id = newDiskFileId();
      openFiles.set(id, { handle, ...content });
      useDiskFilesStore.getState().putFile({
        id,
        type: "file",
        name: handle.name,
        path,
        parentId: null,
        createdAt: content.lastModified,
        updatedAt: content.lastModified,
        lastSynced: null,
        version: 1,
        checksum: null,
        deleted: false,
        hidden: false,
        language: detectLanguageFromFilename(handle.name),
        encoding: content.saved.bom ? "UTF-8 BOM" : "UTF-8",
        size: content.saved.text.length,
        pinnedFavorite: false,
        locked: false,
        encryptionSalt: null,
        encryptionIv: null,
      });
    }
    closeAllSpecialViews();
    useTabsStore.getState().openTab(id);
  } catch (err) {
    toast.error(`Couldn't open "${handle.name}".`, { description: errorText(err) });
  }
}

export async function pickDiskFiles(): Promise<void> {
  try {
    const handles = await window.showOpenFilePicker!({ multiple: true });
    for (const handle of handles) await openDiskFile(handle);
  } catch (err) {
    if (!wasCancelled(err)) toast.error("Couldn't open files from your computer.", { description: errorText(err) });
  }
}

// ---------------------------------------------------------------------------
// Reading and saving
// ---------------------------------------------------------------------------

export async function readFileContent(fileId: string): Promise<string> {
  const open = getOpenFile(fileId);
  Object.assign(open, await readFromDisk(open.handle));
  return open.saved.text;
}

async function write(fileId: string, text: string): Promise<void> {
  const open = getOpenFile(fileId);
  if ((await open.handle.requestPermission?.({ mode: "readwrite" })) === "denied") {
    throw new Error("Saving was not allowed. Press Ctrl+S to be asked again.");
  }
  const saved = { text, bom: open.saved.bom };
  // The browser writes to a temporary file first, so a failure leaves the original as it was.
  const stream = await open.handle.createWritable();
  try {
    await stream.write(encodeDiskText(saved));
    await stream.close();
  } catch (err) {
    await stream.abort().catch(() => undefined);
    throw err;
  }
  open.saved = saved;
  open.lastModified = (await open.handle.getFile()).lastModified;
}

/** Saves in place. If another program changed the file since it was read, the user is asked first. */
export async function writeFileContent(fileId: string, text: string): Promise<void> {
  const open = getOpenFile(fileId);
  try {
    const onDisk = await readFromDisk(open.handle);
    if (onDisk.lastModified !== open.lastModified && onDisk.saved.text !== open.saved.text) {
      askAboutConflict(fileId);
      throw new DiskConflictError("The file was changed by another program.");
    }
    await write(fileId, text);
  } catch (err) {
    if (err instanceof DiskConflictError) throw err;
    throw new Error(errorText(err));
  }
}

function markSaved(fileId: string, text: string): void {
  modelRegistry.markSaved(fileId, text);
  const { tabs, setDirty } = useTabsStore.getState();
  for (const tab of tabs) if (tab.fileId === fileId) setDirty(tab.id, modelRegistry.isDirty(fileId));
}

/** Shows the text on disk in the editor. Undo still brings the old text back. */
function showDiskText(fileId: string, text: string): void {
  const model = modelRegistry.getModel(fileId);
  if (!model) return;
  // The editor keeps its old line endings otherwise, and the file would look edited.
  modelRegistry.getMonacoModel(fileId)?.pushEOL(text.includes("\r\n") ? 1 : 0);
  model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null);
  markSaved(fileId, model.getValue());
}

function askAboutConflict(fileId: string): void {
  const { handle } = getOpenFile(fileId);
  toast.warning(`"${handle.name}" was changed by another program`, {
    id: `disk-conflict-${fileId}`,
    description: "Your version has not been saved.",
    duration: Infinity,
    action: {
      label: "Overwrite",
      onClick: () => {
        const text = modelRegistry.getModel(fileId)?.getValue();
        if (text === undefined) return;
        write(fileId, text).then(
          () => {
            markSaved(fileId, text);
            toast.success(`Saved "${handle.name}"`);
          },
          (err: unknown) => toast.error(`Couldn't save "${handle.name}".`, { description: errorText(err) }),
        );
      },
    },
    cancel: {
      label: "Use theirs",
      onClick: () => {
        readFileContent(fileId).then(
          (text) => showDiskText(fileId, text),
          (err: unknown) => toast.error(`Couldn't read "${handle.name}".`, { description: errorText(err) }),
        );
      },
    },
  });
}

/** Picks up changes made outside, for example by git. Never touches a file with unsaved edits. */
async function refreshFromDisk(fileId: string): Promise<void> {
  const open = openFiles.get(fileId);
  if (!open || modelRegistry.isDirty(fileId)) return;
  const file = await open.handle.getFile();
  if (file.lastModified === open.lastModified) return;
  const text = await readFileContent(fileId);
  if (!modelRegistry.isDirty(fileId)) showDiskText(fileId, text);
}

export function hasUnsavedDiskFiles(): boolean {
  return [...openFiles.keys()].some((fileId) => modelRegistry.isDirty(fileId));
}

let watching = false;

function watchForLostEdits(): void {
  if (watching) return;
  watching = true;

  window.addEventListener("focus", () => {
    const { tabs } = useTabsStore.getState();
    for (const tab of tabs) {
      // A file that is gone is reported when the user saves it.
      if (isDiskFile(tab.fileId)) void refreshFromDisk(tab.fileId).catch(() => undefined);
    }
  });

  // Tabs close in many ways. The text stays in memory, so it can still be saved from here.
  useTabsStore.subscribe((state, before) => {
    if (state.tabs === before.tabs) return;
    for (const { fileId } of before.tabs) {
      if (!isDiskFile(fileId) || state.tabs.some((tab) => tab.fileId === fileId)) continue;
      if (modelRegistry.isDirty(fileId)) offerToSave(fileId);
    }
  });
}

function offerToSave(fileId: string): void {
  const { handle } = getOpenFile(fileId);
  toast.warning(`"${handle.name}" has unsaved changes`, {
    id: `disk-unsaved-${fileId}`,
    duration: Infinity,
    action: {
      label: "Save",
      onClick: () => {
        const text = modelRegistry.getModel(fileId)?.getValue();
        if (text === undefined) return;
        writeFileContent(fileId, text).then(
          () => {
            markSaved(fileId, text);
            useSyncStatusStore.getState().markSaved(fileId);
            toast.success(`Saved "${handle.name}"`);
          },
          (err: unknown) => {
            // Back in a tab, so the text is not lost from sight.
            useTabsStore.getState().openTab(fileId);
            if (!(err instanceof DiskConflictError)) {
              toast.error(`Couldn't save "${handle.name}".`, { description: errorText(err) });
            }
          },
        );
      },
    },
    cancel: { label: "Discard", onClick: () => modelRegistry.disposeModel(fileId) },
  });
}

// ---------------------------------------------------------------------------
// Folder
// ---------------------------------------------------------------------------

const FOLDER_KEY = "folder";
let handleStore: UseStore | undefined;
function handles(): UseStore {
  handleStore ??= createStore("nextnotepad-disk", "handles");
  return handleStore;
}

/** Remembers which folder was open, so it is one click away next time. */
export async function loadLastFolder(): Promise<void> {
  if (!canEditDiskFiles()) return;
  const folder = await get<FileSystemDirectoryHandle>(FOLDER_KEY, handles()).catch(() => undefined);
  if (folder) useDiskFilesStore.getState().setLastFolder(folder);
}

export async function pickDiskFolder(): Promise<void> {
  try {
    const folder = await window.showDirectoryPicker!({ id: "nextnotepad-edit", mode: "readwrite" });
    useDiskFilesStore.getState().setFolder(folder);
    await set(FOLDER_KEY, folder, handles()).catch(() => undefined);
  } catch (err) {
    if (!wasCancelled(err)) toast.error("Couldn't open this folder.", { description: errorText(err) });
  }
}

export async function reopenLastFolder(): Promise<void> {
  const { lastFolder, setFolder } = useDiskFilesStore.getState();
  if (!lastFolder) return;
  if ((await lastFolder.requestPermission?.({ mode: "readwrite" })) === "granted") setFolder(lastFolder);
  else toast.info(`The browser needs your permission to open "${lastFolder.name}".`);
}

/** Closes the folder list. Files that are open stay open. */
export async function closeDiskFolder(): Promise<void> {
  useDiskFilesStore.getState().setFolder(null);
  useDiskFilesStore.getState().setLastFolder(null);
  await del(FOLDER_KEY, handles()).catch(() => undefined);
}

export async function listDiskFolder(
  folder: FileSystemDirectoryHandle,
): Promise<(FileSystemFileHandle | FileSystemDirectoryHandle)[]> {
  const entries: (FileSystemFileHandle | FileSystemDirectoryHandle)[] = [];
  for await (const entry of folder.values()) entries.push(entry);
  return entries.sort((a, b) =>
    a.kind === b.kind ? a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) : a.kind === "directory" ? -1 : 1,
  );
}
