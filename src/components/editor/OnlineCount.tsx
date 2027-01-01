"use client";

import { LiveDot } from "@/components/ui/live-dot";
import { useOnlineCount } from "@/hooks/useOnlineCount";

export function OnlineCount() {
  const online = useOnlineCount();
  if (online === undefined) return null;

  return (
    <span
      title="Signed-in users using NextNotePad right now"
      className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/85 px-3 py-1 text-xs font-medium text-foreground tabular-nums shadow-raised"
    >
      <LiveDot active={online > 0} />
      {online.toLocaleString()} user{online === 1 ? "" : "s"} online
    </span>
  );
}
