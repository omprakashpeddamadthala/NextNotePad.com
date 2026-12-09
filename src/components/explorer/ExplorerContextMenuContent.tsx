"use client";

import type { ComponentType, ReactNode } from "react";
import {
  FilePlus,
  FolderPlus,
  Pencil,
  Copy,
  Trash2,
  Star,
  ChevronsDownUp,
  Eye,
  EyeOff,
  Lock,
  Unlock,
} from "lucide-react";
import { ContextMenuItem, ContextMenuSeparator } from "@/components/ui/context-menu";
import type { WorkspaceNode } from "@/types/file";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useExplorerSelectionStore } from "@/store/explorerSelectionStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { duplicateNode, moveToTrash, toggleNodeHidden, setFolderCollapsed } from "@/services/fileOperations";
import { useCreateAndRename } from "@/hooks/useCreateAndRename";
import { useLockDialogStore } from "@/store/lockDialogStore";
import { collectSubtree } from "@/lib/utils/treeUtils";

interface MenuItemProps {
  children?: ReactNode;
  onSelect?: () => void;
  variant?: "default" | "destructive";
}

interface ExplorerNodeMenuItemsProps {
  node: WorkspaceNode;
  Item?: ComponentType<MenuItemProps>;
  Separator?: ComponentType;
}

/** Shared node actions rendered in both desktop context menus and mobile row action menus. */
export function ExplorerNodeMenuItems({
  node,
  Item = ContextMenuItem,
  Separator = ContextMenuSeparator,
}: ExplorerNodeMenuItemsProps) {
  const setRenamingNodeId = useExplorerSelectionStore((s) => s.setRenamingNodeId);
  const nodes = useWorkspaceStore((s) => s.nodes);
  const toggleFavorite = useRecentFilesStore((s) => s.toggleFavorite);
  const isFavorite = useRecentFilesStore((s) => s.isFavorite(node.id));
  const { createFileAndRename, createFolderAndRename } = useCreateAndRename();
  const openLockDialog = useLockDialogStore((s) => s.openLockDialog);
  const openUnlockDialog = useLockDialogStore((s) => s.openUnlockDialog);

  const containerId = node.type === "folder" ? node.id : node.parentId;

  return (
    <>
      <Item onSelect={() => createFileAndRename(containerId)}>
        <FilePlus /> New File
      </Item>
      <Item onSelect={() => createFolderAndRename(containerId)}>
        <FolderPlus /> New Folder
      </Item>
      {containerId !== null && (
        <Item onSelect={() => createFolderAndRename(null)}>
          <FolderPlus /> New Folder at Root
        </Item>
      )}
      <Separator />
      <Item onSelect={() => setRenamingNodeId(node.id)}>
        <Pencil /> Rename
      </Item>
      <Item onSelect={() => void duplicateNode(node.id)}>
        <Copy /> Duplicate
      </Item>
      {node.type === "file" && (
        <Item onSelect={() => toggleFavorite(node.id)}>
          <Star /> {isFavorite ? "Remove from Favorites" : "Add to Favorites"}
        </Item>
      )}
      <Item onSelect={() => toggleNodeHidden(node.id)}>
        {node.hidden ? <Eye /> : <EyeOff />} {node.hidden ? "Unhide" : "Hide"}
      </Item>
      {node.type === "file" &&
        (node.locked ? (
          <Item onSelect={() => openUnlockDialog(node.id)}>
            <Unlock /> Unlock
          </Item>
        ) : (
          <Item onSelect={() => openLockDialog(node.id)}>
            <Lock /> Lock
          </Item>
        ))}
      {node.type === "folder" && (
        <>
          <Item onSelect={() => openLockDialog(node.id)}>
            <Lock /> Lock Folder…
          </Item>
          <Item onSelect={() => openUnlockDialog(node.id)}>
            <Unlock /> Unlock Folder…
          </Item>
        </>
      )}
      {node.type === "folder" && (
        <Item
          onSelect={() => {
            for (const child of collectSubtree(nodes, node.id)) {
              if (child.type === "folder") setFolderCollapsed(child.id, true);
            }
          }}
        >
          <ChevronsDownUp /> Collapse All Children
        </Item>
      )}
      <Separator />
      <Item variant="destructive" onSelect={() => moveToTrash(node.id)}>
        <Trash2 /> Delete
      </Item>
    </>
  );
}

export function ExplorerContextMenuContent({ node }: { node: WorkspaceNode }) {
  return <ExplorerNodeMenuItems node={node} />;
}

export function ExplorerRootContextMenuContent() {
  const nodes = useWorkspaceStore((s) => s.nodes);
  const { createFileAndRename, createFolderAndRename } = useCreateAndRename();

  const hasFolders = Object.values(nodes).some(
    (n) => !n.deleted && n.type === "folder",
  );

  return (
    <>
      <ContextMenuItem onSelect={() => createFileAndRename(null)}>
        <FilePlus /> New File
      </ContextMenuItem>
      <ContextMenuItem onSelect={() => createFolderAndRename(null)}>
        <FolderPlus /> New Folder
      </ContextMenuItem>
      {hasFolders && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem
            onSelect={() => {
              for (const node of Object.values(nodes)) {
                if (node.type === "folder") setFolderCollapsed(node.id, true);
              }
            }}
          >
            <ChevronsDownUp /> Collapse All
          </ContextMenuItem>
        </>
      )}
    </>
  );
}

