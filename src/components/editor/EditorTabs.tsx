"use client";

import { createElement, useEffect, useRef, useState } from "react";
import {
  RotateCcw,
  Undo2,
  Redo2,
  Save,
  WrapText,
  Eye,
  Pencil,
  ListTree,
  Copy,
  Columns2,
  Plus,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { TabItem } from "./TabItem";
import { ToolbarButton } from "@/components/layout/ToolbarButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getFileIcon } from "@/lib/fileIcons";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useSettingsStore } from "@/store/settingsStore";
import { closeAllSpecialViews } from "@/services/specialViews";
import { useUIStore } from "@/store/uiStore";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { treeFormatFor } from "@/services/treeView/parseNote";
import { copyNote } from "@/services/copyNote";

export function EditorTabs() {
  const tabs = useTabsStore((s) => s.tabs);
  const activeTabId = useTabsStore((s) => s.activeTabId);
  const dirtyTabIds = useTabsStore((s) => s.dirtyTabIds);
  const setActiveTab = useTabsStore((s) => s.setActiveTab);
  const closeTab = useTabsStore((s) => s.closeTab);
  const reorderTabs = useTabsStore((s) => s.reorderTabs);
  const reopenClosed = useTabsStore((s) => s.reopenClosed);
  const closedStackLength = useTabsStore((s) => s.closedStack.length);
  const nodes = useWorkspaceStore((s) => s.nodes);
  const addRecent = useRecentFilesStore((s) => s.addRecent);

  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const treeViewVisible = useUIStore((s) => s.treeViewVisible);
  const treeViewLayout = useUIStore((s) => s.treeViewLayout);
  const toggleTreeViewLayout = useUIStore((s) => s.toggleTreeViewLayout);
  const setTreeViewVisible = useUIStore((s) => s.setTreeViewVisible);
  const isMobile = useIsMobile();
  // Phones always show the full tree, whatever layout was last used.
  const treeBeside = treeViewVisible && treeViewLayout === "side" && !isMobile;
  const markdownEditingFileIds = useUIStore((s) => s.markdownEditingFileIds);
  const setMarkdownEditing = useUIStore((s) => s.setMarkdownEditing);

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const activeNode = activeTab ? nodes[activeTab.fileId] : undefined;
  const isMarkdown =
    activeNode?.type === "file" &&
    (activeNode.language === "markdown" ||
      activeNode.name.toLowerCase().endsWith(".md") ||
      activeNode.name.toLowerCase().endsWith(".markdown"));

  const isEditingMarkdown = activeTab ? Boolean(markdownEditingFileIds[activeTab.fileId]) : false;

  const dragIndexRef = useRef<number | null>(null);
  const tabStripRef = useRef<HTMLDivElement>(null);
  const [, forceRerender] = useState(0);

  useEffect(() => {
    if (!activeTabId || !tabStripRef.current) return;
    const escapedId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(activeTabId) : activeTabId;
    const el = tabStripRef.current.querySelector<HTMLElement>(`[data-tab-id="${escapedId}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [activeTabId, tabs.length]);

  if (tabs.length === 0) return null;

  const hasTreeFormat =
    activeNode?.type === "file" &&
    !activeNode.locked &&
    Boolean(treeFormatFor(activeNode.language, activeNode.name));

  // On phones, MobileAppBar already shows the single active note's name, so hide
  // the redundant 1-tab strip unless there are multiple tabs or format actions.
  if (
    isMobile &&
    tabs.length === 1 &&
    !isMarkdown &&
    !hasTreeFormat &&
    closedStackLength === 0
  ) {
    return null;
  }

  const hasRightActions =
    tabs.length > 1 ||
    isMarkdown ||
    hasTreeFormat ||
    !isMobile ||
    closedStackLength > 0;

  return (
    <div
      role="tablist"
      aria-label="Open editor tabs"
      className="flex h-9.5 shrink-0 items-stretch border-b bg-[var(--np-tab-inactive-bg)] select-none"
      style={{ borderBottomColor: "var(--np-tab-border)" }}
    >
      <div
        ref={tabStripRef}
        onDoubleClick={(e) => {
          if (e.target === e.currentTarget) runAction("file.new");
        }}
        title="Double-click empty area to create a new file"
        className="no-scrollbar flex min-w-0 flex-1 items-stretch overflow-x-auto overflow-y-hidden"
      >
        {tabs.map((tab, index) => (
          <TabItem
            key={tab.id}
            tab={tab}
            node={nodes[tab.fileId]}
            isActive={tab.id === activeTabId}
            isDirty={Boolean(dirtyTabIds[tab.id])}
            index={index}
            onActivate={() => {
              closeAllSpecialViews();
              setActiveTab(tab.id);
              addRecent(tab.fileId);
            }}
            onDragStart={(i) => {
              dragIndexRef.current = i;
            }}
            onDragOver={() => forceRerender((n) => n + 1)}
            onDrop={() => {
              const from = dragIndexRef.current;
              if (from === null) return;
              const to = tabs.findIndex((t) => t.id === tab.id);
              if (from !== to) reorderTabs(from, to);
              dragIndexRef.current = null;
            }}
          />
        ))}
      </div>

      {hasRightActions && (
        <div
          className="flex shrink-0 items-center gap-0.5 border-l bg-[var(--np-tab-inactive-bg)] px-1.5 sm:px-2"
          style={{ borderColor: "var(--np-tab-border)" }}
        >
          {tabs.length > 1 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Switch open tabs (${tabs.length})`}
                  title={`All open tabs (${tabs.length})`}
                  className="text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-1"
                >
                  <span>{tabs.length}</span>
                  <ChevronDown className="size-3 opacity-80" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="text-[10px]">
                  Open Tabs ({tabs.length})
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {tabs.map((tab) => {
                  const node = nodes[tab.fileId];
                  const isActive = tab.id === activeTabId;
                  const isDirty = Boolean(dirtyTabIds[tab.id]);
                  return (
                    <DropdownMenuItem
                      key={tab.id}
                      onSelect={() => {
                        closeAllSpecialViews();
                        setActiveTab(tab.id);
                        addRecent(tab.fileId);
                      }}
                      className="group flex items-center gap-2 pr-1"
                    >
                      {createElement(getFileIcon(node?.name ?? "file.txt"), {
                        className: "size-3.5 shrink-0 opacity-80",
                      })}
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {node?.name ?? "Untitled"}
                      </span>
                      {isDirty && (
                        <span
                          className="bg-primary size-1.5 shrink-0 rounded-full"
                          aria-label="Unsaved changes"
                        />
                      )}
                      {isActive && <Check className="text-primary size-3.5 shrink-0" />}
                      <button
                        type="button"
                        aria-label={`Close ${node?.name ?? "tab"}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          closeTab(tab.id);
                        }}
                        className="text-muted-foreground hover:bg-destructive/15 hover:text-destructive rounded p-1 opacity-70 transition-opacity hover:opacity-100"
                      >
                        <X className="size-3" />
                      </button>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {!isMobile && (
            <ToolbarButton
              icon={Plus}
              label="New File (Ctrl+N)"
              size="compact"
              onClick={() => runAction("file.new")}
            />
          )}
          {isMarkdown && (
            <ToolbarButton
              icon={isEditingMarkdown ? Eye : Pencil}
              label={isEditingMarkdown ? "View Full Page Markdown" : "Edit Markdown Source"}
              active={!isEditingMarkdown}
              size="compact"
              onClick={() => {
                if (activeTab) {
                  setMarkdownEditing(activeTab.fileId, !isEditingMarkdown);
                }
              }}
            />
          )}
          {activeNode?.type === "file" &&
            !activeNode.locked &&
            hasTreeFormat && (
              <>
                {treeViewVisible && !treeBeside && (
                  <ToolbarButton
                    icon={Pencil}
                    label="Edit Text"
                    size={isMobile ? "default" : "compact"}
                    onClick={() => setTreeViewVisible(false)}
                  />
                )}
                <ToolbarButton
                  icon={ListTree}
                  label="Tree View (Alt+T)"
                  active={treeViewVisible && !treeBeside}
                  size={isMobile ? "default" : "compact"}
                  onClick={() =>
                    isMobile
                      ? runAction("view.toggleTreeView")
                      : toggleTreeViewLayout("full")
                  }
                />
                {!isMobile && (
                  <ToolbarButton
                    icon={Columns2}
                    label="Side by Side"
                    active={treeBeside}
                    size="compact"
                    onClick={() => toggleTreeViewLayout("side")}
                  />
                )}
                {!isMobile && (
                  <ToolbarButton
                    icon={Copy}
                    label="Copy Note"
                    size="compact"
                    onClick={() => void copyNote(activeNode.id)}
                  />
                )}
              </>
            )}
          {!isMobile && (
            <>
              <ToolbarButton
                icon={Undo2}
                label="Undo (Ctrl+Z)"
                size="compact"
                onClick={() => runAction("edit.undo")}
              />
              <ToolbarButton
                icon={Redo2}
                label="Redo (Ctrl+Y)"
                size="compact"
                onClick={() => runAction("edit.redo")}
              />
              <ToolbarButton
                icon={Save}
                label="Save (Ctrl+S)"
                size="compact"
                onClick={() => runAction("file.save")}
              />
              <ToolbarButton
                icon={WrapText}
                label="Toggle Word Wrap (Alt+Z)"
                active={settings.wordWrap}
                size="compact"
                onClick={() => updateSettings({ wordWrap: !settings.wordWrap })}
              />
            </>
          )}
          {closedStackLength > 0 && (
            <ToolbarButton
              icon={RotateCcw}
              label="Reopen Closed Tab (Ctrl+Shift+T)"
              size="compact"
              onClick={() => reopenClosed()}
            />
          )}
        </div>
      )}
    </div>
  );
}
