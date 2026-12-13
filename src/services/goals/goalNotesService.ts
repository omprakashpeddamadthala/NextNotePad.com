import { useWorkspaceStore } from "@/store/workspaceStore";
import { useUIStore } from "@/store/uiStore";
import { useSyncStatusStore } from "@/store/syncStatusStore";
import { createFile, createFolder } from "@/services/fileOperations";
import { getActiveRepository, isCloudMode } from "@/services/storage/activeRepository";
import * as localRepo from "@/services/storage/workspaceRepository";
import * as cloudRepo from "@/services/storage/cloudWorkspaceRepository";
import { closeAllSpecialViews } from "@/services/specialViews";
import { useGoalsViewStore, type OpenGoalsOptions } from "@/store/goalsViewStore";
import { useAdminViewStore } from "@/store/adminViewStore";
import {
  INTERNAL_GOALS_FOLDER_NAME,
  type NodeMap,
} from "@/lib/utils/treeUtils";
import type { FileNode, FolderNode } from "@/types/file";
import {
  createEmptyGoalDocument,
  goalStorageFileName,
  parseGoalDocument,
  parseGoalStorageDescriptor,
  serializeGoalDocument,
  type GoalDocument,
  type GoalPeriodDescriptor,
  type GoalScope,
} from "./goalModel";

export interface SavedGoalPeriod {
  file: FileNode;
  descriptor: GoalPeriodDescriptor;
}

export function findInternalGoalsFolder(nodes: NodeMap): FolderNode | undefined {
  return Object.values(nodes).find(
    (n): n is FolderNode =>
      !n.deleted &&
      n.type === "folder" &&
      n.parentId === null &&
      n.name === INTERNAL_GOALS_FOLDER_NAME,
  );
}

export function findGoalStorageFile(
  nodes: NodeMap,
  fileName: string,
): FileNode | undefined {
  const folder = findInternalGoalsFolder(nodes);
  if (!folder) return undefined;
  return Object.values(nodes).find(
    (n): n is FileNode =>
      !n.deleted &&
      n.type === "file" &&
      n.parentId === folder.id &&
      n.name.toLowerCase() === fileName.toLowerCase(),
  );
}

export function listSavedGoalPeriods(nodes: NodeMap): SavedGoalPeriod[] {
  const folder = findInternalGoalsFolder(nodes);
  if (!folder) return [];

  const scopeRank = { monthly: 0, weekly: 1 } as const;

  return Object.values(nodes)
    .filter(
      (n): n is FileNode =>
        !n.deleted && n.type === "file" && n.parentId === folder.id,
    )
    .map((file) => {
      const descriptor = parseGoalStorageDescriptor(file.name);
      return descriptor ? { file, descriptor } : null;
    })
    .filter((entry): entry is SavedGoalPeriod => entry !== null)
    .sort((a, b) => {
      const rankDiff = scopeRank[a.descriptor.scope] - scopeRank[b.descriptor.scope];
      if (rankDiff !== 0) return rankDiff;
      return b.descriptor.periodKey.localeCompare(a.descriptor.periodKey);
    });
}

async function ensureInternalGoalsFolder(): Promise<string> {
  const nodes = useWorkspaceStore.getState().nodes;
  const existing = findInternalGoalsFolder(nodes);
  if (existing) {
    if (!existing.hidden) {
      useWorkspaceStore.getState().updateNode(existing.id, { hidden: true });
      if (isCloudMode()) {
        void cloudRepo.patchCloudFolder(existing.id, { hidden: true }).catch(() => {});
      }
    }
    return existing.id;
  }

  const folderId = await createFolder(null, INTERNAL_GOALS_FOLDER_NAME);
  useWorkspaceStore.getState().updateNode(folderId, { hidden: true, collapsed: true });
  if (isCloudMode()) {
    void cloudRepo
      .patchCloudFolder(folderId, { hidden: true, collapsed: true })
      .catch(() => {});
  }
  return folderId;
}

export async function loadGoalDocument(
  scope: GoalScope,
  periodKey: string,
): Promise<{ doc: GoalDocument; exists: boolean }> {
  const fileName = goalStorageFileName(scope, periodKey);
  const existing = findGoalStorageFile(useWorkspaceStore.getState().nodes, fileName);
  if (!existing || existing.locked) {
    return {
      doc: createEmptyGoalDocument(scope, periodKey),
      exists: false,
    };
  }

  const raw = await getActiveRepository().readFileContent(existing.id);
  return {
    doc: parseGoalDocument(raw, scope, periodKey),
    exists: true,
  };
}

export async function saveGoalDocument(doc: GoalDocument): Promise<string> {
  const fileName = goalStorageFileName(doc.scope, doc.periodKey);
  const serialized = serializeGoalDocument({
    ...doc,
    updatedAt: Date.now(),
  });
  const nodes = useWorkspaceStore.getState().nodes;
  const existing = findGoalStorageFile(nodes, fileName);
  const cloud = isCloudMode();
  const sync = useSyncStatusStore.getState();
  const syncKey = existing?.id ?? `goal:${fileName}`;

  if (cloud && !sync.online) {
    throw new Error("Offline — connect to internet to sync goals to Google Drive.");
  }

  if (cloud) sync.markSaving(syncKey);

  try {
    if (!existing) {
      const folderId = await ensureInternalGoalsFolder();
      const fileId = await createFile(folderId, fileName, serialized);
      if (!cloud) {
        await localRepo.writeFileContent(fileId, serialized);
      } else {
        void cloudRepo.patchCloudFile(fileId, { hidden: true }).catch(() => {});
      }
      useWorkspaceStore.getState().updateNode(fileId, { hidden: true });
      if (cloud) sync.markSaved(syncKey);
      return fileId;
    }

    if (existing.locked) {
      throw new Error("This goal data entry is locked.");
    }

    await getActiveRepository().writeFileContent(existing.id, serialized);
    useWorkspaceStore.getState().updateNode(existing.id, { size: serialized.length });
    if (cloud) sync.markSaved(syncKey);
    return existing.id;
  } catch (err) {
    if (cloud) {
      sync.markFailed(
        syncKey,
        err instanceof Error ? err.message : String(err),
      );
    }
    throw err;
  }
}

export function openGoalsCalendarView(opts?: OpenGoalsOptions): void {
  useAdminViewStore.getState().close();
  closeAllSpecialViews();
  useUIStore.getState().setMobileSidebarOpen(false);
  useGoalsViewStore.getState().open(opts);
}
