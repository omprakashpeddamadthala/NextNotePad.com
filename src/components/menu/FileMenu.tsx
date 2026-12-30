"use client";

import {
  FilePlus,
  FolderPlus,
  FolderCog,
  FolderOpen,
  Laptop,
  Save,
  SaveAll,
  X,
  XSquare,
  Download,
  Upload,
  History,
  FileDown,
  Printer,
  LayoutTemplate,
  FileClock,
} from "lucide-react";
import { TopMenu } from "./TopMenu";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { shortcutKeys } from "@/lib/constants/shortcuts";
import { canEditDiskFiles, pickDiskFiles, pickDiskFolder } from "@/services/disk/diskFiles";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { useDialogStore } from "@/store/dialogStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";

export function FileMenu() {
  const openDialog = useDialogStore((s) => s.openDialog);
  const recent = useRecentFilesStore((s) => s.recent);
  const nodes = useWorkspaceStore((s) => s.nodes);
  const openTab = useTabsStore((s) => s.openTab);

  const recentWithNames = recent
    .map((r) => ({ ...r, node: nodes[r.fileId] }))
    .filter((r) => r.node && !r.node.deleted)
    .slice(0, 10);

  return (
    <TopMenu label="File">
      <DropdownMenuItem onSelect={() => runAction("file.new")}>
        <FilePlus /> New File
        <DropdownMenuShortcut>
          {shortcutKeys("file.new")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.newFolder")}>
        <FolderPlus /> New Folder
        <DropdownMenuShortcut>
          {shortcutKeys("file.newFolder")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => openDialog("templates")}>
        <LayoutTemplate /> New from Template…
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.open")}>
        <FolderOpen /> Open / Import File…
        <DropdownMenuShortcut>
          {shortcutKeys("file.open")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      {canEditDiskFiles() && (
        <>
          <DropdownMenuItem onSelect={() => void pickDiskFiles()}>
            <Laptop /> Edit File on This Computer…
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void pickDiskFolder()}>
            <FolderCog /> Edit Folder on This Computer…
          </DropdownMenuItem>
        </>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => runAction("file.save")}>
        <Save /> Save
        <DropdownMenuShortcut>
          {shortcutKeys("file.save")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.saveAs")}>
        <SaveAll /> Save As…
        <DropdownMenuShortcut>
          {shortcutKeys("file.saveAs")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.versionHistory")}>
        <FileClock /> Version History…
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.download")}>
        <FileDown /> Download Note
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.print")}>
        <Printer /> Print…
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => runAction("file.closeTab")}>
        <X /> Close Tab
        <DropdownMenuShortcut>
          {shortcutKeys("file.closeTab")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("file.closeAllTabs")}>
        <XSquare /> Close All Tabs
        <DropdownMenuShortcut>
          {shortcutKeys("file.closeAllTabs")}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <History /> Recent Files
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-64">
          {recentWithNames.length === 0 && (
            <DropdownMenuLabel className="text-muted-foreground font-normal">
              No recent files
            </DropdownMenuLabel>
          )}
          {recentWithNames.map((r) => (
            <DropdownMenuItem key={r.fileId} onSelect={() => openTab(r.fileId)}>
              {r.node!.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => openDialog("exportImport")}>
        <Download /> Export Workspace (.zip)
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => openDialog("exportImport")}>
        <Upload /> Import Workspace…
      </DropdownMenuItem>
    </TopMenu>
  );
}
