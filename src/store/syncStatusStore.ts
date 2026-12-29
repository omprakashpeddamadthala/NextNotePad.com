import { create } from "zustand";

type SyncPhase = "saved" | "saving" | "offline" | "failed";

interface SyncStatusState {
  failed: Record<string, string>;
  saving: Record<string, true>;
  online: boolean;
  lastSavedAt: number | null;
  markSaving: (fileId: string) => void;
  markSaved: (fileId: string) => void;
  markFailed: (fileId: string, message: string) => void;
  forget: (fileId: string) => void;
  setOnline: (online: boolean) => void;
  reset: () => void;
}

function omit<T extends Record<string, unknown>>(obj: T, key: string): T {
  if (!(key in obj)) return obj;
  const next = { ...obj };
  delete next[key];
  return next;
}

export const useSyncStatusStore = create<SyncStatusState>((set) => ({
  failed: {},
  saving: {},
  online: typeof navigator === "undefined" ? true : navigator.onLine,
  lastSavedAt: null,
  markSaving: (fileId) =>
    set((s) => ({ saving: { ...s.saving, [fileId]: true } })),
  markSaved: (fileId) =>
    set((s) => ({
      saving: omit(s.saving, fileId),
      failed: omit(s.failed, fileId),
      lastSavedAt: Date.now(),
    })),
  markFailed: (fileId, message) =>
    set((s) => ({
      saving: omit(s.saving, fileId),
      failed: { ...s.failed, [fileId]: message },
    })),
  forget: (fileId) =>
    set((s) => ({
      saving: omit(s.saving, fileId),
      failed: omit(s.failed, fileId),
    })),
  setOnline: (online) => set({ online }),
  reset: () => set({ failed: {}, saving: {}, lastSavedAt: null }),
}));

/** Every note save goes through here, so the status shown is never a guess. */
export async function trackSave(fileId: string, save: () => Promise<void>): Promise<void> {
  const sync = useSyncStatusStore.getState();
  sync.markSaving(fileId);
  try {
    await save();
    sync.markSaved(fileId);
  } catch (err) {
    sync.markFailed(fileId, err instanceof Error ? err.message : String(err));
    throw err;
  }
}

interface SaveState {
  cloud: boolean;
  online: boolean;
  saving: boolean;
  failedCount: number;
  unsaved: boolean;
  lastSavedAt: number | null;
}

export type SavePhase = "offline" | "failed" | "saving" | "unsaved" | "saved";

export function describeSaveState(s: SaveState): { phase: SavePhase; label: string } {
  if (s.cloud && !s.online) {
    const atRisk = s.unsaved || s.saving || s.failedCount > 0;
    return { phase: "offline", label: atRisk ? "Offline — keep this page open" : "Offline" };
  }
  if (s.failedCount > 0) {
    return { phase: "failed", label: `${s.failedCount} file${s.failedCount === 1 ? "" : "s"} not saved` };
  }
  // Saving in the browser takes milliseconds; showing it would only flicker.
  if (s.cloud && s.saving) return { phase: "saving", label: "Saving to Google Drive…" };
  if (s.unsaved) return { phase: "unsaved", label: "Unsaved changes" };
  const place = s.cloud ? "to Google Drive" : "in this browser";
  if (s.lastSavedAt === null) return { phase: "saved", label: `Notes save ${place}` };
  const time = new Date(s.lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return { phase: "saved", label: `Saved ${place} at ${time}` };
}

export function selectSyncPhase(
  s: Pick<SyncStatusState, "failed" | "saving" | "online">,
): SyncPhase {
  if (!s.online) return "offline";
  if (Object.keys(s.saving).length > 0) return "saving";
  if (Object.keys(s.failed).length > 0) return "failed";
  return "saved";
}
