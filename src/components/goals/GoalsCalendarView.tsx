"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  Circle,
  Cloud,
  CloudOff,
  FileText,
  Flame,
  HardDrive,
  ListTodo,
  Loader2,
  Pencil,
  Plus,
  Tag,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoalMonthCalendar } from "./GoalMonthCalendar";
import { OpenTasks } from "./OpenTasks";
import { useGoalsViewStore } from "@/store/goalsViewStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useAuthStore } from "@/store/authStore";
import { useSyncStatusStore, selectSyncPhase } from "@/store/syncStatusStore";
import { generateId } from "@/lib/id";
import { openTodayDailyNote } from "@/services/dailyNotes";
import {
  createEmptyGoalDocument,
  formatMonthLabel,
  formatWeekLabel,
  goalProgressStats,
  type GoalDocument,
  type GoalItem,
  type GoalPriority,
  type GoalScope,
} from "@/services/goals/goalModel";
import {
  listSavedGoalPeriods,
  loadGoalDocument,
  saveGoalDocument,
} from "@/services/goals/goalNotesService";
import { cn } from "@/lib/utils";

const SCOPE_OPTIONS: {
  id: GoalScope;
  label: string;
  eyebrow: string;
  placeholder: string;
}[] = [
  {
    id: "monthly",
    label: "Monthly Goal",
    eyebrow: "MONTHLY",
    placeholder: "Add a monthly goal… (tip: !high, !low, #tag)",
  },
  {
    id: "weekly",
    label: "Weekly Goal",
    eyebrow: "WEEKLY",
    placeholder: "Add a weekly goal… (tip: !high, !low, #sprint)",
  },
];

const PRIORITY_STYLES: Record<GoalPriority, string> = {
  high: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/15",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/15",
  low: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15",
};

const NEXT_PRIORITY: Record<GoalPriority, GoalPriority> = {
  high: "medium",
  medium: "low",
  low: "high",
};

function parseQuickGoalInput(
  raw: string,
  fallbackPriority: GoalPriority,
): { text: string; priority: GoalPriority; tag?: string } {
  let text = raw.trim();
  let priority = fallbackPriority;
  let tag: string | undefined;

  const prioMatch = /(?:^|\s)!(high|med|medium|low)(?=\s|$)/i.exec(text);
  if (prioMatch) {
    const token = prioMatch[1].toLowerCase();
    priority = token === "med" ? "medium" : (token as GoalPriority);
    text = text.replace(prioMatch[0], " ").trim();
  }

  const tagMatch = /(?:^|\s)#([a-zA-Z0-9_-]{1,20})(?=\s|$)/.exec(text);
  if (tagMatch) {
    tag = tagMatch[1];
    text = text.replace(tagMatch[0], " ").trim();
  }

  return { text: text.replace(/\s+/g, " "), priority, tag };
}

