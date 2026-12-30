"use client";

import { useState } from "react";
import { Plus, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_TICKET_RULES, ticketRuleProblem } from "@/services/tickets/ticketLinks";
import { useSettingsStore } from "@/store/settingsStore";

export function TicketRulesSection() {
  const rules = useSettingsStore((s) => s.settings.ticketRules);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const [prefix, setPrefix] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  function addRule(e: React.FormEvent) {
    e.preventDefault();
    const rule = { prefix: prefix.trim(), url: url.trim() };
    const problem = rules.some((r) => r.prefix === rule.prefix)
      ? `There is already a rule for ${rule.prefix}`
      : ticketRuleProblem(rule);
    setError(problem);
    if (problem) return;
    updateSettings({ ticketRules: [...rules, rule] });
    setPrefix("");
    setUrl("");
  }

  return (
    <div className="rounded-xl border border-border/70 bg-card shadow-raised p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2.5 border-b border-border/60 pb-3">
        <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Ticket className="size-4" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground">Ticket Links</h4>
          <p className="text-xs text-muted-foreground">
            Makes names such as ABC-123 open the ticket. Ctrl+click in the editor, or click in the Markdown view. Your
            notes don&apos;t change.
          </p>
        </div>
      </div>

      {rules.length > 0 && (
        <ul className="mb-4 divide-y divide-border/50 rounded-lg bg-muted/40">
          {rules.map((rule) => (
            <li key={rule.prefix} className="flex items-center justify-between gap-3 px-3.5 py-2">
              <span className="min-w-0 truncate text-xs">
                <span className="font-mono font-semibold">{rule.prefix === "#" ? "#123" : `${rule.prefix}-123`}</span>
                <span className="ml-2 text-muted-foreground">{rule.url}</span>
              </span>
              <button
                type="button"
                onClick={() => updateSettings({ ticketRules: rules.filter((r) => r !== rule) })}
                aria-label={`Delete rule for ${rule.prefix}`}
                className="cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {rules.length < MAX_TICKET_RULES && (
        <form onSubmit={addRule} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[7rem_1fr_auto]">
          <div className="space-y-1.5">
            <Label htmlFor="ticket-prefix" className="text-xs">
              Letters or #
            </Label>
            <Input
              id="ticket-prefix"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="ABC"
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ticket-url" className="text-xs">
              Address, with {"{id}"} for ABC-123 or {"{number}"} for 123
            </Label>
            <Input
              id="ticket-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://yourcompany.atlassian.net/browse/{id}"
              className="font-mono text-xs"
            />
          </div>
          <Button type="submit" variant="outline" size="sm" disabled={!prefix.trim() || !url.trim()}>
            <Plus className="size-3.5" /> Add
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
