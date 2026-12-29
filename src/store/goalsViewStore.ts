import { create } from "zustand";
import {
  formatDateKey,
  formatMonthKey,
  getISOWeekInfo,
  parseDateKey,
  weekKeyToMonday,
  type GoalScope,
} from "@/services/goals/goalModel";

function currentMonthKey(): string {
  const now = new Date();
  return formatMonthKey(now.getFullYear(), now.getMonth());
}

function currentWeekKey(): string {
  return getISOWeekInfo(new Date()).weekKey;
}

function todayDateKey(): string {
  return formatDateKey(new Date());
}

export interface OpenGoalsOptions {
  scope?: GoalScope;
  tasks?: boolean;
  month?: string;
  week?: string;
  date?: string;
}

interface GoalsViewState {
  isOpen: boolean;
  /** Shows open tasks from all notes instead of the goals of a period. */
  tasksOpen: boolean;
  scope: GoalScope;
  selectedMonth: string;
  selectedWeek: string;
  selectedDate: string;
  open: (opts?: OpenGoalsOptions) => void;
  close: () => void;
  setScope: (scope: GoalScope) => void;
  openTasks: () => void;
  setSelectedMonth: (monthKey: string) => void;
  setSelectedWeek: (weekKey: string) => void;
  setSelectedDate: (dateKey: string) => void;
  jumpToToday: () => void;
}

export const useGoalsViewStore = create<GoalsViewState>((set) => ({
  isOpen: false,
  tasksOpen: false,
  scope: "monthly",
  selectedMonth: currentMonthKey(),
  selectedWeek: currentWeekKey(),
  selectedDate: todayDateKey(),
  open: (opts) =>
    set((state) => {
      const nextDate = opts?.date ?? state.selectedDate;
      const parsedDate = opts?.date ? parseDateKey(opts.date) : null;
      const nextMonth =
        opts?.month ?? (opts?.date ? opts.date.slice(0, 7) : state.selectedMonth);
      const nextWeek =
        opts?.week ??
        (parsedDate ? getISOWeekInfo(parsedDate).weekKey : state.selectedWeek);
      return {
        isOpen: true,
        tasksOpen: opts?.tasks ?? false,
        scope: opts?.scope ?? state.scope,
        selectedMonth: nextMonth,
        selectedWeek: nextWeek,
        selectedDate: nextDate,
      };
    }),
  close: () => set({ isOpen: false }),
  setScope: (scope) => set({ scope, tasksOpen: false }),
  openTasks: () => set({ tasksOpen: true }),
  setSelectedMonth: (selectedMonth) => set({ selectedMonth }),
  setSelectedWeek: (selectedWeek) => {
    const monday = weekKeyToMonday(selectedWeek);
    set((state) => ({
      selectedWeek,
      selectedDate: monday ? formatDateKey(monday) : state.selectedDate,
      selectedMonth: monday
        ? formatMonthKey(monday.getFullYear(), monday.getMonth())
        : state.selectedMonth,
    }));
  },
  setSelectedDate: (selectedDate) => {
    const parsed = parseDateKey(selectedDate);
    set((state) => ({
      selectedDate,
      selectedMonth: selectedDate.slice(0, 7),
      selectedWeek: parsed ? getISOWeekInfo(parsed).weekKey : state.selectedWeek,
    }));
  },
  jumpToToday: () =>
    set({
      selectedMonth: currentMonthKey(),
      selectedWeek: currentWeekKey(),
      selectedDate: todayDateKey(),
    }),
}));
