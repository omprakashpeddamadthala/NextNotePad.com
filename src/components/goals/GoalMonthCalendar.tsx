"use client";

import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatDateKey,
  formatMonthKey,
  formatMonthLabel,
  getISOWeekInfo,
  parseMonthKey,
  type GoalScope,
} from "@/services/goals/goalModel";

interface GoalMonthCalendarProps {
  scope: GoalScope;
  monthKey: string;
  selectedWeek: string;
  selectedDate: string;
  weeksWithGoals: ReadonlySet<string>;
  datesWithDailyNotes: ReadonlySet<string>;
  onChangeMonth: (nextMonthKey: string) => void;
  onSelectWeek: (weekKey: string) => void;
  onSelectDate: (dateKey: string) => void;
  onSelectToday: () => void;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

interface CalendarCell {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
  weekKey: string;
}

interface CalendarWeekRow {
  weekNumber: number;
  weekKey: string;
  days: CalendarCell[];
}

function buildMonthWeeks(monthKey: string): CalendarWeekRow[] {
  const parsed = parseMonthKey(monthKey);
  const now = new Date();
  const year = parsed?.year ?? now.getFullYear();
  const monthIndex = parsed?.monthIndex ?? now.getMonth();

  const firstDayOfMonth = new Date(year, monthIndex, 1);
  // Monday = 0, ..., Sunday = 6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalWeeks = Math.ceil((startOffset + daysInMonth) / 7);

  const weeks: CalendarWeekRow[] = [];
  for (let w = 0; w < totalWeeks; w++) {
    const days: CalendarCell[] = [];
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d;
      const cellDate = new Date(year, monthIndex, 1 - startOffset + idx);
      const dow = cellDate.getDay();
      const iso = getISOWeekInfo(cellDate);
      days.push({
        dateKey: formatDateKey(cellDate),
        day: cellDate.getDate(),
        inCurrentMonth: cellDate.getMonth() === monthIndex,
        isWeekend: dow === 0 || dow === 6,
        weekKey: iso.weekKey,
      });
    }
    const midWeekDate = new Date(year, monthIndex, 1 - startOffset + w * 7 + 3);
    const weekInfo = getISOWeekInfo(midWeekDate);
    weeks.push({
      weekNumber: weekInfo.week,
      weekKey: weekInfo.weekKey,
      days,
    });
  }
  return weeks;
}

function shiftMonth(monthKey: string, delta: number): string {
  const parsed = parseMonthKey(monthKey);
  const now = new Date();
  const year = parsed?.year ?? now.getFullYear();
  const monthIndex = parsed?.monthIndex ?? now.getMonth();
  const shifted = new Date(year, monthIndex + delta, 1);
  return formatMonthKey(shifted.getFullYear(), shifted.getMonth());
}

export function GoalMonthCalendar({
  scope,
  monthKey,
  selectedWeek,
  selectedDate,
  weeksWithGoals,
  datesWithDailyNotes,
  onChangeMonth,
  onSelectWeek,
  onSelectDate,
  onSelectToday,
}: GoalMonthCalendarProps) {
  const todayKey = formatDateKey(new Date());
  const weeks = buildMonthWeeks(monthKey);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 p-3.5 shadow-raised">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(monthKey, -1))}
            aria-label="Previous month"
            className="flex size-7 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border/60 hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[126px] text-center text-sm font-semibold tracking-tight text-foreground">
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(monthKey, 1))}
            aria-label="Next month"
            className="flex size-7 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border/60 hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSelectToday}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
        >
          <CalendarIcon className="size-3" />
          Today
        </button>
      </div>

      {/* Header row: Wk + Mon..Sun */}
      <div className="mb-1.5 grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] items-center gap-1 text-center">
        <div className="py-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          Wk
        </div>
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Week rows */}
      <div className="space-y-1">
        {weeks.map((row) => {
          const isActiveWeek = scope === "weekly" && row.weekKey === selectedWeek;
          const hasWeekGoal = weeksWithGoals.has(row.weekKey);

          return (
            <div
              key={row.weekKey}
              className={cn(
                "grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] items-center gap-1 rounded-xl p-0.5 transition-colors",
                isActiveWeek && "bg-primary/10 ring-1 ring-primary/25",
              )}
            >
              <button
                type="button"
                onClick={() => onSelectWeek(row.weekKey)}
                title={`Week ${row.weekNumber} (${row.weekKey}) — click for weekly goals`}
                aria-label={`Select Week ${row.weekNumber}`}
                aria-pressed={isActiveWeek}
                className={cn(
                  "relative flex h-8 items-center justify-center rounded-lg font-mono text-[10.5px] font-semibold transition-colors cursor-pointer",
                  isActiveWeek
                    ? "bg-primary text-primary-foreground shadow-key"
                    : "bg-muted/50 text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <span>W{row.weekNumber}</span>
                {hasWeekGoal && (
                  <span
                    className={cn(
                      "absolute -top-0.5 -right-0.5 size-1.5 rounded-full",
                      isActiveWeek ? "bg-emerald-300" : "bg-emerald-500",
                    )}
                  />
                )}
              </button>

              {row.days.map((cell) => {
                const isSelected = cell.dateKey === selectedDate;
                const isToday = cell.dateKey === todayKey;
                const hasDailyNote = datesWithDailyNotes.has(cell.dateKey);

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDate(cell.dateKey)}
                    aria-label={`Select ${cell.dateKey}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "relative flex h-8 flex-col items-center justify-center rounded-lg text-xs transition-all duration-150 cursor-pointer",
                      !cell.inCurrentMonth && "text-muted-foreground font-normal",
                      cell.inCurrentMonth &&
                        !isSelected &&
                        (cell.isWeekend
                          ? "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
                          : "text-foreground hover:bg-accent/70"),
                      isToday &&
                        !isSelected &&
                        "ring-1 ring-primary/60 bg-primary/8 font-semibold text-primary",
                      isSelected &&
                        scope === "monthly" &&
                        "bg-primary text-primary-foreground font-semibold shadow-key",
                      isSelected &&
                        scope === "weekly" &&
                        "bg-primary/20 text-primary font-semibold",
                    )}
                  >
                    <span className="leading-none tabular-nums">{cell.day}</span>
                    {hasDailyNote && (
                      <span
                        className={cn(
                          "mt-0.5 size-1 rounded-full",
                          isSelected && scope === "monthly"
                            ? "bg-primary-foreground/80"
                            : "bg-amber-500/80",
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2.5 text-[10.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Weekly goal saved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-amber-500" />
          Daily note
        </span>
      </div>
    </div>
  );
}
