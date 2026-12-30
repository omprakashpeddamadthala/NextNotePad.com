import { toast } from "sonner";
import { useDiskFilesStore } from "@/store/diskFilesStore";
import { useMultiWorkspaceStore } from "@/store/multiWorkspaceStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useTrashStore } from "@/store/trashStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { usePendingGotoStore } from "@/store/pendingGotoStore";
import { generateId } from "@/lib/id";
import { joinPath } from "@/lib/utils/pathUtils";
import { detectLanguageFromFilename } from "@/lib/constants/languages";
import {
  collectSubtree,
  recomputeSubtreePaths,
  siblingNameExists,
  isDescendant,
  type NodeMap,
} from "@/lib/utils/treeUtils";
import type { FileNode, FolderNode, WorkspaceNode } from "@/types/file";
import * as localRepo from "@/services/storage/workspaceRepository";
import * as cloudRepo from "@/services/storage/cloudWorkspaceRepository";
import { getActiveRepository, isCloudMode } from "@/services/storage/activeRepository";
import { closeAllSpecialViews } from "@/services/specialViews";

function splitNameExt(name: string): [string, string] {
  const dotIndex = name.lastIndexOf(".");
  if (dotIndex <= 0) return [name, ""];
  return [name.slice(0, dotIndex), name.slice(dotIndex)];
}

export function uniqueSiblingName(nodes: NodeMap, parentId: string | null, name: string): string {
  if (!siblingNameExists(nodes, parentId, name)) return name;
  const [base, ext] = splitNameExt(name);
  let counter = 1;
  let candidate = `${base} copy${ext}`;
  while (siblingNameExists(nodes, parentId, candidate)) {
    counter += 1;
    candidate = `${base} copy ${counter}${ext}`;
  }
  return candidate;
}

export function nextUntitledName(nodes: NodeMap, parentId: string | null, extension = "txt"): string {
  let counter = 1;
  let candidate = `new ${counter}.${extension}`;
  while (siblingNameExists(nodes, parentId, candidate)) {
    counter += 1;
    candidate = `new ${counter}.${extension}`;
  }
  return candidate;
}

export function nextUntitledFolderName(nodes: NodeMap, parentId: string | null): string {
  if (!siblingNameExists(nodes, parentId, "New Folder")) return "New Folder";
  let counter = 2;
  while (siblingNameExists(nodes, parentId, `New Folder ${counter}`)) counter += 1;
  return `New Folder ${counter}`;
}

export function openFileAtLocation(fileId: string, line: number, column = 1): void {
  closeAllSpecialViews();
  useTabsStore.getState().openTab(fileId);
  useRecentFilesStore.getState().addRecent(fileId);
  usePendingGotoStore.getState().requestGoto(fileId, line, column);
}

/** Notes and folders being created in Drive. They are not in the workspace yet, so a second click can't see them. */
const creating = new Map<string, { content: string; id: Promise<string> }>();

/** Creates something once: the same request again, while the first still runs, gets the same result. */
function createOnce(type: "file" | "folder", parentId: string | null, name: string, content: string, create: () => Promise<string>): Promise<string> {
  const key = [useMultiWorkspaceStore.getState().activeWorkspaceId, type, parentId, name.toLowerCase()].join("/");
  const running = creating.get(key);
  if (running?.content === content) return running.id;
  if (running) {
    toast.error(`"${name}" already exists here.`);
    return Promise.reject(new Error("duplicate-name"));
  }
  const id = create().finally(() => creating.delete(key));
  creating.set(key, { content, id });
  return id;
}

export async function createFile(parentId: string | null, name: string, content = ""): Promise<string> {
  const workspace = useWorkspaceStore.getState();
  if (siblingNameExists(workspace.nodes, parentId, name)) {
    toast.error(`"${name}" already exists here.`);
    throw new Error("duplicate-name");
  }

  if (isCloudMode()) {
    return createOnce("file", parentId, name, content, async () => {
      const node = (await cloudRepo.createCloudFile(parentId, name, content)) as FileNode;
      useWorkspaceStore.getState().addNode(node);
      return node.id;
    });
  }

  const parent = parentId ? (workspace.nodes[parentId] as FolderNode | undefined) : null;
  const path = joinPath(parent?.path ?? "", name);
  const id = generateId();
  const now = Date.now();
  const node: FileNode = {
    id,
    name,
    path,
    parentId,
    type: "file",
    createdAt: now,
    updatedAt: now,
    lastSynced: null,
    version: 1,
    checksum: null,
    deleted: false,
    language: detectLanguageFromFilename(name),
    encoding: "UTF-8",
    size: content.length,
    pinnedFavorite: false,
    hidden: false,
    locked: false,
    encryptionSalt: null,
    encryptionIv: null,
  };
  workspace.addNode(node);
  void localRepo.writeFileContent(id, content);
  return id;
}

