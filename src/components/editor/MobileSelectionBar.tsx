"use client";

import { useState } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
  Scissors,
  TextCursorInput,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileSelectionBarProps {
  selectionLength: number;
  selectionWords?: number;
  totalLength?: number;
  canEdit?: boolean;
  onCut?: () => void;
  onCopy: () => Promise<boolean> | boolean | void;
  onPaste?: () => void;
  onSelectAll?: () => void;
  onClearSelection?: () => void;
  className?: string;
}

/**
 * Native-style floating selection action pill for mobile editing and reading.
 * Uses onPointerDown={e => e.preventDefault()} on every action so tapping never
 * collapses the active selection before the command runs.
 */
export function MobileSelectionBar({
  selectionLength,
  selectionWords,
  totalLength,
  canEdit = false,
  onCut,
  onCopy,
  onPaste,
  onSelectAll,
  onClearSelection,
  className,
}: MobileSelectionBarProps) {
  const [copiedFlash, setCopiedFlash] = useState(false);

  if (selectionLength <= 0) return null;

  const canSelectAll =
    Boolean(onSelectAll) &&
    (totalLength === undefined || selectionLength < totalLength);

  async function handleCopy() {
    const result = await onCopy();
    if (result !== false) {
      setCopiedFlash(true);
      window.setTimeout(() => setCopiedFlash(false), 1100);
    }
  }

  const countLabel =
    selectionWords && selectionWords > 1
      ? `${selectionWords}w · ${selectionLength}c`
      : `${selectionLength} char${selectionLength === 1 ? "" : "s"}`;

  return (
    <div
      role="toolbar"
      aria-label="Selection actions"
      className={cn(
        "border-border/80 bg-popover/95 animate-in fade-in slide-in-from-bottom-2 pointer-events-auto absolute bottom-3 left-1/2 z-30 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-2xl border p-1 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.32)] backdrop-blur-xl duration-150",
        className,
      )}
    >
      <span className="text-muted-foreground hidden shrink-0 px-2 text-[11px] font-medium tabular-nums sm:inline">
        {countLabel}
      </span>
      <span className="text-muted-foreground shrink-0 px-1.5 text-[11px] font-medium tabular-nums sm:hidden">
        {selectionLength}
      </span>

      <div className="bg-border/70 h-4 w-px shrink-0" />

      {canEdit && onCut && (
        <ActionPill
          icon={Scissors}
          label="Cut"
          onClick={onCut}
        />
      )}

      <ActionPill
        icon={copiedFlash ? Check : Copy}
        label={copiedFlash ? "Copied" : "Copy"}
        highlight
        active={copiedFlash}
        onClick={() => void handleCopy()}
      />

      {canEdit && onPaste && (
        <ActionPill
          icon={ClipboardPaste}
          label="Paste"
          onClick={onPaste}
        />
      )}

      {canSelectAll && onSelectAll && (
        <ActionPill
          icon={TextCursorInput}
          label="All"
          onClick={onSelectAll}
        />
      )}

      {onClearSelection && (
        <button
          type="button"
          aria-label="Clear selection"
          onPointerDown={(e) => e.preventDefault()}
          onClick={onClearSelection}
          className="text-muted-foreground active:bg-accent active:text-foreground flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-transform duration-100 active:scale-95"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function ActionPill({
  icon: Icon,
  label,
  highlight,
  active,
  onClick,
}: {
  icon: typeof Copy;
  label: string;
  highlight?: boolean;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex h-9 shrink-0 touch-manipulation items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium whitespace-nowrap transition-[background-color,transform] duration-100 active:scale-95",
        active
          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
          : highlight
            ? "bg-primary text-primary-foreground shadow-xs"
            : "text-foreground active:bg-accent",
      )}
    >
      <Icon className="size-3.5 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
