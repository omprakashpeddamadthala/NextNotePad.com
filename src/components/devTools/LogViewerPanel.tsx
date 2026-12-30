"use client";

import { useDeferredValue, useMemo } from "react";
import { Copy, FileInput, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  filterLog,
  LOG_LEVELS,
  logCell,
  logColumns,
  maskLog,
  parseLog,
  type LogLevel,
  type LogLine,
} from "@/services/devTools/logTools";
import { copyToClipboard, loadFromNote } from "./editorBridge";
import { useKeptState } from "./useKeptState";

/** More rows would make the page slow; the filters find the rest. */
const MAX_ROWS = 1000;

const SAMPLE = `2026-12-30 09:14:02 INFO  Server started on port 8080
2026-12-30 09:14:07 WARN  Slow query took 1240 ms
2026-12-30 09:15:31 ERROR Payment failed for asha@example.com token=abc123
    at charge (payments.js:42)
{"time":"09:16:00","level":"info","msg":"GET /orders","status":200,"ms":18}
{"time":"09:16:02","level":"error","msg":"GET /orders/7","status":500,"ms":903}`;

const LEVEL_COLORS: Record<LogLevel, string> = {
  error: "text-destructive",
  warn: "text-amber-700 dark:text-amber-400",
  info: "text-foreground",
  debug: "text-muted-foreground",
  other: "text-foreground",
};

function LogTable({ lines, hide }: { lines: LogLine[]; hide: (text: string) => string }) {
  const columns = logColumns(lines);
  return (
    <table className="w-full font-mono text-[11px]">
      <thead className="sticky top-0 bg-muted text-left text-muted-foreground">
        <tr>
          {columns.map((name) => (
            <th key={name} scope="col" className="px-2 py-1.5 font-semibold whitespace-nowrap">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {lines.map((line) => (
          <tr key={line.number} className={LEVEL_COLORS[line.level]}>
            {columns.map((name) => {
              // Masked with its name, because a password is only recognizable by the word before it.
              const cell = hide(`${name}=${logCell(line.json?.[name])}`).slice(name.length + 1);
              return (
                <td key={name} title={cell} className="max-w-80 truncate px-2 py-1">
                  {cell}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function LogViewerPanel() {
  const [text, setText] = useKeptState("log.text", SAMPLE);
  const [levels, setLevels] = useKeptState<LogLevel[]>("log.levels", [...LOG_LEVELS]);
  const [query, setQuery] = useKeptState("log.query", "");
  const [table, setTable] = useKeptState("log.table", false);
  const [masked, setMasked] = useKeptState("log.masked", true);

  // Lets typing in the filter stay ahead of a large log.
  const deferredText = useDeferredValue(text);
  const deferredQuery = useDeferredValue(query);
  const lines = useMemo(() => parseLog(deferredText), [deferredText]);
  const counts = useMemo(() => {
    const result = Object.fromEntries(LOG_LEVELS.map((level) => [level, 0])) as Record<LogLevel, number>;
    for (const line of lines) result[line.level] += 1;
    return result;
  }, [lines]);

  const hasJson = lines.some((line) => line.json);
  const asTable = table && hasJson;
  const matching = useMemo(
    () => filterLog(lines, new Set(levels), deferredQuery).filter((line) => !asTable || line.json),
    [lines, levels, deferredQuery, asTable],
  );
  const shown = matching.slice(0, MAX_ROWS);
  const hide = masked ? maskLog : (value: string) => value;

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="log-input" className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Log
          </Label>
          <div className="flex flex-wrap items-center">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => void loadFromNote(setText)}
              className="h-6 cursor-pointer gap-1 px-2 text-[11px] in-data-standalone:hidden"
            >
              <FileInput className="size-3" /> From Note
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setText(SAMPLE)}
              className="h-6 cursor-pointer gap-1 px-2 text-[11px]"
            >
              <RotateCcw className="size-3" /> Sample
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setText("")}
              className="h-6 cursor-pointer gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3" /> Clear
            </Button>
          </div>
        </div>
        <Textarea
          id="log-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a log here…"
          spellCheck={false}
          className="field-sizing-fixed h-28 font-mono text-[11px]"
        />
      </div>

      <div role="group" aria-label="Levels to show" className="flex flex-wrap gap-1.5">
        {LOG_LEVELS.map((level) => {
          const on = levels.includes(level);
          return (
            <button
              key={level}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setLevels((prev) => (prev.includes(level) ? prev.filter((l) => l !== level) : [...prev, level]))
              }
              className={cn(
                "cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium capitalize transition-colors max-md:min-h-9 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                on ? "border-primary/40 bg-primary/10" : "border-border/70 text-muted-foreground line-through opacity-70",
              )}
            >
              {level} {counts[level]}
            </button>
          );
        })}
      </div>

      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Only lines that contain…"
        aria-label="Only lines that contain"
        className="text-xs"
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <Label className="flex items-center gap-2 text-xs font-normal">
          <Switch checked={masked} onCheckedChange={setMasked} /> Hide tokens and emails
        </Label>
        {hasJson && (
          <Label className="flex items-center gap-2 text-xs font-normal">
            <Switch checked={table} onCheckedChange={setTable} /> JSON lines as a table
          </Label>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={matching.length === 0}
          onClick={() => void copyToClipboard(hide(matching.map((line) => line.raw).join("\n")), "Lines")}
          className="ml-auto h-7 cursor-pointer gap-1 text-xs"
        >
          <Copy className="size-3" /> Copy {matching.length.toLocaleString()} line{matching.length === 1 ? "" : "s"}
        </Button>
      </div>

      <div className="np-scrollbar max-h-[60vh] overflow-auto rounded-lg border border-border/70 bg-muted/25">
        {shown.length === 0 ? (
          <p className="px-3 py-4 text-xs text-muted-foreground">
            {lines.length === 0 ? "Paste a log above to start." : "No line matches these filters."}
          </p>
        ) : asTable ? (
          <LogTable lines={shown} hide={hide} />
        ) : (
          <ol className="font-mono text-[11px] leading-relaxed">
            {shown.map((line) => (
              <li key={line.number} className="flex gap-3 px-2 hover:bg-accent/40">
                <span className="w-9 shrink-0 text-right text-muted-foreground select-none">{line.number}</span>
                <span className={cn("min-w-0 break-words whitespace-pre-wrap", LEVEL_COLORS[line.level])}>
                  {hide(line.raw)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      {matching.length > MAX_ROWS && (
        <p className="text-xs text-muted-foreground">
          Showing the first {MAX_ROWS.toLocaleString()} of {matching.length.toLocaleString()} lines. Use the filters to
          narrow it down. Copy takes all of them.
        </p>
      )}
    </div>
  );
}
