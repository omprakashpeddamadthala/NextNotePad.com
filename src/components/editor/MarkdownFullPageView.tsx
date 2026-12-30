"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, FileText, Pencil, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownRenderPane } from "./MarkdownRenderPane";
import { MobileSelectionBar } from "./MobileSelectionBar";
import { isDiskFile } from "@/services/disk/diskText";
import { useNode } from "@/store/diskFilesStore";
import { useTabsStore } from "@/store/tabsStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useMarkdownFullPageViewStore } from "@/store/markdownFullPageViewStore";
import { useUIStore } from "@/store/uiStore";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { getActiveRepository } from "@/services/storage/activeRepository";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { useRenderedMarkdown } from "@/hooks/useRenderedMarkdown";
import { Backlinks } from "./Backlinks";
import { RunbookBar } from "./RunbookBar";
import { copyText } from "@/services/copyNote";
import { countWords } from "@/services/textTools/textTools";

interface MarkdownFullPageViewProps {
  fileId: string;
  onEdit?: () => void;
  showClose?: boolean;
}

async function readCurrentContent(fileId: string): Promise<string> {
  const existing = modelRegistry.getModel(fileId);
  if (existing) return existing.getValue();
  return getActiveRepository().readFileContent(fileId);
}

export function MarkdownFullPageView({
  fileId,
  onEdit,
  showClose = false,
}: MarkdownFullPageViewProps) {
  const closeFullPage = useMarkdownFullPageViewStore((s) => s.closeFullPage);
  const openTab = useTabsStore((s) => s.openTab);
  const addRecent = useRecentFilesStore((s) => s.addRecent);
  const setMarkdownEditing = useUIStore((s) => s.setMarkdownEditing);
  const node = useNode(fileId);
  const isMobile = useIsMobile();
  const paneRef = useRef<HTMLDivElement>(null);

  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [copied, setCopied] = useState(false);
  const [selectedText, setSelectedText] = useState("");

  useEffect(() => {
    if (!isMobile) return;
    function onSelectionChange() {
      const sel = window.getSelection();
      const el = paneRef.current;
      if (!sel || sel.isCollapsed || !el) {
        setSelectedText("");
        return;
      }
      const inside =
        (sel.anchorNode && el.contains(sel.anchorNode)) ||
        (sel.focusNode && el.contains(sel.focusNode));
      setSelectedText(inside ? sel.toString() : "");
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () =>
      document.removeEventListener("selectionchange", onSelectionChange);
  }, [isMobile]);

  async function handleCopy() {
    if (!content) return;
    const ok = await copyText(content, "Entire Markdown file copied to clipboard");
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleEdit() {
    if (onEdit) {
      onEdit();
    } else {
      setMarkdownEditing(fileId, true);
      openTab(fileId);
      addRecent(fileId);
      closeFullPage();
    }
  }

  useEffect(() => {
    let cancelled = false;
    void readCurrentContent(fileId)
      .then((c) => {
        if (!cancelled) setContent(c);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [fileId, reloadNonce]);

  const { html, fields, missing } = useRenderedMarkdown(content);

  const words = useMemo(() => {
    if (!content) return 0;
    return content.trim().split(/\s+/).filter(Boolean).length;
  }, [content]);

  const readTimeMin = useMemo(() => Math.max(1, Math.ceil(words / 200)), [words]);

  if (!node) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <p>That file isn&rsquo;t open anymore.</p>
        <Button size="sm" variant="outline" onClick={closeFullPage}>
          <X className="size-3.5" /> Close
        </Button>
      </div>
    );
  }

  if (node.type === "file" && node.locked) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <p>&ldquo;{node.name}&rdquo; is locked — unlock it first to view it.</p>
        <Button size="sm" variant="outline" onClick={closeFullPage}>
          <X className="size-3.5" /> Close
        </Button>
      </div>
    );
  }

  return (
    <div className="@container relative flex h-full w-full flex-col overflow-hidden bg-background select-text">
      <div className="flex h-11 shrink-0 items-center justify-between border-b bg-[var(--np-toolbar-bg)] px-3 text-xs sm:h-9">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="size-3.5 shrink-0 text-primary" />
          <span className="truncate font-semibold text-foreground">{node.name}</span>
          <span className="hidden @xl:inline-flex shrink-0 whitespace-nowrap rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-medium text-primary">
            MD Viewer
          </span>
          <span className="hidden @2xl:inline shrink-0 whitespace-nowrap text-muted-foreground text-[11px]">
            {words} words • {readTimeMin} min read
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 px-2.5 text-xs font-medium cursor-pointer touch-manipulation border-border/70 hover:bg-accent/60 sm:h-7"
            onClick={handleEdit}
            title="Edit Markdown Source (Raw)"
          >
            <Pencil className="size-3 text-primary" />
            <span>Edit<span className="hidden @lg:inline"> Source</span></span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 px-2.5 text-xs font-medium cursor-pointer touch-manipulation border-border/70 hover:bg-accent/60 sm:h-7"
            disabled={content === null || error !== null}
            onClick={handleCopy}
            title="Entire MD file to copy"
          >
            {copied ? (
              <Check className="size-3 text-emerald-500" />
            ) : (
              <Copy className="size-3 text-primary" />
            )}
            <span>{copied ? "Copied" : "Copy"}<span className="hidden @lg:inline">{copied ? "" : " MD"}</span></span>
          </Button>

          <Button
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 px-2 text-xs font-medium cursor-pointer touch-manipulation text-muted-foreground hover:text-foreground hover:bg-accent/60 sm:h-7"
            disabled={content === null || error !== null}
            onClick={() => window.print()}
            title="Download PDF / Print"
          >
            <Printer className="size-3" />
            <span className="hidden @lg:inline">PDF</span>
          </Button>

          {showClose && (
            <Button
              size="sm"
              variant="ghost"
              className="h-8 px-2 text-xs cursor-pointer touch-manipulation text-muted-foreground hover:text-foreground sm:h-7"
              onClick={closeFullPage}
              title="Close Full Page"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      <RunbookBar fields={fields} missing={missing} />
      <div
        ref={paneRef}
        className="np-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-24 w-full sm:p-6"
      >
        <MarkdownRenderPane
          state={error ? "error" : content === null ? "loading" : "ready"}
          error={error}
          html={html}
          fileId={fileId}
          skeletonBodyLines={8}
          centered={false}
          className="w-full max-w-none"
          onRetry={() => {
            setError(null);
            setReloadNonce((n) => n + 1);
          }}
        />
        {content !== null && !isDiskFile(fileId) && <Backlinks key={fileId} fileId={fileId} />}
      </div>

      {isMobile && (
        <MobileSelectionBar
          selectionLength={selectedText.length}
          selectionWords={selectedText ? countWords(selectedText) : 0}
          canEdit={false}
          onCopy={() => copyText(selectedText, "Selection copied")}
          onClearSelection={() => {
            window.getSelection()?.removeAllRanges();
            setSelectedText("");
          }}
        />
      )}
    </div>
  );
}
