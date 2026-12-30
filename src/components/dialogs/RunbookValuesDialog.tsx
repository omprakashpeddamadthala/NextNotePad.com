"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ENVIRONMENTS, invalidValueLines, type Environment } from "@/services/runbooks/environments";
import { useDialogStore } from "@/store/dialogStore";
import { useRunbookStore } from "@/store/runbookStore";
import { useSettingsStore } from "@/store/settingsStore";

function ValuesEditor() {
  const [environment, setEnvironment] = useState<Environment>(() => useRunbookStore.getState().environment ?? "dev");
  const values = useSettingsStore((s) => s.settings.runbookValues);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const wrongLines = invalidValueLines(values[environment]);

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Environment" className="flex gap-1 rounded-lg bg-muted/50 p-1 shadow-sunken">
        {ENVIRONMENTS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === environment}
            onClick={() => setEnvironment(name)}
            className={cn(
              "flex-1 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              name === environment ? "bg-primary/12 text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {name}
          </button>
        ))}
      </div>
      <Textarea
        aria-label={`Values for ${environment}`}
        value={values[environment]}
        onChange={(e) => updateSettings({ runbookValues: { ...values, [environment]: e.target.value } })}
        placeholder={"host = web1.example.com\nport = 22"}
        spellCheck={false}
        className="min-h-44 font-mono text-xs"
      />
      {wrongLines.length > 0 && (
        <p role="alert" className="text-xs text-destructive">
          Line {wrongLines.join(", ")}: write a name, an equals sign and a value.
        </p>
      )}
      <p className="text-xs text-amber-700 dark:text-amber-400">
        Don&apos;t put passwords here. Values are saved as normal text with your settings.
      </p>
    </div>
  );
}

export function RunbookValuesDialog() {
  const open = useDialogStore((s) => s.open.runbookValues);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  return (
    <Dialog open={open} onOpenChange={(v) => setDialogOpen("runbookValues", v)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Runbook values</DialogTitle>
          <DialogDescription>
            One per line. They replace fields such as {"{{host}}"} in the Markdown view and in snippets.
          </DialogDescription>
        </DialogHeader>
        {open && <ValuesEditor />}
      </DialogContent>
    </Dialog>
  );
}
