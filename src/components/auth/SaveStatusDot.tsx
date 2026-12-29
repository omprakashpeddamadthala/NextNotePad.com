import type { SavePhase } from "@/store/syncStatusStore";
import { cn } from "@/lib/utils";

export function SaveStatusDot({ phase }: { phase: SavePhase }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        phase === "saved" ? "bg-emerald-500" : phase === "saving" ? "bg-primary" : "bg-amber-500",
      )}
    />
  );
}
