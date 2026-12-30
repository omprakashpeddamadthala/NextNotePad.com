import { toast } from "sonner";
import type { NodeMap } from "@/lib/utils/treeUtils";
import { copyText, readNoteContent } from "@/services/copyNote";
import { createFile, openFileAtLocation } from "@/services/fileOperations";
import { createDailyLog, firstEmptyTaskLine, parseDailyNoteName, standupSummary } from "@/services/dailyLog/dailyLogText";
import { formatDateKey } from "@/services/goals/goalModel";
import { ensureRootFolder, findRootFolder } from "@/services/rootFolder";
import { closeAllSpecialViews } from "@/services/specialViews";
import { isCloudMode } from "@/services/storage/activeRepository";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useTabsStore } from "@/store/tabsStore";
import { useUIStore } from "@/store/uiStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode } from "@/types/file";

const DAILY_NOTES_FOLDER_NAME = "Daily Notes";

export function listDailyNotes(nodes: NodeMap): FileNode[] {
  const folder = findRootFolder(nodes, DAILY_NOTES_FOLDER_NAME);
  if (!folder) return [];
  return Object.values(nodes)
    .filter((n): n is FileNode => n.type === "file" && !n.deleted && n.parentId === folder.id)
    .filter((n) => parseDailyNoteName(n.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Today's note, and the text of the latest unlocked one before it. */
async function readRecentLogs(): Promise<{ today: FileNode | undefined; previous: string | null }> {
  const date = formatDateKey(new Date());
  const notes = listDailyNotes(useWorkspaceStore.getState().nodes);
  const today = notes.find((n) => parseDailyNoteName(n.name)?.date === date);
  const before = notes.filter((n) => !n.locked && n.name.slice(0, 10) < date).at(-1);
  return { today, previous: before ? await readNoteContent(before.id) : null };
}

/** Opens today's note. A new one starts with the open tasks of the previous note. */
export async function openTodayDailyNote(): Promise<void> {
  const date = formatDateKey(new Date());
  const existing = listDailyNotes(useWorkspaceStore.getState().nodes).find(
    (n) => parseDailyNoteName(n.name)?.date === date,
  );
  if (existing) {
    useUIStore.getState().setMarkdownEditing(existing.id, true);
    closeAllSpecialViews();
    useTabsStore.getState().openTab(existing.id);
    useRecentFilesStore.getState().addRecent(existing.id);
    return;
  }

  // Google Drive can take several seconds, and without a sign of life people click again.
  const progress = isCloudMode() ? toast.loading("Creating today's log…", { id: "daily-log" }) : undefined;
  try {
    const { previous } = await readRecentLogs();
    const content = createDailyLog(date, previous);
    const folderId = await ensureRootFolder(DAILY_NOTES_FOLDER_NAME);
    const fileId = await createFile(folderId, `${date}.md`, content);
    useUIStore.getState().setMarkdownEditing(fileId, true);
    openFileAtLocation(fileId, firstEmptyTaskLine(content), "- [ ] ".length + 1);
  } finally {
    if (progress) toast.dismiss(progress);
  }
}

export async function copyStandupSummary(): Promise<void> {
  try {
    const { today, previous } = await readRecentLogs();
    if (!today || today.locked) {
      toast.info(today ? "Unlock today's daily note first." : "Open today's daily note first.");
      return;
    }
    const summary = standupSummary(await readNoteContent(today.id), previous);
    if (summary === null) toast.info("Today's note has no Done or Next section to summarize.");
    else await copyText(summary, "Standup summary copied");
  } catch {
    toast.error("Couldn't read your daily notes.");
  }
}