export async function createFolder(parentId: string | null, name: string): Promise<string> {
  const workspace = useWorkspaceStore.getState();
  if (siblingNameExists(workspace.nodes, parentId, name)) {
    toast.error(`"${name}" already exists here.`);
    throw new Error("duplicate-name");
  }

  if (isCloudMode()) {
    return createOnce("folder", parentId, name, "", async () => {
      const node = (await cloudRepo.createCloudFolder(parentId, name)) as FolderNode;
      useWorkspaceStore.getState().addNode(node);
      return node.id;
    });
  }

  const parent = parentId ? (workspace.nodes[parentId] as FolderNode | undefined) : null;
  const path = joinPath(parent?.path ?? "", name);
  const id = generateId();
  const now = Date.now();
  const node: FolderNode = {
    id,
    name,
    path,
    parentId,
    type: "folder",
    createdAt: now,
    updatedAt: now,
    lastSynced: null,
    version: 1,
    checksum: null,
    deleted: false,
    collapsed: true,
    hidden: false,
  };
  workspace.addNode(node);
  return id;
}

export function renameNode(id: string, newName: string): void {
  const workspace = useWorkspaceStore.getState();
  const node = workspace.nodes[id];
  if (!node) return;
  if (siblingNameExists(workspace.nodes, node.parentId, newName, id)) {
    toast.error(`"${newName}" already exists here.`);
    throw new Error("duplicate-name");
  }
  const parent = node.parentId ? workspace.nodes[node.parentId] : null;
  const pathPatch = recomputeSubtreePaths(workspace.nodes, id, parent?.path ?? "", newName);
  workspace.updatePaths(pathPatch);
  workspace.updateNode(id, {
    name: newName,
    ...(node.type === "file" ? { language: detectLanguageFromFilename(newName) } : {}),
  });

  if (isCloudMode()) {
    const patch =
      node.type === "file" ? { name: newName, language: detectLanguageFromFilename(newName) } : { name: newName };
    const patchFn = node.type === "folder" ? cloudRepo.patchCloudFolder : cloudRepo.patchCloudFile;
    void patchFn(id, patch).catch(() => toast.error(`Failed to sync rename of "${newName}".`));
  }
}

export function setFileLanguage(id: string, language: string): void {
  const diskFile = useDiskFilesStore.getState().files[id];
  if (diskFile) useDiskFilesStore.getState().putFile({ ...diskFile, language });

  const workspace = useWorkspaceStore.getState();
  const node = workspace.nodes[id];
  if (!node || node.type !== "file") return;

  workspace.updateNode(id, { language });

  if (isCloudMode()) {
    void cloudRepo
      .patchCloudFile(id, { language })
      .catch(() => toast.error(`Failed to sync language change for "${node.name}".`));
  }
}

export function toggleNodeHidden(id: string): void {
  const workspace = useWorkspaceStore.getState();
  const node = workspace.nodes[id];
  if (!node) return;
  const hidden = !node.hidden;
  workspace.updateNode(id, { hidden });

  if (isCloudMode()) {
    const patchFn = node.type === "folder" ? cloudRepo.patchCloudFolder : cloudRepo.patchCloudFile;
    void patchFn(id, { hidden }).catch(() => toast.error(`Failed to sync visibility of "${node.name}".`));
  }
}

export function setFolderCollapsed(id: string, collapsed: boolean): void {
  const workspace = useWorkspaceStore.getState();
  const node = workspace.nodes[id];
  if (!node || node.type !== "folder") return;
  workspace.setCollapsed(id, collapsed);

  if (isCloudMode()) {
    void cloudRepo
      .patchCloudFolder(id, { collapsed })
      .catch(() => toast.error(`Failed to sync folder state for "${node.name}".`));
  }
}

