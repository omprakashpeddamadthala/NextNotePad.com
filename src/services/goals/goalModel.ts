export type GoalScope = "monthly" | "weekly";

export type GoalPriority = "high" | "medium" | "low";

export interface GoalItem {
  id: string;
  text: string;
  done: boolean;
  priority: GoalPriority;
  tag?: string;
}

export interface GoalDocument {
  title: string;
  scope: GoalScope;
  /** YYYY-MM for monthly, YYYY-Www for weekly. */
  periodKey: string;
  goals: GoalItem[];
  updatedAt: number;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatMonthKey(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, monthIndex, day);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;
  return { year, monthIndex };
}

export function formatMonthLabel(monthKey: string): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  return `${MONTH_NAMES[parsed.monthIndex]} ${parsed.year}`;
}

export interface ISOWeekInfo {
  weekYear: number;
  week: number;
  weekKey: string;
}

/** Computes ISO-8601 week year and week number (Monday-Sunday weeks). */
export function getISOWeekInfo(date: Date): ISOWeekInfo {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const weekYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return {
    weekYear,
    week,
    weekKey: `${weekYear}-W${pad2(week)}`,
  };
}

export function parseWeekKey(weekKey: string): { weekYear: number; week: number } | null {
  const match = /^(\d{4})-W(\d{2})$/i.exec(weekKey.trim());
  if (!match) return null;
  const weekYear = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return null;
  return { weekYear, week };
}

/** Returns the local Monday Date for an ISO week key (YYYY-Www). */
export function weekKeyToMonday(weekKey: string): Date | null {
  const parsed = parseWeekKey(weekKey);
  if (!parsed) return null;
  const jan4 = new Date(Date.UTC(parsed.weekYear, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1MondayUtc = new Date(jan4.getTime() - (jan4Day - 1) * 86_400_000);
  const targetUtc = new Date(week1MondayUtc.getTime() + (parsed.week - 1) * 7 * 86_400_000);
  return new Date(
    targetUtc.getUTCFullYear(),
    targetUtc.getUTCMonth(),
    targetUtc.getUTCDate(),
  );
}

export function formatWeekLabel(weekKey: string): string {
  const parsed = parseWeekKey(weekKey);
  const monday = weekKeyToMonday(weekKey);
  if (!parsed || !monday) return weekKey;
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const startFmt = monday.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const endFmt = sunday.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `Week ${parsed.week} · ${startFmt} – ${endFmt}`;
}

export function goalStorageFileName(scope: GoalScope, periodKey: string): string {
  if (scope === "monthly") return `monthly-${periodKey}.json`;
  return `weekly-${periodKey}.json`;
}

export function defaultGoalTitle(scope: GoalScope, periodKey: string): string {
  if (scope === "monthly") return `${formatMonthLabel(periodKey)} Goals`;
  const parsed = parseWeekKey(periodKey);
  return parsed ? `Week ${parsed.week} Goals (${parsed.weekYear})` : `Weekly Goals`;
}

export function createEmptyGoalDocument(
  scope: GoalScope,
  periodKey: string,
  now = Date.now(),
): GoalDocument {
  return {
    title: defaultGoalTitle(scope, periodKey),
    scope,
    periodKey,
    goals: [],
    updatedAt: now,
  };
}

function isPriority(value: unknown): value is GoalPriority {
  return value === "high" || value === "medium" || value === "low";
}

export function serializeGoalDocument(doc: GoalDocument): string {
  return JSON.stringify(
    {
      version: 2,
      title: doc.title.trim() || defaultGoalTitle(doc.scope, doc.periodKey),
      scope: doc.scope,
      periodKey: doc.periodKey,
      goals: doc.goals.map((g) => ({
        id: g.id,
        text: g.text,
        done: Boolean(g.done),
        priority: isPriority(g.priority) ? g.priority : "medium",
        ...(g.tag ? { tag: g.tag } : {}),
      })),
      updatedAt: doc.updatedAt,
    },
    null,
    2,
  );
}

export function parseGoalDocument(
  raw: string,
  scope: GoalScope,
  periodKey: string,
): GoalDocument {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return createEmptyGoalDocument(scope, periodKey);
    }

    const rawGoals = Array.isArray(parsed.goals) ? parsed.goals : [];
    const goals: GoalItem[] = [];
    for (let i = 0; i < rawGoals.length; i++) {
      const entry = rawGoals[i];
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const text = typeof obj.text === "string" ? obj.text.trim() : "";
      if (!text) continue;
      goals.push({
        id: typeof obj.id === "string" && obj.id ? obj.id : `goal-${i}`,
        text,
        done: Boolean(obj.done),
        priority: isPriority(obj.priority) ? obj.priority : "medium",
        ...(typeof obj.tag === "string" && obj.tag.trim()
          ? { tag: obj.tag.trim() }
          : {}),
      });
    }

    return {
      title:
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim()
          : defaultGoalTitle(scope, periodKey),
      scope,
      periodKey,
      goals,
      updatedAt:
        typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return createEmptyGoalDocument(scope, periodKey);
  }
}

export interface GoalPeriodDescriptor {
  scope: GoalScope;
  periodKey: string;
  label: string;
}

export function parseGoalStorageDescriptor(
  fileName: string,
): GoalPeriodDescriptor | null {
  const monthly = /^monthly-(\d{4}-\d{2})\.json$/i.exec(fileName);
  if (monthly) {
    return {
      scope: "monthly",
      periodKey: monthly[1],
      label: formatMonthLabel(monthly[1]),
    };
  }
  const weekly = /^weekly-(\d{4}-W\d{2})\.json$/i.exec(fileName);
  if (weekly) {
    return {
      scope: "weekly",
      periodKey: weekly[1].toUpperCase(),
      label: formatWeekLabel(weekly[1].toUpperCase()),
    };
  }
  return null;
}

export function goalProgressStats(goals: readonly GoalItem[]): {
  done: number;
  total: number;
  percent: number;
  highPending: number;
} {
  const total = goals.length;
  let done = 0;
  let highPending = 0;
  for (const g of goals) {
    if (g.done) done++;
    else if (g.priority === "high") highPending++;
  }
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
    highPending,
  };
}
