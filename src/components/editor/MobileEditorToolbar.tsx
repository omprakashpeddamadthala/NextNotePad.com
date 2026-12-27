"use client";

import {
  Bold,
  Check,
  ClipboardPaste,
  Code2,
  Hash,
  IndentIncrease,
  List,
  ListChecks,
  Redo2,
  Search,
  TextCursorInput,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileEditorToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  isCode: boolean;
  findOpen: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onPaste: () => void;
  onSelectAll: () => void;
  onToggleFind: () => void;
  onTogglePrefix: (prefix: string) => void;
  onWrap: (before: string, after?: string) => void;
  onIndent: () => void;
  onDone: () => void;
}

/**
 * Keyboard accessory bar docked above the on-screen keyboard on mobile while
 * editing. Every edit button prevents pointer-down focus loss so the keyboard
 * and cursor stay seamlessly active.
 */
export function MobileEditorToolbar({
  canUndo,
  canRedo,
  isCode,
  findOpen,
  onUndo,
  onRedo,
  onPaste,
  onSelectAll,
  onToggleFind,
  onTogglePrefix,
  onWrap,
  onIndent,
  onDone,
}: MobileEditorToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Editor keyboard toolbar"
      className="np-frame border-border/70 animate-in fade-in slide-in-from-bottom-1 relative z-20 flex h-12 shrink-0 items-center gap-1 border-t px-1.5 pb-[env(safe-area-inset-bottom)] duration-150"
    >
      <div className="no-scrollbar flex min-w-0 flex-1 touch-pan-x items-center self-stretch gap-0.5 overflow-x-auto py-1 pr-1 [mask-image:linear-gradient(to_right,black_92%,transparent_100%)]">
        <ToolIconButton
          icon={Undo2}
          label="Undo"
          disabled={!canUndo}
          onClick={onUndo}
        />
        <ToolIconButton
          icon={Redo2}
          label="Redo"
          disabled={!canRedo}
          onClick={onRedo}
        />

        <div className="bg-border/70 mx-0.5 h-5 w-px shrink-0" />

        <ToolChip
          icon={ClipboardPaste}
          label="Paste"
          onClick={onPaste}
        />
        <ToolChip
          icon={TextCursorInput}
          label="All"
          onClick={onSelectAll}
        />
        <ToolIconButton
          icon={Search}
          label="Find"
          active={findOpen}
          onClick={onToggleFind}
        />

        <div className="bg-border/70 mx-0.5 h-5 w-px shrink-0" />

        {isCode ? (
          <>
            <ToolIconButton
              icon={IndentIncrease}
              label="Indent"
              onClick={onIndent}
            />
            <TextChip label="{ }" onClick={() => onWrap("{", "}")} />
            <TextChip label="[ ]" onClick={() => onWrap("[", "]")} />
            <TextChip label="( )" onClick={() => onWrap("(", ")")} />
            <TextChip label='""' onClick={() => onWrap('"', '"')} />
          </>
        ) : (
          <>
            <ToolIconButton
              icon={ListChecks}
              label="Checklist"
              onClick={() => onTogglePrefix("- [ ] ")}
            />
            <ToolIconButton
              icon={List}
              label="Bullet list"
              onClick={() => onTogglePrefix("- ")}
            />
            <ToolIconButton
              icon={Hash}
              label="Heading"
              onClick={() => onTogglePrefix("# ")}
            />
            <ToolIconButton
              icon={Bold}
              label="Bold"
              onClick={() => onWrap("**")}
            />
            <ToolIconButton
              icon={Code2}
              label="Inline code"
              onClick={() => onWrap("`")}
            />
            <ToolIconButton
              icon={IndentIncrease}
              label="Indent"
              onClick={onIndent}
            />
          </>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(e) => e.preventDefault()}
        onClick={onDone}
        className="bg-primary text-primary-foreground relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] flex h-8.5 shrink-0 touch-manipulation items-center gap-1 rounded-full px-3.5 text-xs font-semibold shadow-key transition-transform duration-100 active:scale-95"
      >
        <Check className="size-3.5" />
        Done
      </button>
    </div>
  );
}

function ToolIconButton({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: typeof Undo2;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] flex size-8.5 shrink-0 touch-manipulation items-center justify-center rounded-xl transition-[background-color,transform] duration-100 active:scale-95 disabled:opacity-35",
        active
          ? "bg-primary/15 text-primary"
          : "text-foreground active:bg-accent",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

function ToolChip({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof ClipboardPaste;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="border-border/70 bg-background/80 text-foreground active:bg-accent shadow-raised active:shadow-sunken relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] flex h-8.5 shrink-0 touch-manipulation items-center gap-1 rounded-xl border px-2 text-[11.5px] font-medium whitespace-nowrap transition-transform duration-100 active:scale-95"
    >
      <Icon className="text-primary size-3.5 shrink-0" />
      {label}
    </button>
  );
}

function TextChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="border-border/70 bg-background/80 text-foreground active:bg-accent shadow-raised active:shadow-sunken relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] flex h-8.5 min-w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl border px-2 font-mono text-xs font-medium transition-transform duration-100 active:scale-95"
    >
      {label}
    </button>
  );
}
