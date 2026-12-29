"use client";

import { AlertTriangle, CloudOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveStatusDot } from "@/components/auth/SaveStatusDot";
import { useSaveStatus } from "@/hooks/useSaveStatus";
import { FLUSH_SYNC_EVENT } from "@/hooks/useAutoSyncNotes";

export function SyncStatusBadge() {
  const { phase, label } = useSaveStatus();

  if (phase === "failed") {
    return (
      <Button
        size="sm"
        variant="outline"
        className="h-6 gap-1.5 border-amber-500/50 px-2 text-xs text-amber-700 dark:text-amber-400"
        onClick={() => window.dispatchEvent(new Event(FLUSH_SYNC_EVENT))}
      >
        <AlertTriangle className="size-3.5" />
        {label} — Retry
      </Button>
    );
  }

  if (phase === "offline") {
    return (
      <span
        className="flex h-6 items-center gap-1.5 px-2 text-xs text-amber-700 dark:text-amber-400"
        role="status"
      >
        <CloudOff className="size-3.5" /> {label}
      </span>
    );
  }

  // Everyday states only appear where the top bar has room for them.
  return (
    <span className="text-muted-foreground hidden h-6 items-center gap-1.5 px-2 text-xs whitespace-nowrap 2xl:flex">
      {phase === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <SaveStatusDot phase={phase} />}
      {label}
    </span>
  );
}
