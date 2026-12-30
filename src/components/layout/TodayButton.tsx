"use client";

import { CalendarDays, ChevronDown, ClipboardCopy, ListTodo, Target } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { copyStandupSummary, openTodayDailyNote } from "@/services/dailyNotes";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import { useGoalsViewStore } from "@/store/goalsViewStore";

const PART =
  "flex h-full cursor-pointer items-center transition-colors duration-150 outline-none hover:bg-primary/10 hover:text-primary focus-visible:ring-1 focus-visible:ring-ring/40";

/** Opens today's log. The arrow holds what belongs to it: tasks, goals and the standup summary. */
export function TodayButton() {
  const goalsViewOpen = useGoalsViewStore((s) => s.isOpen);
  return (
    <div
      className={cn(
        "flex h-7.5 items-stretch overflow-hidden rounded-lg border text-xs font-medium shadow-raised",
        goalsViewOpen ? "border-primary/30 bg-primary/12 text-primary" : "border-border/70 bg-background/70 text-foreground",
      )}
    >
      <button
        type="button"
        title="Open today's daily log"
        onClick={() => void openTodayDailyNote().catch(() => toast.error("Couldn't open today's daily note."))}
        className={cn(PART, "gap-1.5 pr-1.5 pl-2.5")}
      >
        <CalendarDays className="size-3.5" />
        Today
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Tasks, goals and standup" title="Tasks, goals and standup" className={cn(PART, "px-1")}>
          <ChevronDown className="size-3.5 opacity-70" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => openGoalsCalendarView({ tasks: true })}>
            <ListTodo /> Open Tasks
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openGoalsCalendarView()}>
            <Target /> Calendar &amp; Goals
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copyStandupSummary()}>
            <ClipboardCopy /> Copy Standup Summary
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
