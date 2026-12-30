import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { openFileAtLocation } from "@/services/fileOperations";
import { loadOpenTasks, saveTaskDone, type NoteTasks } from "@/services/tasks/openTasks";
import type { TaskLine } from "@/services/tasks/taskLines";
import { useUIStore } from "@/store/uiStore";

interface Progress {
  notes: NoteTasks[];
  /** Null until the reading starts. */
  total: number | null;
  read: number;
  failed: number;
}

const NOTHING_READ: Progress = { notes: [], total: null, read: 0, failed: 0 };

export function openTask(fileId: string, line: number): void {
  // Markdown notes open for reading by default, where there is no cursor to place.
  useUIStore.getState().setMarkdownEditing(fileId, true);
  openFileAtLocation(fileId, line);
}

/** Every open task in the workspace, filled in while the notes are read. */
export function useOpenTasks() {
  const [progress, setProgress] = useState<Progress>(NOTHING_READ);
  /** Lines ticked here. They stay visible so a wrong click can be undone. */
  const [ticked, setTicked] = useState<Set<string>>(new Set());

  /** Results of an older load are ignored after a refresh. */
  const latestLoad = useRef(0);

  const refresh = useCallback(() => {
    const load = ++latestLoad.current;
    const total = loadOpenTasks((result) => {
      if (load !== latestLoad.current) return;
      setProgress((prev) => ({
        ...prev,
        read: prev.read + 1,
        failed: prev.failed + (result === "failed" ? 1 : 0),
        notes:
          result && result !== "failed"
            ? [...prev.notes, result].sort((a, b) => a.order - b.order)
            : prev.notes,
      }));
    });
    setProgress({ ...NOTHING_READ, total });
    setTicked(new Set());
  }, []);

  useEffect(() => {
    // From a timer, so React's double mount in development doesn't read every note twice.
    const timer = setTimeout(refresh);
    return () => {
      clearTimeout(timer);
      latestLoad.current += 1;
    };
  }, [refresh]);

  async function toggleTask(fileId: string, task: TaskLine) {
    const key = `${fileId}:${task.line}`;
    const done = !ticked.has(key);
    try {
      const raw = await saveTaskDone(fileId, task, done);
      if (raw === null) {
        toast.info("This note changed meanwhile. The list was refreshed.");
        refresh();
        return;
      }
      setTicked((prev) => {
        const next = new Set(prev);
        if (done) next.add(key);
        else next.delete(key);
        return next;
      });
      setProgress((prev) => ({
        ...prev,
        notes: prev.notes.map((note) =>
          note.fileId === fileId
            ? { ...note, tasks: note.tasks.map((t) => (t.line === task.line ? { ...t, raw } : t)) }
            : note,
        ),
      }));
    } catch {
      toast.error("Couldn't save this task.");
    }
  }

  const { notes, total, read, failed } = progress;
  return {
    notes,
    total,
    read,
    failed,
    reading: total === null || read < total,
    isTicked: (fileId: string, task: TaskLine) => ticked.has(`${fileId}:${task.line}`),
    toggleTask,
    refresh,
  };
}
