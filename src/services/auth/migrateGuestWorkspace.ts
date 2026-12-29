import { toast } from "sonner";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useMultiWorkspaceStore } from "@/store/multiWorkspaceStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useMigrationPromptStore } from "@/store/migrationPromptStore";
import * as localRepo from "@/services/storage/workspaceRepository";
import * as cloudRepo from "@/services/storage/cloudWorkspaceRepository";
import type { WorkspaceNode } from "@/types/file";
import type { NodeMap } from "@/lib/utils/treeUtils";
import { prefetchFileContents } from "@/services/storage/driveDataClient";

function toNodeMap(nodes: WorkspaceNode[]): NodeMap {
  return Object.fromEntries(nodes.map((n) => [n.id, n]));
}

export async function migrateOrLoadCloudWorkspace(): Promise<string | null> {
  let cloudNodes: WorkspaceNode[] = [];
  let hasAnyHistory = false;
  let loadedWorkspaceId: string | null = null;
  const guestNodeList = Object.values(
    useWorkspaceStore.getState().nodes,
  ).filter((node) => !node.deleted);

  try {
    const tree = await cloudRepo.fetchWorkspaceTree(undefined, {
      onFresh: (fresh) => {
        if (
          useMultiWorkspaceStore.getState().activeWorkspaceId ===
          fresh.workspaceId
        ) {
          useWorkspaceStore.getState().replaceAll(toNodeMap(fresh.nodes));
        }
      },
    });
    cloudNodes = tree.nodes;
    hasAnyHistory = tree.hasAnyHistory;
    loadedWorkspaceId = tree.workspaceId;
  } catch (err) {
    console.error("Failed to load cloud workspace tree:", err);
    useWorkspaceStore.getState().replaceAll({});
    useTabsStore.getState().resetSession();
    return null;
  }

  if (!hasAnyHistory && guestNodeList.length > 0) {
    const verified = await cloudRepo.fetchWorkspaceTree(undefined, {
      force: true,
      background: true,
    });
    cloudNodes = verified.nodes;
    hasAnyHistory = verified.hasAnyHistory;
    loadedWorkspaceId = verified.workspaceId;
  }

  if (!hasAnyHistory && guestNodeList.length > 0) {
    const fileCount = guestNodeList.filter((n) => n.type === "file").length;
    const accepted = await useMigrationPromptStore
      .getState()
      .request(fileCount);
    if (!accepted) {
      useWorkspaceStore.getState().replaceAll(toNodeMap(cloudNodes));
      useTabsStore.getState().resetSession();
      return loadedWorkspaceId;
    }

    const payload = await Promise.all(
      guestNodeList.map(async (n) => ({
        id: n.id,
        parentId: n.parentId,
        name: n.name,
        type: n.type,
        ...(n.type === "file"
          ? {
              language: n.language,
              encoding: n.encoding,
              content: await localRepo.readFileContent(n.id),
              locked: n.locked,
              encryptionSalt: n.encryptionSalt,
              encryptionIv: n.encryptionIv,
            }
          : {}),
      })),
    );

    try {
      const { idMap } = await cloudRepo.importWorkspace(payload);
      useTabsStore.getState().remapFileIds(idMap);
      const { nodes: freshNodes, workspaceId } =
        await cloudRepo.fetchWorkspaceTree();
      useWorkspaceStore.getState().replaceAll(toNodeMap(freshNodes));
      loadedWorkspaceId = workspaceId;
      const count = Object.keys(idMap).length;
      toast.success(
        `Signed in — migrated ${count} item${count === 1 ? "" : "s"} to your cloud workspace.`,
      );
    } catch (err) {
      console.error("Guest workspace migration failed:", err);
      toast.error(
        "Couldn't migrate your local files to the cloud. They're still safe in this browser.",
      );
      useWorkspaceStore.getState().replaceAll(toNodeMap(cloudNodes));
      useTabsStore.getState().resetSession();
    }
    return loadedWorkspaceId;
  }

  const cloudMap = toNodeMap(cloudNodes);
  useWorkspaceStore.getState().replaceAll(cloudMap);
  // Closes guest tabs, but keeps a Drive note opened while this was loading.
  useTabsStore.getState().closeMissing((id) => Boolean(cloudMap[id]) && !cloudMap[id].deleted);
  const recentIds = new Set(
    useRecentFilesStore
      .getState()
      .recent.slice(0, 8)
      .map((entry) => entry.fileId),
  );
  void prefetchFileContents(
    cloudNodes
      .filter(
        (node): node is Extract<WorkspaceNode, { type: "file" }> =>
          node.type === "file" && recentIds.has(node.id),
      )
      .map((node) => ({
        id: node.id,
        version: node.version,
        size: node.size,
      })),
  );
  return loadedWorkspaceId;
}
