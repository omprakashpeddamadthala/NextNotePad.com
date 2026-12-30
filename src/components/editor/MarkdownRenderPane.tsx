"use client";

import { SkeletonText } from "@/components/ui/skeleton";
import { LoadFailure } from "@/components/ui/load-failure";
import { cn } from "@/lib/utils";
import { NOTE_HREF, TAG_HREF } from "@/lib/markdown/renderMarkdown";
import { copyText } from "@/services/copyNote";
import { openNoteLink, showTag } from "@/services/noteLinks/noteLinks";

interface MarkdownRenderPaneProps {
  state: "loading" | "error" | "ready";
  error?: unknown;
  html?: string;
  /** The note being shown, so its links look in the same folder first. */
  fileId?: string;
  onRetry: () => void;
  skeletonBodyLines?: number;
  centered?: boolean;
  className?: string;
}

export function MarkdownRenderPane({
  state,
  error,
  html,
  fileId,
  onRetry,
  skeletonBodyLines = 6,
  centered = false,
  className,
}: MarkdownRenderPaneProps) {
  if (state === "error") {
    return (
      <LoadFailure error={error} onRetry={onRetry} className={className} />
    );
  }

  if (state === "loading") {
    return (
      <div
        className={cn(
          "animate-in fade-in space-y-4 duration-150 w-full",
          centered ? "mx-auto max-w-3xl" : "max-w-none",
          className,
        )}
      >
        <SkeletonText lines={2} className="max-w-[55%]" />
        <SkeletonText lines={skeletonBodyLines} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "np-markdown-preview np-print-target animate-in fade-in duration-200 w-full",
        centered ? "mx-auto max-w-3xl" : "max-w-none",
        className,
      )}
      onClick={(e) => {
        const target = e.target as Element;
        const copyButton = target.closest(".np-copy-code");
        if (copyButton) {
          const code = copyButton.parentElement?.querySelector("pre")?.textContent ?? "";
          // Without the last line break, so pasting into a terminal does not run it yet.
          void copyText(code.replace(/\n$/, ""), "Code copied");
          return;
        }
        const link = target.closest("a");
        const href = link?.getAttribute("href");
        if (!link || !href) return;
        if (href.startsWith(NOTE_HREF)) {
          e.preventDefault();
          void openNoteLink(decodeURIComponent(href.slice(NOTE_HREF.length)), fileId ?? null);
          return;
        }
        if (href.startsWith(TAG_HREF)) {
          e.preventDefault();
          showTag(decodeURIComponent(href.slice(TAG_HREF.length)));
          return;
        }
        if (href.startsWith("#")) return;
        // In a new tab, so the editor and any unsaved work stay put.
        e.preventDefault();
        window.open(link.href, "_blank", "noopener,noreferrer");
      }}
      dangerouslySetInnerHTML={{ __html: html ?? "" }}
    />
  );
}
