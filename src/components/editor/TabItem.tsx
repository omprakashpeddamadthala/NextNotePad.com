"use client";

import { X, Pin, FileDiff, FileDown, Printer, FileClock } from "lucide-react";
import { createElement } from "react";
import { getFileIcon } from "@/lib/fileIcons";
import { cn } from "@/lib/utils";
import { isDiskFile } from "@/services/disk/diskText";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import type { Tab, WorkspaceNode } from "@/types/file";
import { useTabsStore } from "@/store/tabsStore";
import { useDiffViewStore } from "@/store/diffViewStore";
import { downloadNote } from "@/services/noteExport/downloadNote";
import { printNote } from "@/services/noteExport/printNote";
import { useVersionHistoryStore } from "@/store/versionHistoryStore";

interface TabItemProps {
  tab: Tab;
  node: WorkspaceNode | undefined;
  isActive: boolean;
  isDirty: boolean;
  index: number;
  onActivate: () => void;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: () => void;
}

export function TabItem({
  tab,
  node,
  isActive,
  isDirty,
  index,
  onActivate,
  onDragStart,
  onDragOver,
  onDrop,
}: TabItemProps) {
  const closeTab = useTabsStore((s) => s.closeTab);
  const closeOthers = useTabsStore((s) => s.closeOthers);
  const closeLeft = useTabsStore((s) => s.closeLeft);
  const closeRight = useTabsStore((s) => s.closeRight);
  const pinTab = useTabsStore((s) => s.pinTab);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          draggable
          onDragStart={() => onDragStart(index)}
          onDragOver={(e) => {
            e.preventDefault();
            onDragOver(index);
          }}
          onDrop={onDrop}
          onClick={onActivate}
          onAuxClick={(e) => {
            if (e.button === 1) closeTab(tab.id);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onActivate();
            } else if (e.key === "Delete" || e.key === "Backspace") {
              e.preventDefault();
              closeTab(tab.id);
            }
          }}
          role="tab"
          tabIndex={0}
          aria-selected={isActive}
          data-tab-id={tab.id}
          className={cn(
            "focus-visible:ring-ring/30 focus-visible:ring-1 focus-visible:outline-none focus-visible:ring-inset",
            "np-tab group relative flex min-w-0 shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-[12.5px] transition-all duration-150 select-none sm:gap-2 sm:px-3.5",
            isActive
              ? "np-tab-active text-foreground font-medium"
              : "text-muted-foreground hover:text-foreground hover:bg-[var(--np-menu-hover)]/45",
          )}
          title={node?.path}
        >
          {tab.pinned && (
            <Pin className="text-primary size-2.5 shrink-0 fill-current opacity-70" />
          )}
          {createElement(getFileIcon(node?.name ?? "file.txt"), {
            className: "size-3.5 shrink-0 opacity-75 transition-opacity group-hover:opacity-100",
          })}
          <span className="max-w-36 truncate">{node?.name ?? "Untitled"}</span>
          <span className="relative ml-0.5 flex size-3.5 shrink-0 items-center justify-center">
            {isDirty && (
              <span
                className="bg-primary size-1.5 rounded-full group-hover:hidden"
                aria-label="Unsaved changes"
              />
            )}
            <button
              type="button"
              aria-label={`Close ${node?.name ?? "tab"}`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className={cn(
                "hover:bg-destructive/12 hover:text-destructive focus-visible:ring-ring absolute inset-0 flex items-center justify-center rounded-sm transition-all duration-100 focus-visible:opacity-100 focus-visible:ring-1 focus-visible:outline-none active:scale-95",
                isDirty
                  ? "hidden group-hover:flex focus-visible:flex [@media(hover:none)]:flex"
                  : "opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
              )}
            >
              <X className="size-2.5" />
            </button>
          </span>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContextMenuItem onSelect={() => pinTab(tab.id, !tab.pinned)}>
          {tab.pinned ? "Unpin Tab" : "Pin Tab"}
        </ContextMenuItem>
        <ContextMenuSeparator />
        {!isDiskFile(tab.fileId) && (
          <ContextMenuItem onSelect={() => useVersionHistoryStore.getState().openFor(tab.fileId)}>
            <FileClock /> Version History…
          </ContextMenuItem>
        )}
        <ContextMenuItem onSelect={() => void downloadNote(tab.fileId)}>
          <FileDown /> Download
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => void printNote(tab.fileId)}>
          <Printer /> Print…
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => closeTab(tab.id)}>
          Close
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => closeOthers(tab.id)}>
          Close Others
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => closeLeft(tab.id)}>
          Close to the Left
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => closeRight(tab.id)}>
          Close to the Right
        </ContextMenuItem>
        {!isActive && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem
              onSelect={() => {
                const activeTabId = useTabsStore.getState().activeTabId;
                if (activeTabId)
                  useDiffViewStore.getState().openDiff(activeTabId, tab.id);
              }}
            >
              <FileDiff /> Compare with Active Tab
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
