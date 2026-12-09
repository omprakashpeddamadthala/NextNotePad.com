"use client";

import { useEffect, useRef, createElement } from "react";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Star,
  EyeOff,
  Lock,
  MoreHorizontal,
} from "lucide-react";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  ExplorerContextMenuContent,
  ExplorerNodeMenuItems,
} from "./ExplorerContextMenuContent";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { getFileIcon } from "@/lib/fileIcons";
import { cn } from "@/lib/utils";
import type { WorkspaceNode } from "@/types/file";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useUIStore } from "@/store/uiStore";
import { useExplorerSelectionStore } from "@/store/explorerSelectionStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import {
  renameNode,
  moveNode,
  importNativeDrop,
  setFolderCollapsed,
} from "@/services/fileOperations";
import { openFileForUser } from "@/services/openFile";
import { isValidNodeName } from "@/lib/utils/pathUtils";
import { isDescendant } from "@/lib/utils/treeUtils";
import { toast } from "sonner";

interface TreeNodeProps {
  node: WorkspaceNode;
  depth: number;
}

export function TreeNode({ node, depth }: TreeNodeProps) {
  const isMobile = useIsMobile();
  const isFavorite = useRecentFilesStore((s) => s.isFavorite(node.id));

  const isSelected = useExplorerSelectionStore(
    (s) => s.selectedNodeId === node.id,
  );
  const setSelectedNodeId = useExplorerSelectionStore(
    (s) => s.setSelectedNodeId,
  );
  const isRenaming = useExplorerSelectionStore(
    (s) => s.renamingNodeId === node.id,
  );
  const setRenamingNodeId = useExplorerSelectionStore(
    (s) => s.setRenamingNodeId,
  );
  const setDraggedNodeId = useExplorerSelectionStore((s) => s.setDraggedNodeId);
  const setDropTargetId = useExplorerSelectionStore((s) => s.setDropTargetId);

  const isFolder = node.type === "folder";
  const isCollapsed = isFolder ? node.collapsed : false;
  const dropTarget = isFolder ? node.id : node.parentId;
  const isDropHighlighted = useExplorerSelectionStore(
    (s) =>
      isFolder &&
      s.dropTargetId === dropTarget &&
      s.draggedNodeId !== node.id,
  );

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isRenaming) return;
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      const dot = node.name.lastIndexOf(".");
      inputRef.current?.setSelectionRange(0, dot > 0 ? dot : node.name.length);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRenaming]);

  function commitRename() {
    const trimmed = inputRef.current?.value.trim() ?? "";
    setRenamingNodeId(null);
    if (!trimmed || trimmed === node.name) return;
    if (!isValidNodeName(trimmed)) {
      toast.error("Invalid name.");
      return;
    }
    try {
      renameNode(node.id, trimmed);
    } catch {
    }
  }

  function handleClick() {
    setSelectedNodeId(node.id);
    if (isFolder) {
      setFolderCollapsed(node.id, !isCollapsed);
      return;
    }
    openFileForUser(node.id);
    useUIStore.getState().setMobileSidebarOpen(false);
  }

  function handleDragStart(e: React.DragEvent) {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", node.id);
    setDraggedNodeId(node.id);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDropTargetId(dropTarget);
  }

  function handleDragLeave() {
    if (useExplorerSelectionStore.getState().dropTargetId === dropTarget)
      setDropTargetId(null);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDropTargetId(null);

    if (e.dataTransfer.files.length > 0) {
      setDraggedNodeId(null);
      void importNativeDrop(e.dataTransfer, dropTarget);
      return;
    }

    const draggedId =
      e.dataTransfer.getData("text/plain") ||
      useExplorerSelectionStore.getState().draggedNodeId;
    setDraggedNodeId(null);
    if (!draggedId || draggedId === node.id) return;
    if (
      isFolder &&
      isDescendant(useWorkspaceStore.getState().nodes, draggedId, node.id)
    )
      return;
    moveNode(draggedId, dropTarget);
  }

  return (
    <div
      role="treeitem"
      aria-selected={isSelected}
      aria-expanded={isFolder ? !isCollapsed : undefined}
      tabIndex={-1}
      draggable={!isRenaming}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onDragEnd={() => {
        setDraggedNodeId(null);
        setDropTargetId(null);
      }}
      className="h-full w-full"
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div className="group/item relative flex h-full w-full items-center">
            <button
              type="button"
              onClick={handleClick}
              onContextMenu={() => {
                setSelectedNodeId(node.id);
              }}
              style={{ paddingLeft: `${depth * 12 + 6}px` }}
              className={cn(
                "relative flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-md pr-2 text-left text-[12.5px] transition-[color,background-color] duration-100 outline-none cursor-pointer",
                isMobile && "text-[13.5px]",
                "hover:bg-accent/70 hover:text-foreground focus-visible:ring-ring/20 focus-visible:ring-1",
                isSelected
                  ? "bg-primary/12 text-primary before:bg-primary font-medium before:absolute before:top-1 before:bottom-1 before:left-0 before:w-[2.5px] before:rounded-full"
                  : "text-foreground/85",
                isDropHighlighted &&
                  "ring-1 ring-primary/50 ring-inset",
                node.hidden && "italic opacity-45",
              )}
            >
              {isFolder ? (
                isCollapsed ? (
                  <ChevronRight className="text-muted-foreground/70 size-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="text-muted-foreground/70 size-3.5 shrink-0" />
                )
              ) : (
                <span className="size-3.5 shrink-0" />
              )}
              {createElement(
                isFolder
                  ? isCollapsed
                    ? Folder
                    : FolderOpen
                  : getFileIcon(node.name),
                {
                  className: cn(
                    "size-4 shrink-0 transition-opacity group-hover/item:opacity-100",
                    isFolder ? "text-amber-500/85" : "opacity-80",
                  ),
                },
              )}
              {isRenaming ? (
                <input
                  ref={inputRef}
                  defaultValue={node.name}
                  onClick={(e) => e.stopPropagation()}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitRename();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      setRenamingNodeId(null);
                    }
                  }}
                  className={cn(
                    "border-ring/50 bg-background flex-1 rounded-sm border px-1.5 shadow-xs outline-none",
                    isMobile ? "h-7 text-base" : "h-5 text-xs",
                  )}
                />
              ) : (
                <span className="flex-1 truncate">{node.name}</span>
              )}
              {isFavorite && !isRenaming && (
                <Star className="size-2.5 shrink-0 fill-current text-amber-500/80" />
              )}
              {node.type === "file" && node.locked && !isRenaming && (
                <Lock className="text-muted-foreground/50 size-2.5 shrink-0" />
              )}
              {node.hidden && !isRenaming && (
                <EyeOff className="text-muted-foreground/50 size-2.5 shrink-0" />
              )}
            </button>

            {isMobile && !isRenaming && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Actions for ${node.name}`}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="text-muted-foreground active:bg-accent flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors"
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <ExplorerNodeMenuItems
                    node={node}
                    Item={DropdownMenuItem}
                    Separator={DropdownMenuSeparator}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent
          className="w-56"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <ExplorerContextMenuContent node={node} />
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
