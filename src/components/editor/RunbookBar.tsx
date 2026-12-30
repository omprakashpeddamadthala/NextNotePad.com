"use client";

import { Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ENVIRONMENTS } from "@/services/runbooks/environments";
import { useDialogStore } from "@/store/dialogStore";
import { useRunbookStore } from "@/store/runbookStore";

/** Shown above a note that contains fields such as {{host}}: picks whose values are filled in. */
export function RunbookBar({ fields, missing }: { fields: string[]; missing: string[] }) {
  const environment = useRunbookStore((s) => s.environment);
  const setEnvironment = useRunbookStore((s) => s.setEnvironment);
  if (fields.length === 0) return null;

  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-3 py-1.5 text-xs",
        environment === "production" && "bg-destructive/10",
      )}
    >
      <div role="group" aria-label="Fill values for" className="flex gap-1">
        {[null, ...ENVIRONMENTS].map((name) => (
          <button
            key={name ?? "none"}
            type="button"
            aria-pressed={environment === name}
            onClick={() => setEnvironment(name)}
            className={cn(
              "cursor-pointer rounded-md px-2 py-1 font-medium capitalize transition-colors max-md:min-h-9 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              environment !== name
                ? "text-muted-foreground hover:bg-accent hover:text-foreground"
                : name === "production"
                  ? "bg-destructive/20 text-destructive"
                  : "bg-primary/12 text-primary",
            )}
          >
            {name ?? "No values"}
          </button>
        ))}
      </div>
      <span className="min-w-0 flex-1 truncate text-muted-foreground">
        {missing.length > 0 ? `No ${environment} value for ${missing.join(", ")}` : `Fields: ${fields.join(", ")}`}
      </span>
      <button
        type="button"
        onClick={() => useDialogStore.getState().openDialog("runbookValues")}
        className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 font-medium text-primary hover:underline"
      >
        <Settings2 className="size-3.5" /> Edit values
      </button>
    </div>
  );
}
