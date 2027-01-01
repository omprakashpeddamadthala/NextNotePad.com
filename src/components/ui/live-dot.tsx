import { cn } from "@/lib/utils";

export function LiveDot({ active }: { active: boolean }) {
  return (
    <span aria-hidden className="relative flex size-1.5 shrink-0">
      {active && (
        <span className="absolute inset-0 rounded-full bg-emerald-500/60 motion-safe:animate-ping" />
      )}
      <span
        className={cn("relative size-1.5 rounded-full", active ? "bg-emerald-500" : "bg-muted-foreground/50")}
      />
    </span>
  );
}
