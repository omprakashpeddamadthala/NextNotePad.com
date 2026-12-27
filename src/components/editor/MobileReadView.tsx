"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, PenLine } from "lucide-react";
import { SkeletonText } from "@/components/ui/skeleton";
import { MobileSelectionBar } from "./MobileSelectionBar";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useUIStore } from "@/store/uiStore";
import { useLiveNoteText } from "@/hooks/useLiveNoteText";
import { copyNote, copyText } from "@/services/copyNote";
import { countWords } from "@/services/textTools/textTools";

interface MobileReadViewProps {
  fileId: string;
}

/**
 * Plain-text reading view for phones: crisp prose typography, live sync with
 * unsaved edits, native long-press selection, and a floating Copy bar.
 */
export function MobileReadView({ fileId }: MobileReadViewProps) {
  const name = useWorkspaceStore((s) => s.nodes[fileId]?.name ?? "");
  const toggleMobileReadMode = useUIStore((s) => s.toggleMobileReadMode);
  const { text: content, failed } = useLiveNoteText(fileId, 150);

  const bodyRef = useRef<HTMLDivElement>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [selectedText, setSelectedText] = useState("");

  useEffect(() => {
    function handleSelectionChange() {
      const sel = window.getSelection();
      const container = bodyRef.current;
      if (!sel || sel.isCollapsed || !container) {
        setSelectedText("");
        return;
      }
      const anchorInside =
        sel.anchorNode && container.contains(sel.anchorNode);
      const focusInside =
        sel.focusNode && container.contains(sel.focusNode);
      if (anchorInside || focusInside) {
        setSelectedText(sel.toString());
      } else {
        setSelectedText("");
      }
    }

    document.addEventListener("selectionchange", handleSelectionChange);
    return () =>
      document.removeEventListener("selectionchange", handleSelectionChange);
  }, []);

  if (failed) {
    return (
      <div className="text-muted-foreground flex h-full items-center justify-center px-6 text-center text-sm">
        Couldn&apos;t load this note. Switch to Edit and try again.
      </div>
    );
  }

  if (content === null) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-5">
        <SkeletonText lines={10} />
      </div>
    );
  }

  const wordCount = countWords(content);
  const readTimeMin = Math.max(1, Math.ceil(wordCount / 200));

  async function handleCopyAll() {
    const ok = await copyNote(fileId);
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1200);
    }
  }

  function handleSelectAllInBody() {
    const container = bodyRef.current;
    const sel = window.getSelection();
    if (!container || !sel) return;
    const range = document.createRange();
    range.selectNodeContents(container);
    sel.removeAllRanges();
    sel.addRange(range);
    setSelectedText(sel.toString());
  }

  function handleClearSelection() {
    window.getSelection()?.removeAllRanges();
    setSelectedText("");
  }

  return (
    <div className="relative h-full">
      <article
        aria-label={`Reading ${name}`}
        className="np-scrollbar animate-in fade-in h-full overflow-y-auto overscroll-contain duration-200"
      >
        <div className="mx-auto max-w-2xl px-5 pt-4 pb-24">
          <div className="border-border/50 text-muted-foreground mb-4 flex items-center justify-between gap-3 border-b pb-3 text-[11px] font-medium tracking-wide uppercase">
            <span className="truncate tabular-nums">
              {wordCount.toLocaleString()} word{wordCount === 1 ? "" : "s"} ·{" "}
              {content.length.toLocaleString()} chars
              {wordCount > 20 ? ` · ${readTimeMin}m read` : ""}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyAll()}
              className="text-primary active:bg-primary/10 flex h-8 shrink-0 touch-manipulation items-center gap-1.5 rounded-full px-3 text-xs font-medium normal-case transition-colors duration-150"
            >
              {copiedAll ? (
                <Check className="size-3.5 text-emerald-500" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copiedAll ? "Copied" : "Copy all"}
            </button>
          </div>

          {content === "" ? (
            <div className="flex flex-col items-start gap-3 py-4">
              <p className="text-muted-foreground text-sm">
                This note is empty.
              </p>
              <button
                type="button"
                onClick={toggleMobileReadMode}
                className="border-border/70 bg-card text-foreground active:bg-accent flex h-9 touch-manipulation items-center gap-1.5 rounded-full border px-4 text-xs font-medium shadow-raised transition-transform active:scale-95"
              >
                <PenLine className="text-primary size-3.5" />
                Tap to write
              </button>
            </div>
          ) : (
            <div
              ref={bodyRef}
              className="text-foreground selection:bg-primary/25 text-[16px] leading-[1.75] break-words whitespace-pre-wrap select-text"
            >
              {content}
            </div>
          )}
        </div>
      </article>

      <MobileSelectionBar
        selectionLength={selectedText.length}
        selectionWords={selectedText ? countWords(selectedText) : 0}
        totalLength={content.length}
        canEdit={false}
        onCopy={() => copyText(selectedText, "Selection copied")}
        onSelectAll={handleSelectAllInBody}
        onClearSelection={handleClearSelection}
      />
    </div>
  );
}
