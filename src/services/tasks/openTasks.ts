import { mapConcurrent } from "@/lib/utils/mapConcurrent";
import { collectSubtree, isInternalGoalsNode } from "@/lib/utils/treeUtils";
import { readNoteContent } from "@/services/copyNote";
import { listDailyNotes } from "@/services/dailyNotes";
import { carriedForward } from "@/services/dailyLog/dailyLogText";
import { formatDateKey } from "@/services/goals/goalModel";
import { replaceNoteText } from "@/services/replaceNoteText";
import { findRootFolder } from "@/services/rootFolder";
import { SNIPPETS_FOLDER } from "@/services/snippets/snippets";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode } from "@/types/file";
import { findOpenTasks, setTaskDone, type TaskLine } from "./taskLines";

export interface NoteTasks {
  fileId: string;
  name: string;
  path: string;
  tasks: TaskLine[];
  /** Position in the list: the most recently changed note first. */
  order: number;
}

/** Notes read at the same time; more would slow down Google Drive answers. */
const PARALLEL_READS = 8;

function notesToRead(): FileNode[] {
  const { nodes } = useWorkspaceStore.getState();
  const dailyNotes = listDailyNotes(nodes);
  const carried = carriedForward(dailyNotes.map((n) => n.name), formatDateKey(new Date()));
  const snippets = findRootFolder(nodes, SNIPPETS_FOLDER);
  const skip = new Set([
    ...dailyNotes.filter((n) => carried.has(n.name)).map((n) => n.id),
    ...(snippets ? collectSubtree(nodes, snippets.id).map((n) => n.id) : []),
  ]);
  return Object.values(nodes)
    .filter(
      (n): n is FileNode =>
        n.type === "file" && !n.deleted && !n.locked && !skip.has(n.id) && !isInternalGoalsNode(nodes, n),
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Reads every note and reports each one as soon as it is read: its open tasks,
 * null when it has none, or "failed". Returns how many notes there are to read.
 */
export function loadOpenTasks(onRead: (result: NoteTasks | null | "failed") => void): number {
  const files = notesToRead();
  void mapConcurrent(files, PARALLEL_READS, async ({ id, name, path }, order) => {
    let result: NoteTasks | null | "failed" = null;
    try {
      const tasks = findOpenTasks(await readNoteContent(id));
      if (tasks.length > 0) result = { fileId: id, name, path, tasks, order };
    } catch {
      result = "failed";
    }
    onRead(result);
  });
  return files.length;
}

/** Writes the tick into the note. Returns the new line, or null when the note changed since it was read. */
export async function saveTaskDone(fileId: string, task: TaskLine, done: boolean): Promise<string | null> {
  const result = setTaskDone(await readNoteContent(fileId), task, done);
  if (!result) return null;
  await replaceNoteText(fileId, result.content);
  return result.raw;
}
