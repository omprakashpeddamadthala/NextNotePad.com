import { prisma } from "@/lib/db/prisma";
import { activityDay, onlineSince, secondsToAdd } from "./activityRules";

const ONLINE_CACHE_MS = 15_000;
const HISTORY_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

let onlineCache: { at: number; count: Promise<number> } | null = null;

export async function recordActivity(userId: string): Promise<void> {
  const now = new Date();
  const day = activityDay(now);
  const last = await prisma.userActivity.findFirst({
    where: { userId },
    orderBy: { day: "desc" },
  });
  const seconds = secondsToAdd(last?.lastSeenAt, now);

  if (last?.day === day) {
    // Matching on lastSeenAt: if another tab recorded in between, this time is already counted.
    await prisma.userActivity.updateMany({
      where: { userId, day, lastSeenAt: last.lastSeenAt },
      data: { activeSeconds: { increment: seconds }, lastSeenAt: now },
    });
  } else {
    await prisma.userActivity.createMany({
      data: [{ userId, day, activeSeconds: seconds, lastSeenAt: now }],
      skipDuplicates: true,
    });
  }

  // Someone just arrived, so the remembered number is out of date.
  if (seconds === 0) onlineCache = null;
}

export function getOnlineCount(): Promise<number> {
  const now = Date.now();
  if (!onlineCache || now - onlineCache.at > ONLINE_CACHE_MS) {
    // Grouped by user, because around midnight one user has two recent rows.
    const count = prisma.userActivity
      .groupBy({ by: ["userId"], where: { lastSeenAt: { gte: onlineSince(new Date(now)) } } })
      .then((users) => users.length);
    onlineCache = { at: now, count };
  }
  return onlineCache.count;
}

const USER_FIELDS = { select: { id: true, name: true, email: true } } as const;

export async function getActivityReport(requestedDay?: string) {
  const now = new Date();
  const today = activityDay(now);
  const day = requestedDay ?? today;
  const firstDay = activityDay(new Date(now.getTime() - (HISTORY_DAYS - 1) * DAY_MS));

  const [online, totals, dayRows] = await Promise.all([
    prisma.userActivity.findMany({
      where: { lastSeenAt: { gte: onlineSince(now) } },
      distinct: ["userId"],
      orderBy: { lastSeenAt: "desc" },
      include: { user: USER_FIELDS },
    }),
    prisma.userActivity.groupBy({
      by: ["day"],
      where: { day: { gte: firstDay } },
      orderBy: { day: "desc" },
      _count: { userId: true },
      _sum: { activeSeconds: true },
    }),
    prisma.userActivity.findMany({
      where: { day },
      orderBy: { activeSeconds: "desc" },
      include: { user: USER_FIELDS },
    }),
  ]);

  return {
    today,
    day,
    online: online.map((row) => row.user),
    days: totals.map((row) => ({
      day: row.day,
      users: row._count.userId,
      activeSeconds: row._sum.activeSeconds ?? 0,
    })),
    users: dayRows.map((row) => ({
      ...row.user,
      activeSeconds: row.activeSeconds,
      lastSeenAt: row.lastSeenAt.getTime(),
    })),
  };
}

export type ActivityReport = Awaited<ReturnType<typeof getActivityReport>>;
