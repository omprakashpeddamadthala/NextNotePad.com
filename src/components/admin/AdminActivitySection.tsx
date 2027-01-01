"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LiveDot } from "@/components/ui/live-dot";
import { LoadFailure } from "@/components/ui/load-failure";
import { SkeletonText } from "@/components/ui/skeleton";
import { formatDuration, SIGNAL_INTERVAL_MS } from "@/lib/activity/activityRules";
import type { ActivityReport } from "@/lib/activity/activityService";
import { fetchJson } from "@/lib/api/fetchJson";
import { cn } from "@/lib/utils";
import { parseDateKey } from "@/services/goals/goalModel";

function formatDay(day: string): string {
  return (
    parseDateKey(day)?.toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
    }) ?? day
  );
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function Stat({ label, value, live }: { label: string; value: string; live?: boolean }) {
  return (
    <div className="shadow-raised bg-card rounded-xl border px-4 py-3">
      <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
        {live !== undefined && <LiveDot active={live} />}
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}

export function AdminActivitySection() {
  const [day, setDay] = useState<string | null>(null);
  const { data, error, refetch } = useQuery({
    queryKey: ["admin-activity", day],
    queryFn: () =>
      fetchJson<ActivityReport>(`/api/admin/activity${day ? `?day=${day}` : ""}`, {
        action: "Load activity",
        background: true,
      }),
    refetchInterval: SIGNAL_INTERVAL_MS,
    placeholderData: keepPreviousData,
  });

  if (error) return <LoadFailure error={error} onRetry={() => void refetch()} />;
  if (!data) return <SkeletonText lines={8} />;

  const today = data.days.find((row) => row.day === data.today);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Activity</h1>
        <p className="text-muted-foreground text-sm">
          Signed-in users only. Days and times are in India time.
        </p>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Online now" value={data.online.length.toLocaleString()} live={data.online.length > 0} />
        <Stat label="Users today" value={(today?.users ?? 0).toLocaleString()} />
        <Stat label="Time spent today" value={formatDuration(today?.activeSeconds ?? 0)} />
      </dl>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Online now</h2>
        {data.online.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nobody is online right now.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {data.online.map((user) => (
              <li key={user.id} className="bg-card max-w-full rounded-lg border px-3 py-1.5 text-sm">
                <span className="block truncate font-medium">{user.name ?? user.email}</span>
                {user.name && (
                  <span className="text-muted-foreground block truncate text-xs">{user.email}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.days.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm">
          No activity recorded yet. Numbers appear once a signed-in user opens the app.
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
          <section>
            <h2 className="mb-2 text-sm font-semibold">Last 30 days</h2>
            <div className="shadow-raised overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-left text-xs uppercase">
                  <tr>
                    <th className="px-3 py-2 font-medium">Day</th>
                    <th className="px-3 py-2 text-right font-medium">Users</th>
                    <th className="px-3 py-2 text-right font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.days.map((row) => (
                    <tr
                      key={row.day}
                      className={cn("transition-colors", row.day === data.day ? "bg-primary/10" : "hover:bg-muted/35")}
                    >
                      <td className="p-0">
                        <button
                          type="button"
                          aria-pressed={row.day === data.day}
                          onClick={() => setDay(row.day)}
                          className="focus-visible:ring-ring w-full cursor-pointer px-3 py-2 text-left font-medium focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset max-md:min-h-11"
                        >
                          {row.day === data.today ? "Today" : formatDay(row.day)}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.users.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatDuration(row.activeSeconds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="min-w-0">
            <h2 className="mb-2 text-sm font-semibold">
              {data.day === data.today ? "Users today" : `Users on ${formatDay(data.day)}`}
            </h2>
            {data.users.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nobody used the app on this day.</p>
            ) : (
              <div className="shadow-raised overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-muted-foreground text-left text-xs uppercase">
                    <tr>
                      <th className="px-3 py-2 font-medium">User</th>
                      <th className="px-3 py-2 text-right font-medium">Time</th>
                      <th className="px-3 py-2 text-right font-medium whitespace-nowrap">Last seen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.users.map((user) => (
                      <tr key={user.id}>
                        <td className="px-3 py-2">
                          <span className="block font-medium">{user.name ?? user.email}</span>
                          {user.name && (
                            <span className="text-muted-foreground block text-xs break-all">{user.email}</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {formatDuration(user.activeSeconds)}
                        </td>
                        <td className="text-muted-foreground px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {formatTime(user.lastSeenAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
