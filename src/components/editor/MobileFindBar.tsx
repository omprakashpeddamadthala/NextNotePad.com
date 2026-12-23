"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, Replace, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileFindBarProps {
  query: string;
  replaceQuery: string;
  showReplace: boolean;
  matchCount: number;
  activeIndex: number;
  focusTrigger: number;
  onQueryChange: (query: string) => void;
  onReplaceQueryChange: (replaceQuery: string) => void;
  onToggleReplace: () => void;
  onStepMatch: (delta: -1 | 1) => void;
  onReplaceCurrent: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

/** Touch-friendly Find & Replace bar for the mobile note editor. */
export function MobileFindBar({
  query,
  replaceQuery,
  showReplace,
  matchCount,
  activeIndex,
  focusTrigger,
  onQueryChange,
  onReplaceQueryChange,
  onToggleReplace,
  onStepMatch,
  onReplaceCurrent,
  onReplaceAll,
  onClose,
}: MobileFindBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusTrigger]);

  const countText = !query
    ? ""
    : matchCount === 0
      ? "0"
      : `${activeIndex + 1}/${matchCount}`;

  return (
    <div
      role="search"
      aria-label="Find and replace in note"
      className="border-border/70 bg-popover/95 animate-in fade-in slide-in-from-top-1 shrink-0 border-b px-3 py-2 backdrop-blur-xl duration-150"
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={showReplace ? "Hide replace" : "Show replace"}
          aria-expanded={showReplace}
          onClick={onToggleReplace}
          className={cn(
            "flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-colors",
            showReplace
              ? "bg-primary/12 text-primary"
              : "text-muted-foreground active:bg-accent",
          )}
        >
          <Replace className="size-4" />
        </button>

        <div className="relative flex min-w-0 flex-1 items-center">
          <Search className="text-muted-foreground pointer-events-none absolute left-2.5 size-3.5" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onStepMatch(e.shiftKey ? -1 : 1);
              } else if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder="Find in note…"
            aria-label="Find in note"
            className="border-border/70 bg-background focus:border-primary h-9 w-full rounded-xl border pr-12 pl-8 text-base outline-none sm:text-sm"
          />
          {countText && (
            <span
              className="text-muted-foreground pointer-events-none absolute right-2.5 text-[11px] font-medium tabular-nums"
              aria-live="polite"
            >
              {countText}
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label="Previous match"
          disabled={matchCount === 0}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => onStepMatch(-1)}
          className="text-foreground active:bg-accent flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-xl disabled:opacity-35"
        >
          <ChevronUp className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Next match"
          disabled={matchCount === 0}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => onStepMatch(1)}
          className="text-foreground active:bg-accent flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-xl disabled:opacity-35"
        >
          <ChevronDown className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Close find"
          onClick={onClose}
          className="text-muted-foreground active:bg-accent active:text-foreground flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-xl"
        >
          <X className="size-4" />
        </button>
      </div>

      {showReplace && (
        <div className="mt-2 flex items-center gap-1.5 pl-10.5">
          <input
            type="text"
            value={replaceQuery}
            onChange={(e) => onReplaceQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onReplaceCurrent();
              } else if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder="Replace with…"
            aria-label="Replace with"
            className="border-border/70 bg-background focus:border-primary h-9 min-w-0 flex-1 rounded-xl border px-3 text-base outline-none sm:text-sm"
          />
          <button
            type="button"
            disabled={matchCount === 0}
            onPointerDown={(e) => e.preventDefault()}
            onClick={onReplaceCurrent}
            className="border-border/70 bg-background active:bg-accent h-9 shrink-0 touch-manipulation rounded-xl border px-3 text-xs font-medium disabled:opacity-40"
          >
            Replace
          </button>
          <button
            type="button"
            disabled={matchCount === 0}
            onPointerDown={(e) => e.preventDefault()}
            onClick={onReplaceAll}
            className="bg-primary text-primary-foreground h-9 shrink-0 touch-manipulation rounded-xl px-3 text-xs font-medium disabled:opacity-40"
          >
            All
          </button>
        </div>
      )}
    </div>
  );
}
