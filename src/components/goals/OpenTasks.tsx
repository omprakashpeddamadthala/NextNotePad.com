"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardCopy, FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SkeletonText } from "@/components/ui/skeleton";
import { openTask, useOpenTasks } from "@/hooks/useOpenTasks";
import { copyStandupSummary } from "@/services/dailyNotes";
import { getISOWeekInfo, type GoalDocument } from "@/services/goals/goalModel";
import { loadGoalDocument, saveGoalDocument } from "@/services/goals/goalNotesService";
import { CheckRow } from "./CheckRow";

/** Every "- [ ]" line from the user's notes, with this week's goals above them. */
export function OpenTasks() {
  const { notes, total, read, failed, reading, isTicked, toggleTask, refresh: refreshTasks } = useOpenTasks();
  const [goals, setGoals] = useState<GoalDocument | "failed" | null>(null);

  const loadGoals = useCallback(() => {
    loadGoalDocument("weekly", getISOWeekInfo(new Date()).weekKey).then(
      ({ doc }) => setGoals(doc),
      () => setGoals("failed"),
    );
  }, []);
  useEffect(loadGoals, [loadGoals]);

  function refresh() {
    refreshTasks();
    loadGoals();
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
                done={isTicked(note.fileId, task)}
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
