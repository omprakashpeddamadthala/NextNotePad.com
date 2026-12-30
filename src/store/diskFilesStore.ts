import { useMemo } from "react";
import { create } from "zustand";
import type { NodeMap } from "@/lib/utils/treeUtils";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode, WorkspaceNode } from "@/types/file";

interface DiskFilesState {
  /**
   * Files opened from the computer. Kept apart from the workspace on purpose:
   * everything that syncs, exports or searches notes reads the workspace, so
   * these files can't end up in Google Drive by accident.
   */
  files: Record<string, FileNode>;
  folder: FileSystemDirectoryHandle | null;
  /** The folder of the last visit. The browser wants a click before it can be read again. */
  lastFolder: FileSystemDirectoryHandle | null;
  putFile: (file: FileNode) => void;
  setFolder: (folder: FileSystemDirectoryHandle | null) => void;
  setLastFolder: (folder: FileSystemDirectoryHandle | null) => void;
}

export const useDiskFilesStore = create<DiskFilesState>()((set) => ({
  files: {},
  folder: null,
  lastFolder: null,
  putFile: (file) => set((s) => ({ files: { ...s.files, [file.id]: file } })),
  setFolder: (folder) => set({ folder }),
  setLastFolder: (lastFolder) => set({ lastFolder }),
}));

/** What a tab shows: a note from the workspace or a file from the computer. */
export function findNode(fileId: string): WorkspaceNode | undefined {
  return useWorkspaceStore.getState().nodes[fileId] ?? useDiskFilesStore.getState().files[fileId];
}

export function useNode(fileId: string | undefined): WorkspaceNode | undefined {
  const note = useWorkspaceStore((s) => (fileId ? s.nodes[fileId] : undefined));
  const diskFile = useDiskFilesStore((s) => (fileId ? s.files[fileId] : undefined));
  return note ?? diskFile;
}

/** For looking up open tabs only. Anything that saves or lists notes must use the workspace itself. */
export function useTabNodes(): NodeMap {
  const nodes = useWorkspaceStore((s) => s.nodes);
  const files = useDiskFilesStore((s) => s.files);
  return useMemo(() => (Object.keys(files).length === 0 ? nodes : { ...nodes, ...files }), [nodes, files]);
}
