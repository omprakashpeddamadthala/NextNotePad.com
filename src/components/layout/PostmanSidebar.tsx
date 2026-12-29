"use client";

import { useState } from "react";
import {
  Layers,
  FilePlus,
  FolderPlus,
  FolderOpen,
  Search,
  CalendarDays,
  Target,
  ChevronsDownUp,
  Trash2,
  X,
  Settings2,
  FileDiff,
  BarChart3,
  Command as CommandIcon,
  PanelLeftClose,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { FileTree } from "@/components/explorer/FileTree";
import { RecycleBinPanel } from "@/components/trash/RecycleBinPanel";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { isInternalGoalsNode } from "@/lib/utils/treeUtils";
import { useUIStore } from "@/store/uiStore";
import { useTrashStore } from "@/store/trashStore";
import { useDialogStore } from "@/store/dialogStore";
import { useCreateAndRename } from "@/hooks/useCreateAndRename";
import { useNewNodeTargetParentId } from "@/hooks/useNewNodeTargetParentId";
import {
  importNativeDrop,
  setFolderCollapsed,
} from "@/services/fileOperations";
import { ToolbarButton } from "@/components/layout/ToolbarButton";
import { withShortcut } from "@/lib/constants/shortcuts";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { openTodayDailyNote } from "@/services/dailyNotes";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { WorkspaceDropdown } from "@/components/workspace/WorkspaceDropdown";
import { cn } from "@/lib/utils";

function EmptyWorkspace() {
  const { createFileAndRename, createFolderAndRename } = useCreateAndRename();
  return (
    <div className="animate-in fade-in flex h-full flex-col items-center justify-center gap-4 px-5 text-center duration-200">
      <div className="bg-primary/8 ring-primary/15 relative flex size-11 items-center justify-center rounded-xl shadow-raised ring-1">
        <Layers className="text-primary size-5" />
        <span className="ring-background absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-emerald-500 ring-2" />
      </div>
      <div>
        <p className="text-foreground text-xs font-semibold tracking-tight">
          No files yet
        </p>
        <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
          Create a folder or add a new file to get started.
        </p>
      </div>
      <div className="flex w-full max-w-[180px] flex-col gap-1.5">
        <button
          type="button"
          onClick={() => createFolderAndRename(null)}
          className="border-border/80 bg-muted/60 text-foreground hover:bg-accent focus-visible:ring-ring flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-100 hover:scale-[1.01] focus-visible:ring-1 focus-visible:outline-none active:scale-[0.98] cursor-pointer"
        >
          <FolderPlus className="text-primary size-3.5" />
          New Folder
        </button>
        <button
          type="button"
          onClick={() => createFileAndRename(null)}
          className="border-border/80 bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-100 hover:scale-[1.01] focus-visible:ring-1 focus-visible:outline-none active:scale-[0.98] cursor-pointer"
        >
          <FilePlus className="size-3.5" />
          New File
        </button>
      </div>
    </div>
  );
}

export function CollectionsSidebar() {
  const showTrash = useUIStore((s) => s.explorerShowTrash);
  const setShowTrash = useUIStore((s) => s.setExplorerShowTrash);
  const [search, setSearch] = useState("");

  const filterQuery = useWorkspaceStore((s) => s.filterQuery);
  const setFilterQuery = useWorkspaceStore((s) => s.setFilterQuery);
  const nodes = useWorkspaceStore((s) => s.nodes);

  const trashCount = useTrashStore((s) => s.entries.length);

  const { createFileAndRename, createFolderAndRename } = useCreateAndRename();
  const targetParentId = useNewNodeTargetParentId();

  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setBottomPanelVisible = useUIStore((s) => s.setBottomPanelVisible);
  const setActiveBottomTab = useUIStore((s) => s.setActiveBottomTab);
  const openDialog = useDialogStore((s) => s.openDialog);

  const hasNodes = Object.values(nodes).some(
    (n) => !n.deleted && !isInternalGoalsNode(nodes, n),
  );

  return (
    <TooltipProvider>
      <div
        role="complementary"
        aria-label="Workspace Sidebar"
        className="flex h-full w-full flex-col select-none overflow-hidden"
        style={{ background: "var(--np-sidebar-bg)" }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) e.preventDefault();
        }}
        onDrop={(e) => {
          if (e.dataTransfer.files.length > 0) {
            e.preventDefault();
            void importNativeDrop(e.dataTransfer, null);
          }
        }}
      >
        <div
          className="flex h-9 shrink-0 items-center justify-between border-b px-2 gap-1.5"
          style={{ borderBottomColor: "var(--np-sidebar-border)" }}
        >
          <WorkspaceDropdown variant="sidebar" className="min-w-0 flex-1 text-xs" />
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => toggleSidebar()}
                aria-label="Collapse Sidebar (Ctrl+B)"
                className="text-muted-foreground hover:text-foreground hover:bg-accent/60 flex size-7 shrink-0 items-center justify-center rounded-md transition-colors cursor-pointer"
              >
                <PanelLeftClose className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              Collapse Sidebar (Ctrl+B)
            </TooltipContent>
          </Tooltip>
        </div>

        <div
          className="flex h-8 shrink-0 items-center justify-between border-b pr-1.5 pl-2"
          style={{ borderBottomColor: "var(--np-sidebar-border)" }}
        >
          <span className="text-muted-foreground truncate text-[10.5px] font-semibold tracking-wider uppercase">
            {showTrash ? "Recycle Bin" : "Explorer"}
          </span>

          <div className="flex items-center gap-0.5">
            {!showTrash && (
              <>
                <ToolbarButton
                  icon={FilePlus}
                  label={withShortcut("New File", "file.new")}
                  size="compact"
                  onClick={() => createFileAndRename(targetParentId)}
                />
                <ToolbarButton
                  icon={FolderPlus}
                  label="New Folder"
                  size="compact"
                  onClick={() => createFolderAndRename(targetParentId)}
                />
                <ToolbarButton
                  icon={CalendarDays}
                  label="Today's Daily Note"
                  size="compact"
                  onClick={() =>
                    void openTodayDailyNote().catch(() =>
                      toast.error("Couldn't open today's daily note."),
                    )
                  }
                />
                <ToolbarButton
                  icon={Target}
                  label="Calendar & Goal Notes"
                  size="compact"
                  onClick={() => openGoalsCalendarView()}
                />
                <ToolbarButton
                  icon={Search}
                  label="Search in Files (Ctrl+Shift+F)"
                  size="compact"
                  onClick={() => {
                    setActiveBottomTab("search");
                    setBottomPanelVisible(true);
                  }}
                />
                <ToolbarButton
                  icon={ChevronsDownUp}
                  label="Collapse All Folders"
                  size="compact"
                  onClick={() => {
                    for (const node of Object.values(nodes)) {
                      if (node.type === "folder")
                        setFolderCollapsed(node.id, true);
                    }
                  }}
                />
              </>
            )}
            <QuickNavButton
              icon={Trash2}
              label={showTrash ? "Back to Explorer" : `Recycle Bin (${trashCount})`}
              active={showTrash}
              badge={trashCount > 0 ? trashCount : undefined}
              onClick={() => setShowTrash(!showTrash)}
            />
          </div>
        </div>

        {!showTrash && (
          <div
            className="relative flex shrink-0 items-center border-b px-2 py-1.5"
            style={{ borderBottomColor: "var(--np-sidebar-border)" }}
          >
            <div className="border-border/70 bg-background/80 focus-within:border-primary/50 focus-within:ring-primary/15 shadow-sunken relative flex w-full items-center rounded-md border px-2 transition-all focus-within:ring-1">
              <Search className="text-muted-foreground pointer-events-none size-3 shrink-0" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setFilterQuery(e.target.value);
                }}
                placeholder="Filter files…"
                className="placeholder:text-muted-foreground h-6 flex-1 border-none bg-transparent dark:bg-transparent pr-4 pl-1.5 text-xs shadow-none focus-visible:ring-0"
                aria-label="Filter files"
              />
              {filterQuery && (
                <button
                  type="button"
                  aria-label="Clear filter"
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  onClick={() => {
                    setSearch("");
                    setFilterQuery("");
                  }}
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-hidden">
          {showTrash ? (
            <RecycleBinPanel />
          ) : hasNodes ? (
            <FileTree />
          ) : (
            <EmptyWorkspace />
          )}
        </div>

        <div
          className="flex h-8 shrink-0 items-center justify-between border-t px-2 text-muted-foreground"
          style={{ borderTopColor: "var(--np-sidebar-border)" }}
        >
          <div className="flex items-center gap-0.5">
            <ToolbarButton
              icon={FolderOpen}
              label="Import Files (Ctrl+O)"
              size="compact"
              onClick={() => runAction("file.open")}
            />
            <ToolbarButton
              icon={FileDiff}
              label="Diff Checker"
              size="compact"
              onClick={() => runAction("tools.diffChecker")}
            />
            <ToolbarButton
              icon={BarChart3}
              label="Text Stats"
              size="compact"
              onClick={() => runAction("tools.textStats")}
            />
          </div>
          <div className="flex items-center gap-0.5">
            <ToolbarButton
              icon={CommandIcon}
              label="Command Palette (Ctrl+Shift+P)"
              size="compact"
              onClick={() => openDialog("commandPalette")}
            />
            <ToolbarButton
              icon={Settings2}
              label="Settings (Ctrl+,)"
              size="compact"
              onClick={() => openDialog("settings")}
            />
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}

function QuickNavButton({
  icon: Icon,
  label,
  onClick,
  active,
  badge,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  active?: boolean;
  badge?: number;
}) {
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          className={cn(
            "relative flex size-6 items-center justify-center rounded-md transition-colors cursor-pointer outline-none",
            active
              ? "bg-primary text-primary-foreground shadow-key"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/70",
          )}
        >
          <Icon className="size-3.5" />
          {badge !== undefined && (
            <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
              {badge}
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

