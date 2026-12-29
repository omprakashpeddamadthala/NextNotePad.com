import { createFolder } from "@/services/fileOperations";
import type { NodeMap } from "@/lib/utils/treeUtils";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FolderNode } from "@/types/file";

export function findRootFolder(nodes: NodeMap, name: string): FolderNode | undefined {
  return Object.values(nodes).find(
    (n): n is FolderNode => !n.deleted && n.type === "folder" && n.parentId === null && n.name === name,
  );
}

/** The ID of a top-level folder, creating the folder on first use. */
export async function ensureRootFolder(name: string): Promise<string> {
  return findRootFolder(useWorkspaceStore.getState().nodes, name)?.id ?? createFolder(null, name);
}
