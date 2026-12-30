import { useMemo, useEffect, useState } from "react";
import { toast } from "sonner";
import { INTERNAL_GOALS_FOLDER_NAME, isInternalGoalsNode } from "@/lib/utils/treeUtils";
import { closeAllSpecialViews } from "@/services/specialViews";
import * as cloudRepo from "@/services/storage/cloudWorkspaceRepository";
import {
  getCachedDriveFileIndexSync,
  getCachedWorkspaceTreeSync,
  loadDriveFileIndex,
  prefetchFileContents,
} from "@/services/storage/driveDataClient";
import { useAdminViewStore } from "@/store/adminViewStore";
import { useAuthStore } from "@/store/authStore";
import { useMultiWorkspaceStore } from "@/store/multiWorkspaceStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode } from "@/types/file";

export interface SearchableFile {
  id: string;
  name: string;
  path: string;
  size?: number;
  version?: number;
  workspaceId?: string;
  workspaceName?: string;
}

/** Files of every workspace, recent ones first, and a way to open one that may be in another workspace. */
export function useSearchableFiles(open: boolean) {
  const nodes = useWorkspaceStore((s) => s.nodes);
  const recent = useRecentFilesStore((s) => s.recent);
  const addRecent = useRecentFilesStore((s) => s.addRecent);
  const openTab = useTabsStore((s) => s.openTab);

  const status = useAuthStore((s) => s.status);
  const activeWorkspaceId = useMultiWorkspaceStore((s) => s.activeWorkspaceId);
  const switchWorkspace = useMultiWorkspaceStore((s) => s.switchWorkspace);
  const workspaces = useMultiWorkspaceStore((s) => s.workspaces);
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  const [cloudFiles, setCloudFiles] = useState<SearchableFile[]>(
    () => getCachedDriveFileIndexSync() ?? [],
  );

  useEffect(() => {
    if (!open || status !== "authenticated") return;
    let cancelled = false;

    void (async () => {
      try {
        const files = await loadDriveFileIndex({
          onFresh: (fresh) => {
            if (!cancelled) setCloudFiles(fresh);
          },
        });
        if (!cancelled) {
          setCloudFiles(files);
          const recentIds = new Set(
            recent.slice(0, 8).map((item) => item.fileId),
          );
          void prefetchFileContents(
            files
              .filter((file) => recentIds.has(file.id))
              .map((file) => ({
                id: file.id,
                version: file.version,
                size: file.size,
              })),
          );
        }
      } catch (err) {
        console.error("Failed to fetch cross-workspace files:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, status, recent]);

  const files = useMemo(() => {
    const recentOrder = new Map(recent.map((r, i) => [r.fileId, i]));
    const effectiveCloudFiles =
      cloudFiles.length > 0
        ? cloudFiles
        : (getCachedDriveFileIndexSync() ?? []);

    if (status === "authenticated" && effectiveCloudFiles.length > 0) {
      const fileMap = new Map<string, SearchableFile>();
      for (const cf of effectiveCloudFiles) {
        if (
          cf.path === INTERNAL_GOALS_FOLDER_NAME ||
          cf.path.startsWith(`${INTERNAL_GOALS_FOLDER_NAME}/`) ||
          cf.path.startsWith(`/${INTERNAL_GOALS_FOLDER_NAME}/`)
        ) {
          continue;
        }
        fileMap.set(cf.id, cf);
      }
      for (const n of Object.values(nodes)) {
        if (
          n.type === "file" &&
          !n.deleted &&
          !isInternalGoalsNode(nodes, n) &&
          !fileMap.has(n.id)
        ) {
          fileMap.set(n.id, {
            id: n.id,
            name: n.name,
            path: n.path,
            workspaceId: activeWorkspaceId || undefined,
            workspaceName: activeWorkspace?.name || "Active Workspace",
          });
        }
      }

      return Array.from(fileMap.values()).sort((a, b) => {
        const ra = recentOrder.get(a.id) ?? Infinity;
        const rb = recentOrder.get(b.id) ?? Infinity;
        if (ra !== rb) return ra - rb;
        return a.name.localeCompare(b.name);
      });
    }

    const localFiles: SearchableFile[] = Object.values(nodes)
      .filter((n): n is FileNode => n.type === "file" && !n.deleted && !isInternalGoalsNode(nodes, n))
      .map((n) => ({
        id: n.id,
        name: n.name,
        path: n.path,
        workspaceName: "Local Workspace",
      }));

    return localFiles.sort((a, b) => {
      const ra = recentOrder.get(a.id) ?? Infinity;
      const rb = recentOrder.get(b.id) ?? Infinity;
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });
  }, [cloudFiles, nodes, recent, status, activeWorkspaceId, activeWorkspace]);

  async function openFile(file: SearchableFile) {
    useAdminViewStore.getState().close();
    closeAllSpecialViews();
    if (
      file.workspaceId &&
      activeWorkspaceId &&
      file.workspaceId !== activeWorkspaceId
    ) {
      const cachedTree = getCachedWorkspaceTreeSync(file.workspaceId);
      if (cachedTree) {
        useWorkspaceStore
          .getState()
          .replaceAll(
            Object.fromEntries(cachedTree.nodes.map((n) => [n.id, n])),
          );
        useTabsStore.getState().resetSession();
        openTab(file.id);
        addRecent(file.id);

        void switchWorkspace(file.workspaceId, { background: true });
        void cloudRepo.fetchWorkspaceTree(file.workspaceId, {
          background: true,
          onFresh: (fresh) => {
            if (
              useMultiWorkspaceStore.getState().activeWorkspaceId ===
              fresh.workspaceId
            ) {
              useWorkspaceStore
                .getState()
                .replaceAll(
                  Object.fromEntries(fresh.nodes.map((n) => [n.id, n])),
                );
            }
          },
        });
        return;
      }

      const toastId = toast.loading(`Switching to "${file.workspaceName}"...`);
      try {
        const treePromise = cloudRepo.fetchWorkspaceTree(file.workspaceId, {
          onFresh: (fresh) => {
            if (
              useMultiWorkspaceStore.getState().activeWorkspaceId ===
              fresh.workspaceId
            ) {
              useWorkspaceStore
                .getState()
                .replaceAll(
                  Object.fromEntries(
                    fresh.nodes.map((node) => [node.id, node]),
                  ),
                );
            }
          },
        });
        void treePromise.catch(() => undefined);
        const switched = await switchWorkspace(file.workspaceId);
        if (!switched) {
          toast.error(`Could not switch workspace: ${file.workspaceName}`, {
            id: toastId,
          });
          return;
        }
        const data = await treePromise;
        useWorkspaceStore
          .getState()
          .replaceAll(Object.fromEntries(data.nodes.map((n) => [n.id, n])));
        openTab(file.id);
        addRecent(file.id);
        toast.success(`Opened ${file.name} in "${file.workspaceName}"`, {
          id: toastId,
        });
      } catch (err) {
        console.error("Error opening cross-workspace file:", err);
        toast.error(`Could not switch workspace: ${file.workspaceName}`, {
          id: toastId,
        });
      }
      return;
    }

    openTab(file.id);
    addRecent(file.id);
  }

  return { files, openFile, activeWorkspaceId };
}