export function GoalsCalendarView() {
  const scope = useGoalsViewStore((s) => s.scope);
  const selectedMonth = useGoalsViewStore((s) => s.selectedMonth);
  const selectedWeek = useGoalsViewStore((s) => s.selectedWeek);
  const selectedDate = useGoalsViewStore((s) => s.selectedDate);
  const setScope = useGoalsViewStore((s) => s.setScope);
  const tasksOpen = useGoalsViewStore((s) => s.tasksOpen);
  const openTasks = useGoalsViewStore((s) => s.openTasks);
  const setSelectedMonth = useGoalsViewStore((s) => s.setSelectedMonth);
  const setSelectedWeek = useGoalsViewStore((s) => s.setSelectedWeek);
  const setSelectedDate = useGoalsViewStore((s) => s.setSelectedDate);
  const jumpToToday = useGoalsViewStore((s) => s.jumpToToday);
  const closeGoalsView = useGoalsViewStore((s) => s.close);

  const nodes = useWorkspaceStore((s) => s.nodes);
  const authStatus = useAuthStore((s) => s.status);
  const syncPhase = useSyncStatusStore(selectSyncPhase);
  const isCloud = authStatus === "authenticated";

  const periodKey = scope === "monthly" ? selectedMonth : selectedWeek;

  const savedPeriods = useMemo(() => listSavedGoalPeriods(nodes), [nodes]);

  const weeksWithGoals = useMemo(() => {
    const set = new Set<string>();
    for (const entry of savedPeriods) {
      if (entry.descriptor.scope === "weekly") {
        set.add(entry.descriptor.periodKey);
      }
    }
    return set;
  }, [savedPeriods]);

  const datesWithDailyNotes = useMemo(() => {
    const set = new Set<string>();
    const dailyFolder = Object.values(nodes).find(
      (n) =>
        !n.deleted &&
        n.type === "folder" &&
        n.parentId === null &&
        n.name === "Daily Notes",
    );
    if (!dailyFolder) return set;
    for (const node of Object.values(nodes)) {
      if (
        !node.deleted &&
        node.type === "file" &&
        node.parentId === dailyFolder.id
      ) {
        const match = /^(\d{4}-\d{2}-\d{2})\.(txt|md)$/i.exec(node.name);
        if (match) set.add(match[1]);
      }
    }
    return set;
  }, [nodes]);

  const [doc, setDoc] = useState<GoalDocument>(() =>
    createEmptyGoalDocument(scope, periodKey),
  );
  const [loading, setLoading] = useState(false);
  const [saveState, setSaveState] = useState<
    "idle" | "unsaved" | "saving" | "saved" | "error"
  >("idle");
  const [newGoalText, setNewGoalText] = useState("");
  const [newGoalPriority, setNewGoalPriority] = useState<GoalPriority>("medium");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "done">("all");
  const [filterPriority, setFilterPriority] = useState<"all" | GoalPriority>("all");
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editingGoalText, setEditingGoalText] = useState("");

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDocRef = useRef<GoalDocument | null>(null);

  const flushPendingSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingDocRef.current;
    if (!pending) return;
    pendingDocRef.current = null;
    setSaveState("saving");
    try {
      await saveGoalDocument(pending);
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      toast.error(
        err instanceof Error ? err.message : "Couldn't save goals.",
      );
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingDocRef.current) {
      const pending = pendingDocRef.current;
      pendingDocRef.current = null;
      void saveGoalDocument(pending).catch(() => {});
    }

    Promise.resolve().then(() => {
      if (!cancelled) {
        setLoading(true);
        setEditingGoalId(null);
        setSaveState("idle");
      }
    });

    void loadGoalDocument(scope, periodKey)
      .then(({ doc: loaded, exists }) => {
        if (cancelled) return;
        setDoc(loaded);
        setSaveState(exists ? "saved" : "idle");
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDoc(createEmptyGoalDocument(scope, periodKey));
        setSaveState("idle");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // tasksOpen: goals can also be ticked in the task list, so read them again after it.
  }, [scope, periodKey, tasksOpen]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        void flushPendingSave();
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (pendingDocRef.current) {
        const pending = pendingDocRef.current;
        pendingDocRef.current = null;
        void saveGoalDocument(pending).catch(() => {});
      }
    };
  }, [flushPendingSave]);

  function scheduleSave(nextDoc: GoalDocument) {
    pendingDocRef.current = nextDoc;
    setSaveState("unsaved");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void flushPendingSave();
    }, 300);
  }

  function applyDocUpdate(updater: (prev: GoalDocument) => GoalDocument) {
    setDoc((prev) => {
      const next = updater(prev);
      scheduleSave(next);
      return next;
    });
  }

  function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseQuickGoalInput(newGoalText, newGoalPriority);
    if (!parsed.text) return;
    const item: GoalItem = {
      id: generateId(),
      text: parsed.text,
      done: false,
      priority: parsed.priority,
      ...(parsed.tag ? { tag: parsed.tag } : {}),
    };
    applyDocUpdate((prev) => ({
      ...prev,
      goals: [...prev.goals, item],
    }));
    setNewGoalText("");
  }

  function handleToggleGoal(id: string) {
    applyDocUpdate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, done: !g.done } : g,
      ),
    }));
  }

  function handleCyclePriority(id: string) {
    applyDocUpdate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, priority: NEXT_PRIORITY[g.priority] } : g,
      ),
    }));
  }

  function handleMoveGoal(id: string, delta: -1 | 1) {
    applyDocUpdate((prev) => {
      const index = prev.goals.findIndex((g) => g.id === id);
      const target = index + delta;
      if (index === -1 || target < 0 || target >= prev.goals.length) return prev;
      const nextGoals = [...prev.goals];
      const [item] = nextGoals.splice(index, 1);
      nextGoals.splice(target, 0, item);
      return { ...prev, goals: nextGoals };
    });
  }

  function handleDeleteGoal(id: string) {
    applyDocUpdate((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  }

  function startEditGoal(item: GoalItem) {
    setEditingGoalId(item.id);
    setEditingGoalText(item.text);
  }

  function commitEditGoal(id: string) {
    const trimmed = editingGoalText.trim();
    setEditingGoalId(null);
    if (!trimmed) return;
    applyDocUpdate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, text: trimmed } : g,
      ),
    }));
  }

  const stats = useMemo(() => goalProgressStats(doc.goals), [doc.goals]);

  const visibleGoals = useMemo(() => {
    return doc.goals.filter((g) => {
      if (filterStatus === "active" && g.done) return false;
      if (filterStatus === "done" && !g.done) return false;
      if (filterPriority !== "all" && g.priority !== filterPriority) return false;
      return true;
    });
  }, [doc.goals, filterStatus, filterPriority]);

  const activeScopeMeta = SCOPE_OPTIONS.find((s) => s.id === scope)!;
  const periodLabel =
    scope === "monthly"
      ? formatMonthLabel(selectedMonth)
      : formatWeekLabel(selectedWeek);

  const isSavingNow = saveState === "saving" || syncPhase === "saving";

  return (
    <div className="socratix-bg flex h-full w-full flex-col overflow-hidden bg-background select-text">
      {/* Header */}
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-[var(--np-toolbar-bg)] px-3.5 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20">
            <Target className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-heading truncate text-sm font-semibold tracking-tight text-foreground sm:text-[15px]">
                Calendar &amp; Goals
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  saveState === "error" || syncPhase === "failed"
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : isCloud && syncPhase === "offline"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      : isCloud
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-border/70 bg-muted/60 text-muted-foreground",
                )}
              >
                {isSavingNow ? (
                  <>
                    <Loader2 className="size-3 animate-spin" />
                    <span>{isCloud ? "Saving to Drive…" : "Saving…"}</span>
                  </>
                ) : isCloud ? (
                  syncPhase === "offline" ? (
                    <>
                      <CloudOff className="size-3" />
                      <span>Offline</span>
                    </>
                  ) : saveState === "error" || syncPhase === "failed" ? (
                    <>
                      <CloudOff className="size-3" />
                      <span>Sync failed</span>
                    </>
                  ) : (
                    <>
                      <Cloud className="size-3" />
                      <span>
                        {saveState === "unsaved" ? "Syncing Drive…" : "Saved to Drive"}
                      </span>
                    </>
                  )
                ) : (
                  <>
                    <HardDrive className="size-3" />
                    <span>
                      {saveState === "unsaved" ? "Saving locally…" : "Saved locally"}
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            role="tablist"
            aria-label="Goal scope"
            className="flex items-center rounded-xl border border-border/70 bg-background/80 p-0.5"
          >
            {SCOPE_OPTIONS.map((opt) => {
              const active = !tasksOpen && scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(opt.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-all cursor-pointer sm:px-3",
                    active
                      ? "bg-primary text-primary-foreground shadow-key"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.id === "monthly" ? (
                    <CalendarCheck2 className="hidden size-3.5 sm:block" />
                  ) : (
                    <CalendarRange className="hidden size-3.5 sm:block" />
                  )}
                  <span>{opt.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={tasksOpen}
              // Save first, so the task list shows the goals as they are now.
              onClick={() => void flushPendingSave().then(openTasks)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-all cursor-pointer sm:px-3",
                tasksOpen
                  ? "bg-primary text-primary-foreground shadow-key"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ListTodo className="hidden size-3.5 sm:block" />
              <span>Open Tasks</span>
            </button>
          </div>

          <Button
            size="sm"
            variant="ghost"
            className="hidden h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground sm:inline-flex cursor-pointer"
            onClick={() =>
              void openTodayDailyNote().catch(() =>
                toast.error("Couldn't open today's daily note."),
              )
            }
          >
            <FileText className="size-3.5" />
            <span>Daily Note</span>
          </Button>

          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => {
              void flushPendingSave();
              closeGoalsView();
            }}
            aria-label="Close Calendar & Goals"
            title="Close Calendar & Goals"
          >
            <X className="size-4" />
          </Button>
        </div>
      </header>

      {/* Two-Column Workspace: Calendar Beside Goal */}
      <div className="np-scrollbar min-h-0 flex-1 overflow-y-auto">
        {tasksOpen ? (
          <OpenTasks />
        ) : (
        <div className="grid w-full grid-cols-1 gap-5 p-4 sm:p-6 md:grid-cols-12">
          {/* Left Column: Calendar with Week Numbers + Saved Periods */}
          <aside className="space-y-4 md:col-span-5 lg:col-span-4">
            <GoalMonthCalendar
              scope={scope}
              monthKey={selectedMonth}
              selectedWeek={selectedWeek}
              selectedDate={selectedDate}
              weeksWithGoals={weeksWithGoals}
              datesWithDailyNotes={datesWithDailyNotes}
              onChangeMonth={(nextMonth) => setSelectedMonth(nextMonth)}
              onSelectWeek={(weekKey) => {
                setSelectedWeek(weekKey);
                setScope("weekly");
              }}
              onSelectDate={(dateKey) => setSelectedDate(dateKey)}
              onSelectToday={() => jumpToToday()}
            />

            <div className="rounded-2xl border border-border/70 bg-card/75 p-3.5 shadow-raised">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Saved Goal Periods
                </h2>
                <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                  {savedPeriods.length}
                </span>
              </div>

              {savedPeriods.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border/70 px-3 py-4 text-center text-xs text-muted-foreground">
                  Add a monthly or weekly goal on the right — changes auto-save
                  {isCloud ? " to Google Drive." : " in your workspace."}
                </p>
              ) : (
                <ul className="np-scrollbar max-h-60 space-y-1 overflow-y-auto pr-1">
                  {savedPeriods.map(({ file, descriptor }) => {
                    const isCurrent =
                      descriptor.scope === scope &&
                      descriptor.periodKey === periodKey;
                    return (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (descriptor.scope === "monthly") {
                              setSelectedMonth(descriptor.periodKey);
                              setScope("monthly");
                            } else {
                              setSelectedWeek(descriptor.periodKey);
                              setScope("weekly");
                            }
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                            isCurrent
                              ? "bg-primary/12 text-primary font-semibold ring-1 ring-primary/25"
                              : "text-foreground hover:bg-accent/60",
                          )}
                        >
                          <span className="min-w-0 truncate">
                            {descriptor.label}
                          </span>
                          <span className="shrink-0 rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium capitalize text-muted-foreground">
                            {descriptor.scope}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Right Column: Pure Goal Workspace */}
          <section className="space-y-4 md:col-span-7 lg:col-span-8">
            {/* Hero Header & Progress */}
            <div className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-raised sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
                      {activeScopeMeta.eyebrow}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {periodLabel}
                    </span>
                  </div>
                  <Input
                    value={doc.title}
                    onChange={(e) =>
                      applyDocUpdate((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    onBlur={() => void flushPendingSave()}
                    aria-label="Goal title"
                    disabled={loading}
                    className="h-9 border-transparent bg-transparent px-1.5 text-lg font-bold tracking-tight shadow-none hover:border-border/60 focus-visible:border-primary/50 sm:text-xl"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {stats.highPending > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                      <Flame className="size-3.5" />
                      {stats.highPending} High Priority
                    </span>
                  )}
                  <div className="rounded-xl border border-border/60 bg-background/80 px-3 py-1.5 text-right">
                    <div className="font-mono text-base font-bold leading-none text-primary tabular-nums">
                      {stats.percent}%
                    </div>
                    <div className="mt-0.5 text-[10px] text-muted-foreground">
                      {stats.done}/{stats.total} done
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-300"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
            </div>

            {/* Goal Composer & Checklist Card */}
            <div className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-raised sm:p-5">
              <form
                onSubmit={handleAddGoal}
                className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <Input
                  value={newGoalText}
                  onChange={(e) => setNewGoalText(e.target.value)}
                  placeholder={activeScopeMeta.placeholder}
                  disabled={loading}
                  className="h-10 flex-1 rounded-xl text-sm"
                />
                <div className="flex items-center gap-2">
                  <div
                    role="group"
                    aria-label="Priority"
                    className="flex items-center rounded-xl border border-border/70 bg-background/80 p-0.5"
                  >
                    {(["high", "medium", "low"] as const).map((prio) => (
                      <button
                        key={prio}
                        type="button"
                        onClick={() => setNewGoalPriority(prio)}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer",
                          newGoalPriority === prio
                            ? PRIORITY_STYLES[prio]
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {prio}
                      </button>
                    ))}
                  </div>
                  <Button
                    type="submit"
                    disabled={loading || !newGoalText.trim()}
                    className="h-10 gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Add Goal
                  </Button>
                </div>
              </form>

              {/* Filter & Priority Toolbar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "active", "done"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFilterStatus(status)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
                        filterStatus === status
                          ? "bg-primary/12 text-primary"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      {status === "done" ? "Completed" : status}
                    </button>
                  ))}
                  <span className="mx-1 h-4 w-px bg-border/60" />
                  <select
                    aria-label="Filter by priority"
                    value={filterPriority}
                    onChange={(e) =>
                      setFilterPriority(e.target.value as "all" | GoalPriority)
                    }
                    className="h-7 rounded-lg border border-border/70 bg-background px-2 text-xs text-muted-foreground outline-none focus:border-primary"
                  >
                    <option value="all">All priorities</option>
                    <option value="high">High priority</option>
                    <option value="medium">Medium priority</option>
                    <option value="low">Low priority</option>
                  </select>
                </div>

                {stats.done > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      applyDocUpdate((prev) => ({
                        ...prev,
                        goals: prev.goals.filter((g) => !g.done),
                      }))
                    }
                    className="text-xs font-medium text-muted-foreground transition-colors hover:text-destructive cursor-pointer"
                  >
                    Clear completed ({stats.done})
                  </button>
                )}
              </div>

              {/* Goal Items */}
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  <span>Loading goals…</span>
                </div>
              ) : visibleGoals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-4 py-12 text-center">
                  <p className="text-sm font-medium text-foreground">
                    {doc.goals.length === 0
                      ? `No ${scope} goals added yet`
                      : "No goals match your current filters"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {doc.goals.length === 0
                      ? "Type a goal above and press Enter — changes auto-save and sync automatically."
                      : "Switch filter or add a new goal above."}
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {visibleGoals.map((goal, idx) => {
                    const isEditing = editingGoalId === goal.id;
                    const canReorder =
                      filterStatus === "all" && filterPriority === "all";
                    return (
                      <li
                        key={goal.id}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all",
                          goal.done
                            ? "border-border/40 bg-muted/25"
                            : "border-border/70 bg-background/80 hover:border-primary/35 hover:shadow-floating",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleGoal(goal.id)}
                          aria-label={
                            goal.done ? "Mark goal incomplete" : "Mark goal complete"
                          }
                          className="shrink-0 text-muted-foreground transition-colors hover:text-primary cursor-pointer"
                        >
                          {goal.done ? (
                            <CheckCircle2 className="size-4.5 text-emerald-500" />
                          ) : (
                            <Circle className="size-4.5" />
                          )}
                        </button>

                        {isEditing ? (
                          <input
                            type="text"
                            value={editingGoalText}
                            autoFocus
                            onChange={(e) => setEditingGoalText(e.target.value)}
                            onBlur={() => commitEditGoal(goal.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitEditGoal(goal.id);
                              if (e.key === "Escape") setEditingGoalId(null);
                            }}
                            className="min-w-0 flex-1 rounded-lg border border-primary/50 bg-background px-2.5 py-1 text-sm outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditGoal(goal)}
                            title="Click to edit goal"
                            className={cn(
                              "min-w-0 flex-1 text-left text-sm leading-snug cursor-text",
                              goal.done
                                ? "text-muted-foreground line-through"
                                : "text-foreground font-medium",
                            )}
                          >
                            {goal.text}
                          </button>
                        )}

                        {goal.tag && (
                          <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                            <Tag className="size-2.5" />
                            {goal.tag}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleCyclePriority(goal.id)}
                          title="Click to cycle priority"
                          className={cn(
                            "shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors cursor-pointer",
                            PRIORITY_STYLES[goal.priority],
                          )}
                        >
                          {goal.priority}
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition-opacity group-hover:opacity-100">
                          {canReorder && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveGoal(goal.id, -1)}
                                aria-label="Move goal up"
                                className="hidden sm:flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowUp className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === visibleGoals.length - 1}
                                onClick={() => handleMoveGoal(goal.id, 1)}
                                aria-label="Move goal down"
                                className="hidden sm:flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowDown className="size-3.5" />
                              </button>
                            </>
                          )}
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => startEditGoal(goal)}
                              aria-label="Edit goal"
                              className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteGoal(goal.id)}
                            aria-label="Delete goal"
                            className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
        )}
      </div>
    </div>
  );
}