export function moveNode(id: string, newParentId: string | null): void {
  const workspace = useWorkspaceStore.getState();
  const node = workspace.nodes[id];
  if (!node) return;
  if (newParentId === id) return;
  if (newParentId && isDescendant(workspace.nodes, id, newParentId)) {
    toast.error("Can't move a folder into itself.");
    return;
  }
  if (node.parentId === newParentId) return;
  const newParent = newParentId ? workspace.nodes[newParentId] : null;
  if (siblingNameExists(workspace.nodes, newParentId, node.name, id)) {
    toast.error(`"${node.name}" already exists in the destination.`);
    return;
  }
  const pathPatch = recomputeSubtreePaths(workspace.nodes, id, newParent?.path ?? "", node.name);
  workspace.updatePaths(pathPatch);
  workspace.updateNode(id, { parentId: newParentId });

  if (isCloudMode()) {
    const patchFn = node.type === "folder" ? cloudRepo.patchCloudFolder : cloudRepo.patchCloudFile;
    void patchFn(id, { parentId: newParentId }).catch(() => toast.error(`Failed to sync move of "${node.name}".`));
  }
}

async function duplicateCloudFile(source: FileNode, parentId: string | null, newName: string): Promise<FileNode> {
  const content = await cloudRepo.readFileContent(source.id);
  const created = (await cloudRepo.createCloudFile(parentId, newName, content)) as FileNode;
  if (!source.locked) return created;
  const relocked = (await cloudRepo.patchCloudFile(created.id, {
    locked: true,
    encryptionSalt: source.encryptionSalt,
    encryptionIv: source.encryptionIv,
  })) as FileNode;
  return relocked;
}

export async function duplicateNode(id: string): Promise<string | null> {
  const workspace = useWorkspaceStore.getState();
  const node = workspace.nodes[id];
  if (!node) return null;
  const newName = uniqueSiblingName(workspace.nodes, node.parentId, node.name);

  if (isCloudMode()) {
    if (node.type === "file") {
      const created = await duplicateCloudFile(node, node.parentId, newName);
      useWorkspaceStore.getState().addNode(created);
      return created.id;
    }

    const createdFolder = (await cloudRepo.createCloudFolder(node.parentId, newName)) as FolderNode;
    useWorkspaceStore.getState().addNode(createdFolder);

    const descendants = collectSubtree(workspace.nodes, id);
    const idMap = new Map<string, string>([[id, createdFolder.id]]);
    for (const d of descendants) {
      const mappedParentId = idMap.get(d.parentId!) ?? createdFolder.id;
      if (d.type === "folder") {
        const createdSub = (await cloudRepo.createCloudFolder(mappedParentId, d.name)) as FolderNode;
        useWorkspaceStore.getState().addNode(createdSub);
        idMap.set(d.id, createdSub.id);
      } else {
        const createdFile = await duplicateCloudFile(d, mappedParentId, d.name);
        useWorkspaceStore.getState().addNode(createdFile);
        idMap.set(d.id, createdFile.id);
      }
    }
    return createdFolder.id;
  }

  const parent = node.parentId ? workspace.nodes[node.parentId] : null;
  const newPath = joinPath(parent?.path ?? "", newName);
  const newId = generateId();
  const now = Date.now();

  if (node.type === "file") {
    const newNode: FileNode = {
      ...node,
      id: newId,
      name: newName,
      path: newPath,
      createdAt: now,
      updatedAt: now,
      lastSynced: null,
      version: 1,
      checksum: null,
    };
    workspace.addNode(newNode);
    await localRepo.duplicateFileContent(id, newId);
    return newId;
  }

  const newFolder: FolderNode = {
    ...node,
    id: newId,
    name: newName,
    path: newPath,
    createdAt: now,
    updatedAt: now,
    lastSynced: null,
    version: 1,
    checksum: null,
  };
  const descendants = collectSubtree(workspace.nodes, id);
  const idMap = new Map<string, string>([[id, newId]]);
  for (const d of descendants) idMap.set(d.id, generateId());

  const newDescendants: WorkspaceNode[] = descendants.map((d) => {
    const mappedId = idMap.get(d.id)!;
    const mappedParentId = idMap.get(d.parentId!) ?? newId;
    const parentPath = mappedParentId === newId ? newPath : (workspace.nodes[d.parentId!]?.path ?? "");
    return {
      ...d,
      id: mappedId,
      parentId: mappedParentId,
      path: joinPath(parentPath, d.name),
      createdAt: now,
      updatedAt: now,
      lastSynced: null,
      version: 1,
      checksum: null,
    } as WorkspaceNode;
  });

  workspace.addNode(newFolder);
  workspace.addNodes(newDescendants);

  await Promise.all(
    descendants
      .filter((d) => d.type === "file")
      .map((d) => localRepo.duplicateFileContent(d.id, idMap.get(d.id)!)),
  );

  return newId;
}

