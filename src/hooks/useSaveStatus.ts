import { useAuthStore } from "@/store/authStore";
import { isDiskFile } from "@/services/disk/diskText";
import { describeSaveState, useSyncStatusStore, type SavePhase } from "@/store/syncStatusStore";
import { useTabsStore } from "@/store/tabsStore";

/** The one save status shown on the home screen, in Settings and in the top bar. */
export function useSaveStatus(): { phase: SavePhase; label: string } {
  const cloud = useAuthStore((s) => s.status === "authenticated");
  const online = useSyncStatusStore((s) => s.online);
  const saving = useSyncStatusStore((s) => Object.keys(s.saving).length > 0);
  const failedCount = useSyncStatusStore((s) => Object.keys(s.failed).length);
  const lastSavedAt = useSyncStatusStore((s) => s.lastSavedAt);
  const unsaved = useTabsStore((s) => s.tabs.some((t) => s.dirtyTabIds[t.id]));
  const diskTab = useTabsStore((s) => {
    const tab = s.tabs.find((t) => t.id === s.activeTabId);
    if (!tab || !isDiskFile(tab.fileId)) return null;
    return s.dirtyTabIds[tab.id] ? "unsaved" : "saved";
  });
  const status = describeSaveState({ cloud, online, saving, failedCount, unsaved, lastSavedAt });
  // A note that failed to save matters more than the file being looked at.
  if (!diskTab || status.phase === "failed" || status.phase === "offline") return status;
  return diskTab === "unsaved"
    ? { phase: "unsaved", label: "Not saved yet — press Ctrl+S" }
    : { phase: "saved", label: "Saved on this computer" };
}
