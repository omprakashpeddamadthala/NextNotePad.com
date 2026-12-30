"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Circle, ClipboardCopy, FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SkeletonText } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { copyStandupSummary } from "@/services/dailyNotes";
import { openFileAtLocation } from "@/services/fileOperations";
import { getISOWeekInfo, type GoalDocument } from "@/services/goals/goalModel";
import { loadGoalDocument, saveGoalDocument } from "@/services/goals/goalNotesService";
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

function CheckRow({
  done,
  text,
  onToggle,
  onOpen,
}: {
  done: boolean;
  text: string;
  onToggle: () => void;
  onOpen?: () => void;
}) {
  const label = cn("min-w-0 flex-1 text-left text-sm leading-snug", done && "text-muted-foreground line-through");
  return (
    <li className="flex items-start gap-1 rounded-lg px-1 transition-colors hover:bg-accent/50">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={text}
        onClick={onToggle}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {done ? <CheckCircle2 className="size-4.5 text-emerald-500" /> : <Circle className="size-4.5" />}
      </button>
      {onOpen ? (
        <button type="button" onClick={onOpen} title="Open in note" className={cn(label, "cursor-pointer py-1.5 hover:underline")}>
          {text}
        </button>
      ) : (
        <span className={cn(label, "py-1.5")}>{text}</span>
      )}
    </li>
  );
}

/** Every "- [ ]" line from the user's notes, with this week's goals above them. */
export function OpenTasks() {
  const [progress, setProgress] = useState<Progress>(NOTHING_READ);
  const [goals, setGoals] = useState<GoalDocument | "failed" | null>(null);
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
    loadGoalDocument("weekly", getISOWeekInfo(new Date()).weekKey).then(
      ({ doc }) => load === latestLoad.current && setGoals(doc),
      () => load === latestLoad.current && setGoals("failed"),
    );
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

  async function toggleGoal(id: string) {
    if (!goals || goals === "failed") return;
    const next = {
      ...goals,
      goals: goals.goals.map((goal) => (goal.id === id ? { ...goal, done: !goal.done } : goal)),
    };
    setGoals(next);
    try {
      await saveGoalDocument(next);
    } catch (err) {
      setGoals(goals);
      toast.error(err instanceof Error ? err.message : "Couldn't save this goal.");
    }
  }

  function openTask(fileId: string, line: number) {
    // Markdown notes open for reading by default, where there is no cursor to place.
    useUIStore.getState().setMarkdownEditing(fileId, true);
    openFileAtLocation(fileId, line);
  }

  const { notes, total, read, failed } = progress;
  const reading = total === null || read < total;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Every line that starts with <code className="rounded bg-muted px-1 font-mono text-xs">- [ ]</code> in your
          notes.
        </p>
        <div className="flex gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={() => void copyStandupSummary()}>
            <ClipboardCopy className="size-3.5" /> Copy standup summary
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={refresh} aria-label="Refresh tasks">
            <RefreshCw className="size-3.5" />
          </Button>
        </div>
      </div>

      {goals === "failed" ? (
        <p className="text-xs text-amber-700 dark:text-amber-400">This week&apos;s goals couldn&apos;t be loaded.</p>
      ) : (
        goals &&
        goals.goals.length > 0 && (
          <section className="rounded-2xl border border-border/70 bg-card p-4 shadow-raised">
            <h2 className="mb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              This week&apos;s goals
            </h2>
            <ul>
              {goals.goals.map((goal) => (
                <CheckRow key={goal.id} done={goal.done} text={goal.text} onToggle={() => void toggleGoal(goal.id)} />
              ))}
            </ul>
          </section>
        )
      )}

      {reading && total !== null && (
        <p className="text-xs text-muted-foreground tabular-nums">
          Read {read} of {total} notes…
        </p>
      )}

      {failed > 0 && !reading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive"
        >
          <span>
            {failed} of {total} note{total === 1 ? "" : "s"} couldn&apos;t be read, so some tasks may be missing. Check
            your connection.
          </span>
          <Button type="button" size="sm" variant="outline" onClick={refresh}>
            Try again
          </Button>
        </div>
      )}

      {notes.map((note) => (
        <section key={note.fileId} className="rounded-2xl border border-border/70 bg-card p-4 shadow-raised">
          <h2 className="mb-1 flex min-w-0 items-center gap-1.5 text-xs font-semibold" title={note.path}>
            <FileText className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{note.name}</span>
          </h2>
          <ul>
            {note.tasks.map((task) => (
              <CheckRow
                key={task.line}
                done={ticked.has(`${note.fileId}:${task.line}`)}
                text={task.text}
                onToggle={() => void toggleTask(note.fileId, task)}
                onOpen={() => openTask(note.fileId, task.line)}
              />
            ))}
          </ul>
        </section>
      ))}

      {notes.length === 0 && reading && <SkeletonText lines={6} />}
      {notes.length === 0 && !reading && failed === 0 && (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No open tasks. Write <code className="font-mono text-xs">- [ ] something to do</code> in any note and it
          appears here.
        </p>
      )}
    </div>
  );
}
