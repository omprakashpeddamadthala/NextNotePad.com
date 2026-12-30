"use client";

import { useEffect, useRef } from "react";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { getActiveRepository } from "@/services/storage/activeRepository";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { hasUnsavedDiskFiles } from "@/services/disk/diskFiles";
import { isDiskFile } from "@/services/disk/diskText";
import { useAuthStore } from "@/store/authStore";
import { useLockStore } from "@/store/lockStore";
import { useSyncStatusStore } from "@/store/syncStatusStore";

const AUTO_SYNC_INTERVAL_MS = 5000;

export const FLUSH_SYNC_EVENT = "nnp:flush-sync";

function hasUnsavedNotes(): boolean {
  const { saving, failed } = useSyncStatusStore.getState();
  return (
    Object.keys(saving).length > 0 ||
    Object.keys(failed).length > 0 ||
    useTabsStore.getState().tabs.some((tab) => modelRegistry.isDirty(tab.fileId))
  );
}

export function useAutoSyncNotes(): void {
  const isSyncingRef = useRef(false);

  useEffect(() => {
    async function syncDirtyNotes() {
      if (isSyncingRef.current) return;
      if (useLockStore.getState().isLocked) return;
      isSyncingRef.current = true;

      try {
        const { tabs, dirtyTabIds, setDirty } = useTabsStore.getState();
        const { updateNode } = useWorkspaceStore.getState();
        const repo = getActiveRepository();
        const signedIn = useAuthStore.getState().status === "authenticated";
        if (signedIn && !useSyncStatusStore.getState().online) return;

        for (const tab of tabs) {
          // Files on the computer are saved only when the user asks.
          if (isDiskFile(tab.fileId)) continue;
          const model = modelRegistry.getModel(tab.fileId);
          if (!model) continue;

          const isMarkedDirty = Boolean(dirtyTabIds[tab.id]);
          const isModelDirty = modelRegistry.isDirty(tab.fileId);

          if (!isMarkedDirty && !isModelDirty) continue;

          const content = model.getValue();
          try {
            await repo.writeFileContent(tab.fileId, content);
            modelRegistry.markSaved(tab.fileId, content);
            setDirty(tab.id, false);
            updateNode(tab.fileId, { size: content.length });
          } catch (err) {
            console.warn(
              `[AutoSync] Background note sync failed for "${tab.fileId}":`,
              err,
            );
          }
        }
      } finally {
        isSyncingRef.current = false;
      }
    }

    const timerId = window.setInterval(() => {
      void syncDirtyNotes();
    }, AUTO_SYNC_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        void syncDirtyNotes();
      }
    }

    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (hasUnsavedDiskFiles() || (useAuthStore.getState().status === "authenticated" && hasUnsavedNotes())) {
        e.preventDefault();
      }
      void syncDirtyNotes();
    }

    function handleOnline() {
      useSyncStatusStore.getState().setOnline(true);
      void syncDirtyNotes();
    }
    function handleOffline() {
      useSyncStatusStore.getState().setOnline(false);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener(FLUSH_SYNC_EVENT, handleOnline);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(FLUSH_SYNC_EVENT, handleOnline);
    };
  }, []);
}
