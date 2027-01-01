"use client";

import { useQuery } from "@tanstack/react-query";
import { SIGNAL_INTERVAL_MS } from "@/lib/activity/activityRules";
import { fetchJson } from "@/lib/api/fetchJson";

export const ONLINE_COUNT_KEY = ["online-count"];

/** Signed-in users online now, or undefined while loading or when the number can't be trusted. */
export function useOnlineCount(): number | undefined {
  const { data, isError } = useQuery({
    queryKey: ONLINE_COUNT_KEY,
    queryFn: async () => {
      const { online } = await fetchJson<{ online: number }>("/api/activity", {
        action: "Load online users",
        background: true,
      });
      return online;
    },
    refetchInterval: SIGNAL_INTERVAL_MS,
  });
  return isError ? undefined : data;
}
