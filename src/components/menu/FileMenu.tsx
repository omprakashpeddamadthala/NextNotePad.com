"use client";

import {
  FilePlus,
  FolderPlus,
  FolderOpen,
  Save,
  SaveAll,
  X,
  XSquare,
  Download,
  Upload,
  History,
  CalendarDays,
  FileDown,
  Printer,
  LayoutTemplate,
  FileClock,
  Target,
} from "lucide-react";
import { toast } from "sonner";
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
import { runAction } from "@/services/shortcuts/actionRegistry";
import { useDialogStore } from "@/store/dialogStore";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { openTodayDailyNote } from "@/services/dailyNotes";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";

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
      <DropdownMenuItem
        onSelect={() =>
          void openTodayDailyNote().catch(() =>
            toast.error("Couldn't open today's daily note."),
          )
        }
      >
        <CalendarDays /> Today&apos;s Daily Note
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => openGoalsCalendarView()}>
        <Target /> Calendar &amp; Goal Notes…
      </DropdownMenuItem>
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
