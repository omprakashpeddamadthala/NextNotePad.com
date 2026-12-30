"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Copy, FileInput, FilePlus2, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { JsonInputError } from "@/services/devTools/jsonTools";
import type { DevToolDef, DevToolMode, DevToolTransformAction } from "@/services/devTools/registry";
import {
  copyToClipboard,
  getActiveNoteContent,
  insertIntoActiveOrNewNote,
  openOutputAsNewTab,
} from "./editorBridge";
import { useKeptState } from "./useKeptState";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface TransformResult {
  output: string;
  error: unknown;
}

const EMPTY_RESULT: TransformResult = { output: "", error: null };

/** Runs the chosen conversion on every change, so old output never sits beside new input. */
function useTransformResult(run: DevToolTransformAction["run"], input: string, query: string): TransformResult {
  const attempt = useMemo(() => {
    try {
      return { value: run(input, query), error: null };
    } catch (error) {
      return { value: "", error };
    }
  }, [run, input, query]);
  const [settled, setSettled] = useState<(TransformResult & { attempt: unknown }) | null>(null);

  useEffect(() => {
    if (typeof attempt.value === "string") return;
    let cancelled = false;
    attempt.value.then(
      (output) => !cancelled && setSettled({ attempt, output, error: null }),
      (error: unknown) => !cancelled && setSettled({ attempt, output: "", error }),
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (typeof attempt.value === "string") return { output: attempt.value, error: attempt.error };
  return settled?.attempt === attempt ? settled : EMPTY_RESULT;
}

export function TransformToolPanel({ tool }: { tool: DevToolDef }) {
  const modes: DevToolMode[] = tool.modes ?? [
    { label: tool.title, keywords: [], sampleInput: tool.sampleInput ?? "", transforms: tool.transforms ?? [] },
  ];
  const [input, setInput] = useKeptState(`${tool.id}.input`, modes[0].sampleInput);
  const [activeAction, setActiveAction] = useKeptState(`${tool.id}.action`, modes[0].transforms[0].label);
  const mode = modes.find((m) => m.transforms.some((t) => t.label === activeAction)) ?? modes[0];
  const [query, setQuery] = useKeptState(`${tool.id}.query`, modes.find((m) => m.query)?.query?.initial ?? "");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Lets typing stay ahead of the conversion when the input is large.
  const deferredInput = useDeferredValue(input);
  const active = mode.transforms.find((t) => t.label === activeAction) ?? mode.transforms[0];
  const result = useTransformResult(active.run, deferredInput, query);
  const output = result.output;
  const error = input.trim() ? result.error : null;
  const canUseOutput = Boolean(output) && deferredInput === input;

  function openMode(next: DevToolMode) {
    // An untouched example is swapped for one that suits the new mode. Your own text stays.
    if (modes.some((m) => m.sampleInput === input)) setInput(next.sampleInput);
    setActiveAction(next.transforms[0].label);
  }

  function goToError(offset: number) {
    const el = inputRef.current;
    if (!el) return;
    // Text loaded from a note may have Windows line endings, which a textarea counts as one character.
    const start = input.slice(0, offset).replace(/\r\n/g, "\n").length;
    // Browsers scroll to the caret on focus, so select first.
    el.blur();
    el.setSelectionRange(start, Math.min(start + 1, el.value.length));
    el.focus();
  }

  async function loadFromNote() {
    const active = await getActiveNoteContent();
    if (!active) {
      toast.info("Open an unlocked note first to load its text.");
      return;
    }
    setInput(active.content);
    toast.success(`Loaded ${active.name}`);
  }

  return (
    <div className="space-y-4">
      {modes.length > 1 && (
        <div role="group" aria-label="Mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1 shadow-sunken">
          {modes.map((m) => (
            <button
              key={m.label}
              type="button"
              aria-pressed={m === mode}
              onClick={() => openMode(m)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors max-md:min-h-9 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                m === mode ? "bg-primary/12 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {mode.query && (
        <div className="max-w-md space-y-1">
          <Label htmlFor={`${tool.id}-query`} className="text-xs">
            {mode.query.label}
          </Label>
          <Input
            id={`${tool.id}-query`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="font-mono text-xs"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {mode.transforms.map((t) => (
          <Button
            key={t.label}
            type="button"
            size="sm"
            variant={active.label === t.label ? "default" : "outline"}
            onClick={() => setActiveAction(t.label)}
            className="h-7 text-xs cursor-pointer"
          >
            {t.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Input
            </span>
            <div className="flex flex-wrap items-center">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void loadFromNote()}
                className="in-data-standalone:hidden h-6 gap-1 px-2 text-[11px] cursor-pointer"
                title="Load text from the currently open note"
              >
                <FileInput className="size-3" />
                From Note
              </Button>
              {mode.sampleInput && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setInput(mode.sampleInput);
                  }}
                  className="h-6 gap-1 px-2 text-[11px] cursor-pointer"
                >
                  <RotateCcw className="size-3" />
                  Sample
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setInput("");
                }}
                className="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive cursor-pointer"
              >
                <Trash2 className="size-3" />
                Clear
              </Button>
            </div>
          </div>

          <Textarea
            ref={inputRef}
            value={input}
            aria-label="Input"
            aria-invalid={Boolean(error)}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste or type input here…"
            className="min-h-36 @2xl:min-h-64 font-mono text-xs leading-relaxed bg-background/80 np-scrollbar"
          />
          {error !== null && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs text-destructive"
            >
              <span>{error instanceof Error ? error.message : "Could not process input."}</span>
              {error instanceof JsonInputError && (
                <button
                  type="button"
                  onClick={() => goToError(error.offset)}
                  className="cursor-pointer font-semibold underline underline-offset-2"
                >
                  Go to error
                </button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Output
            </span>
            <div className="flex flex-wrap items-center">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!canUseOutput}
                onClick={() => {
                  setInput(output);
                }}
                className="h-6 gap-1 px-2 text-[11px] cursor-pointer"
                title="Move output back into input"
              >
                <ArrowLeftRight className="size-3" />
                Swap
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!canUseOutput}
                onClick={() => void copyToClipboard(output)}
                className="h-6 gap-1 px-2 text-[11px] cursor-pointer"
              >
                <Copy className="size-3" />
                Copy
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!canUseOutput}
                onClick={() => void insertIntoActiveOrNewNote(output, `${tool.id}.txt`)}
                className="in-data-expanded:hidden in-data-standalone:hidden h-6 gap-1 px-2 text-[11px] cursor-pointer"
              >
                <FileInput className="size-3" />
                Insert
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!canUseOutput}
                onClick={() => void openOutputAsNewTab(`${tool.id}.txt`, output)}
                className="in-data-standalone:hidden h-6 gap-1 px-2 text-[11px] cursor-pointer"
              >
                <FilePlus2 className="size-3" />
                New Tab
              </Button>
            </div>
          </div>

          <Textarea
            value={output}
            readOnly
            aria-label="Output"
            placeholder="Output will appear here…"
            className="min-h-36 @2xl:min-h-64 font-mono text-xs leading-relaxed bg-muted/35 np-scrollbar"
          />
        </div>
      </div>
    </div>
  );
}
