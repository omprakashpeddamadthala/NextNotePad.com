import { useAuthStore } from "@/store/authStore";
import { describeSaveState, useSyncStatusStore } from "@/store/syncStatusStore";
import { useTabsStore } from "@/store/tabsStore";

/** The one save status shown on the home screen, in Settings and in the top bar. */
export function useSaveStatus() {
  const cloud = useAuthStore((s) => s.status === "authenticated");
  const online = useSyncStatusStore((s) => s.online);
  const saving = useSyncStatusStore((s) => Object.keys(s.saving).length > 0);
  const failedCount = useSyncStatusStore((s) => Object.keys(s.failed).length);
  const lastSavedAt = useSyncStatusStore((s) => s.lastSavedAt);
  const unsaved = useTabsStore((s) => s.tabs.some((t) => s.dirtyTabIds[t.id]));
  return describeSaveState({ cloud, online, saving, failedCount, unsaved, lastSavedAt });
}
