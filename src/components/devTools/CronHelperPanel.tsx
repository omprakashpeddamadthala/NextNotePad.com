"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { explainCronExpression } from "@/services/devTools/networkGitTools";
import { useKeptState } from "./useKeptState";

export function CronHelperPanel() {
  const [expr, setExpr] = useKeptState("cron.expr", "*/15 9-18 * * 1-5");
  const parsed = useMemo(() => explainCronExpression(expr), [expr]);

  const presets = [
    ["Every 5 min", "*/5 * * * *"],
    ["Hourly", "0 * * * *"],
    ["Daily 9:00 AM", "0 9 * * *"],
    ["Weekdays 9–6 (15m)", "*/15 9-18 * * 1-5"],
    ["Monthly 1st", "0 0 1 * *"],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {presets.map(([label, val]) => (
          <Button key={label} type="button" size="sm" variant="outline" onClick={() => setExpr(val)} className="h-7 text-xs cursor-pointer">
            {label}
          </Button>
        ))}
      </div>
      <div className="space-y-1 max-w-md">
        <Label className="text-xs">5-Field Cron Expression</Label>
        <Input value={expr} onChange={(e) => setExpr(e.target.value)} className="font-mono text-sm" />
      </div>
      {parsed.valid ? (
        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/30 p-3 text-xs font-mono">{parsed.summary}</div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold">Next 5 Runs (Local Time)</div>
            <ul className="space-y-1">
              {parsed.nextRuns.map((r) => (
                <li key={r} className="rounded-md border bg-background px-3 py-1.5 font-mono text-xs">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="text-xs text-destructive">{parsed.error}</p>
      )}
    </div>
  );
}
