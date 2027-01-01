"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ONLINE_COUNT_KEY } from "@/hooks/useOnlineCount";
import { SIGNAL_INTERVAL_MS } from "@/lib/activity/activityRules";
import { fetchJson } from "@/lib/api/fetchJson";
import { useAuthStore } from "@/store/authStore";

const IDLE_AFTER_MS = 5 * 60_000;
const INPUT_EVENTS = ["keydown", "pointerdown", "wheel", "touchmove"] as const;

/** Tells the server once a minute that a signed-in user is using the app. */
export function useActivitySignal(): void {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!signedIn) return;
    let lastInputAt = Date.now();
    const onInput = () => {
      lastInputAt = Date.now();
    };

    const signal = () => {
      if (document.hidden || Date.now() - lastInputAt > IDLE_AFTER_MS) return;
      fetchJson<{ online: number }>("/api/activity", {
        method: "POST",
        action: "Record activity",
        background: true,
      })
        .then(({ online }) => queryClient.setQueryData(ONLINE_COUNT_KEY, online))
        // A missed signal costs at most a minute of counted time; the next one tries again.
        .catch(() => {});
    };

    signal();
    const timer = window.setInterval(signal, SIGNAL_INTERVAL_MS);
    const options = { capture: true, passive: true };
    INPUT_EVENTS.forEach((name) => window.addEventListener(name, onInput, options));
    return () => {
      window.clearInterval(timer);
      INPUT_EVENTS.forEach((name) => window.removeEventListener(name, onInput, options));
    };
  }, [signedIn, queryClient]);
}
