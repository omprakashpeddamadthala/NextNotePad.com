"use client";

import { useMemo } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { REGEX_LIBRARY } from "@/services/devTools/referenceData";
import { escapeRegex, runRegexTest } from "@/services/devTools/regexTextTools";
import { copyToClipboard } from "./editorBridge";
import { useKeptState } from "./useKeptState";

export function RegexTesterPanel() {
  const [pattern, setPattern] = useKeptState("regex.pattern", REGEX_LIBRARY[0].pattern);
  const [flags, setFlags] = useKeptState("regex.flags", "g");
  const [text, setText] = useKeptState("regex.text", REGEX_LIBRARY[0].sample);
  const [replaceWith, setReplaceWith] = useKeptState("regex.replaceWith", "[REDACTED]");

  const result = useMemo(
    () => runRegexTest(pattern, flags, text, replaceWith),
    [pattern, flags, text, replaceWith],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {REGEX_LIBRARY.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => {
              setPattern(preset.pattern);
              setFlags(preset.flags);
              setText(preset.sample);
            }}
            className="rounded-md border border-border/70 bg-muted/40 px-2 py-1 text-[11px] font-medium hover:bg-accent cursor-pointer"
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 @xl:grid-cols-4 gap-2">
        <div className="@xl:col-span-3 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs">Regular Expression</Label>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setPattern(escapeRegex(pattern))}
              title="Makes the text above match literally, for example . becomes \\."
              className="h-5 px-1.5 text-[11px] cursor-pointer"
            >
              Escape special characters
            </Button>
          </div>
          <Input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="e.g. \b\w+@\w+\.\w+\b"
            className="font-mono text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Flags</Label>
          <Input
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            placeholder="gim"
            className="font-mono text-xs"
          />
        </div>
      </div>

      {result.error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
          {result.error}
        </p>
      )}

      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-xs">Test String</Label>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-40 font-mono text-xs"
          />
          <div className="space-y-1">
            <Label className="text-xs">Replace With</Label>
            <Input
              value={replaceWith}
              onChange={(e) => setReplaceWith(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">
              Matches ({result.matches.length})
            </span>
            {result.replaced !== null && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void copyToClipboard(result.replaced!, "Replaced text")}
                className="h-6 gap-1 text-[11px] cursor-pointer"
              >
                <Copy className="size-3" />
                Copy Replaced
              </Button>
            )}
          </div>
          <div className="max-h-36 overflow-y-auto rounded-lg border border-border/70 bg-muted/25 p-2 space-y-1 np-scrollbar">
            {result.matches.length === 0 ? (
              <p className="text-xs text-muted-foreground p-2">No matches.</p>
            ) : (
              result.matches.map((m, idx) => (
                <div
                  key={`${m.index}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded bg-background px-2 py-1 text-xs font-mono border border-border/50"
                >
                  <span className="truncate text-primary font-semibold">{m.match || "(empty)"}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    @{m.index}
                    {m.groups.length > 0 ? ` · groups: [${m.groups.join(", ")}]` : ""}
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Replacement Preview</Label>
            <Textarea
              readOnly
              value={result.replaced ?? ""}
              className="min-h-20 font-mono text-xs bg-muted/35"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
