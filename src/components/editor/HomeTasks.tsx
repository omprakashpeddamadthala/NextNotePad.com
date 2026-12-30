"use client";

import { ArrowRight, CalendarDays, ClipboardCopy, ListTodo } from "lucide-react";
import { toast } from "sonner";
import { CheckRow } from "@/components/goals/CheckRow";
import { Button } from "@/components/ui/button";
import { SkeletonText } from "@/components/ui/skeleton";
import { openTask, useOpenTasks } from "@/hooks/useOpenTasks";
import { copyStandupSummary, listDailyNotes, openTodayDailyNote } from "@/services/dailyNotes";
import { formatDateKey } from "@/services/goals/goalModel";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import { useWorkspaceStore } from "@/store/workspaceStore";

const MAX_TASKS = 8;

/** Today at a glance: the daily log and the first open tasks from all notes. */
export function HomeTasks() {
  const { notes, reading, failed, isTicked, toggleTask, refresh } = useOpenTasks();
  const today = formatDateKey(new Date());
  const hasLog = useWorkspaceStore((s) => listDailyNotes(s.nodes).some((note) => note.name.startsWith(today)));

  const tasks = notes.flatMap((note) => note.tasks.map((task) => ({ note, task })));
  const more = tasks.length - MAX_TASKS;

  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          <ListTodo className="size-3.5" />
          Today
        </h2>
        <span className="text-[11px] text-muted-foreground">
          {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
        </span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-raised">
        <div className="flex flex-wrap items-center gap-2 border-b border-border/50 px-4 py-3">
          <Button
            type="button"
            size="sm"
            onClick={() => void openTodayDailyNote().catch(() => toast.error("Couldn't open today's daily note."))}
          >
            <CalendarDays className="size-3.5" />
            {hasLog ? "Open today's log" : "Start today's log"}
          </Button>
          {hasLog && (
            <Button type="button" size="sm" variant="ghost" onClick={() => void copyStandupSummary()}>
              <ClipboardCopy className="size-3.5" /> Copy standup
            </Button>
          )}
        </div>
        <div className="px-3 py-2">
          {tasks.length > 0 ? (
            <ul>
              {tasks.slice(0, MAX_TASKS).map(({ note, task }) => (
                <CheckRow
                  key={`${note.fileId}:${task.line}`}
                  done={isTicked(note.fileId, task)}
                  text={task.text}
                  detail={note.name}
                  onToggle={() => void toggleTask(note.fileId, task)}
                  onOpen={() => openTask(note.fileId, task.line)}
                />
              ))}
            </ul>
          ) : reading ? (
            <SkeletonText lines={3} className="p-2" />
          ) : failed === 0 ? (
            <p className="px-1 py-2 text-xs text-muted-foreground">
              No open tasks. Write <code className="font-mono">- [ ] something to do</code> in any note and it appears
              here.
            </p>
          ) : null}
          {failed > 0 && !reading && (
            <p role="alert" className="flex flex-wrap items-center gap-2 px-1 py-2 text-xs text-destructive">
              {failed} note{failed === 1 ? "" : "s"} couldn&apos;t be read.
              <button type="button" onClick={refresh} className="cursor-pointer font-semibold underline underline-offset-2">
                Try again
              </button>
            </p>
          )}
          {more > 0 && (
            <button
              type="button"
              onClick={() => openGoalsCalendarView({ tasks: true })}
              className="mt-1 flex cursor-pointer items-center gap-1 rounded-md px-1 py-1.5 text-xs font-medium text-primary hover:underline"
            >
              Show {more} more <ArrowRight className="size-3" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