export function moveToTrash(id: string): void {
  const workspace = useWorkspaceStore.getState();
  const tabs = useTabsStore.getState();
  const node = workspace.nodes[id];
  if (!node) return;

  const descendants = collectSubtree(workspace.nodes, id);
  const idsToRemove = [id, ...descendants.map((d) => d.id)];
  for (const removedId of idsToRemove) {
    const tab = tabs.tabForFile(removedId);
    if (tab) tabs.closeTab(tab.id);
  }

  if (isCloudMode()) {
    workspace.removeNodes(idsToRemove);
    const deleteCall = node.type === "folder" ? cloudRepo.deleteCloudFolder(id) : cloudRepo.deleteFileContent(id);
    void deleteCall.catch(() => toast.error(`Failed to delete "${node.name}" on the server.`));
    return;
  }

  const trash = useTrashStore.getState();
  trash.addEntry({ node, deletedAt: Date.now(), descendants });
  workspace.removeNodes(idsToRemove);
}

export function restoreFromTrash(nodeId: string): void {
  const trash = useTrashStore.getState();
  const workspace = useWorkspaceStore.getState();
  const entry = trash.removeEntry(nodeId);
  if (!entry) return;

  let node = entry.node;
  const parentStillExists = node.parentId ? Boolean(workspace.nodes[node.parentId]) : true;
  if (!parentStillExists) {
    node = { ...node, parentId: null, path: joinPath("", node.name) };
  }
  if (siblingNameExists(workspace.nodes, node.parentId, node.name)) {
    node = { ...node, name: uniqueSiblingName(workspace.nodes, node.parentId, node.name) };
  }

  workspace.addNode(node);
  workspace.addNodes(entry.descendants);
}

export async function permanentlyDelete(nodeId: string): Promise<void> {
  const trash = useTrashStore.getState();
  const entry = trash.removeEntry(nodeId);
  if (!entry) return;
  const allFiles = [entry.node, ...entry.descendants].filter((n) => n.type === "file");
  await Promise.all(allFiles.map((f) => getActiveRepository().deleteFileContent(f.id)));
}

export async function importNativeFiles(files: FileList | File[], parentId: string | null): Promise<void> {
  for (const file of Array.from(files)) {
    const workspace = useWorkspaceStore.getState();
    const name = uniqueSiblingName(workspace.nodes, parentId, file.name);
    const content = await file.text();
    await createFile(parentId, name, content);
  }
}

function readAllDirectoryEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const all: FileSystemEntry[] = [];
    function readBatch() {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(all);
          return;
        }
        all.push(...batch);
        readBatch();
      }, reject);
    }
    readBatch();
  });
}

function readEntryFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject));
}

async function importEntry(entry: FileSystemEntry, parentId: string | null): Promise<void> {
  const workspace = useWorkspaceStore.getState();
  const name = uniqueSiblingName(workspace.nodes, parentId, entry.name);

  if (entry.isDirectory) {
    const folderId = await createFolder(parentId, name);
    const children = await readAllDirectoryEntries((entry as FileSystemDirectoryEntry).createReader());
    for (const child of children) {
      await importEntry(child, folderId);
    }
    return;
  }

  const file = await readEntryFile(entry as FileSystemFileEntry);
  const content = await file.text();
  await createFile(parentId, name, content);
}

export async function importNativeDrop(dataTransfer: DataTransfer, parentId: string | null): Promise<void> {
  const items = dataTransfer.items ? Array.from(dataTransfer.items) : [];
  const entries = items
    .filter((item) => item.kind === "file")
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => !!entry);

  if (entries.length === 0) {
    await importNativeFiles(dataTransfer.files, parentId);
    return;
  }

  for (const entry of entries) {
    await importEntry(entry, parentId);
  }
}

export async function emptyTrash(): Promise<void> {
  const trash = useTrashStore.getState();
  const allFiles = trash.entries.flatMap((entry) =>
    [entry.node, ...entry.descendants].filter((n) => n.type === "file"),
  );
  await Promise.all(allFiles.map((f) => getActiveRepository().deleteFileContent(f.id)));
  trash.emptyTrash();
}
