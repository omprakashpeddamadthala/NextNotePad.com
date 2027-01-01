export const SIGNAL_INTERVAL_MS = 60_000;
/** Longer gaps mean the user was away, so they don't count as time spent. */
const MAX_GAP_MS = 90_000;
const ONLINE_WINDOW_MS = 120_000;

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The India-time day as YYYY-MM-DD. */
export function activityDay(date: Date): string {
  return dayFormat.format(date);
}

export function secondsToAdd(lastSeenAt: Date | undefined, now: Date): number {
  if (!lastSeenAt) return 0;
  const gap = now.getTime() - lastSeenAt.getTime();
  return gap > 0 && gap <= MAX_GAP_MS ? Math.round(gap / 1000) : 0;
}

export function onlineSince(now: Date): Date {
  return new Date(now.getTime() - ONLINE_WINDOW_MS);
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
