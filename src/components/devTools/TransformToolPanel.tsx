"use client";

import { useState } from "react";
import { ArrowLeftRight, Copy, FileInput, FilePlus2, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { DevToolDef } from "@/services/devTools/registry";
import {
  copyToClipboard,
  getActiveNoteContent,
  insertIntoActiveOrNewNote,
  openOutputAsNewTab,
} from "./editorBridge";
import { toast } from "sonner";

export function TransformToolPanel({ tool }: { tool: DevToolDef }) {
  const transforms = tool.transforms ?? [];
  const initialInput = tool.sampleInput ?? "";
  const [input, setInput] = useState(initialInput);
  const [output, setOutput] = useState<string>(() => {
    if (!initialInput || transforms.length === 0) return "";
    try {
      const res = transforms[0].run(initialInput);
      return typeof res === "string" ? res : "";
    } catch {
      return "";
    }
  });
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<string>(transforms[0]?.label ?? "");

  async function runTransform(label: string, fn: (s: string) => string | Promise<string>) {
    setActiveAction(label);
    setError(null);
    try {
      const result = await fn(input);
      setOutput(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process input.");
    }
  }

  async function loadFromNote() {
    const active = await getActiveNoteContent();
    if (!active) {
      toast.info("Open an unlocked note first to load its text.");
      return;
    }
    setInput(active.content);
    setError(null);
    toast.success(`Loaded ${active.name}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {transforms.map((t) => (
          <Button
            key={t.label}
            type="button"
            size="sm"
            variant={activeAction === t.label ? "default" : "outline"}
            onClick={() => void runTransform(t.label, t.run)}
            className="h-7 text-xs cursor-pointer"
          >
            {t.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Input
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void loadFromNote()}
                className="h-6 gap-1 px-2 text-[11px] cursor-pointer"
                title="Load text from the currently open note"
              >
                <FileInput className="size-3" />
                From Note
              </Button>
              {tool.sampleInput && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setInput(tool.sampleInput ?? "");
                    setError(null);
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
                  setOutput("");
                  setError(null);
                }}
                className="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive cursor-pointer"
              >
                <Trash2 className="size-3" />
                Clear
              </Button>
            </div>
          </div>

          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste or type input here…"
            className="min-h-64 font-mono text-xs leading-relaxed bg-background/80 np-scrollbar"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Output
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!output}
                onClick={() => {
                  setInput(output);
                  setError(null);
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
                disabled={!output}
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
                disabled={!output}
                onClick={() => void insertIntoActiveOrNewNote(output, `${tool.id}.txt`)}
                className="h-6 gap-1 px-2 text-[11px] cursor-pointer"
              >
                <FileInput className="size-3" />
                Insert
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!output}
                onClick={() => void openOutputAsNewTab(`${tool.id}.txt`, output)}
                className="h-6 gap-1 px-2 text-[11px] cursor-pointer"
              >
                <FilePlus2 className="size-3" />
                New Tab
              </Button>
            </div>
          </div>

          <Textarea
            value={output}
            readOnly
            placeholder="Output will appear here…"
            className="min-h-64 font-mono text-xs leading-relaxed bg-muted/35 np-scrollbar"
          />
          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
