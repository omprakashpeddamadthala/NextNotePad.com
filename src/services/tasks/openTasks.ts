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

/** Every open task in the workspace, grouped by note, most recently changed note first. */
export async function loadOpenTasks(): Promise<{ notes: NoteTasks[]; failed: number }> {
  const files = notesToRead();
  const notes: NoteTasks[] = [];
  let failed = 0;
  for (let i = 0; i < files.length; i += PARALLEL_READS) {
    const batch = files.slice(i, i + PARALLEL_READS);
    const texts = await Promise.allSettled(batch.map((file) => readNoteContent(file.id)));
    texts.forEach((result, j) => {
      if (result.status === "rejected") {
        failed += 1;
        return;
      }
      const tasks = findOpenTasks(result.value);
      const { id, name, path } = batch[j];
      if (tasks.length > 0) notes.push({ fileId: id, name, path, tasks });
    });
  }
  return { notes, failed };
}

/** Writes the tick into the note. Returns the new line, or null when the note changed since it was read. */
export async function saveTaskDone(fileId: string, task: TaskLine, done: boolean): Promise<string | null> {
  const result = setTaskDone(await readNoteContent(fileId), task, done);
  if (!result) return null;
  await replaceNoteText(fileId, result.content);
  return result.raw;
}
