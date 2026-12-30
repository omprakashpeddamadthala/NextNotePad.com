"use client";

import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  ChevronRight,
  ClipboardPaste,
  Code2,
  Command,
  Copy,
  CopyPlus,
  FileLock2,
  FileX2,
  HardDriveDownload,
  Info,
  Layers,
  Lock,
  PencilLine,
  Replace,
  Settings2,
  TextCursorInput,
  Trash2,
  BarChart3,
  ArrowDownUp,
  FileDown,
  Printer,
  Focus,
  FileClock,
  ListTree,
  Coffee,
  Heart,
  Send,
  Wrench,
  Save,
  Target,
  Undo2,
  Redo2,
  WrapText,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FileMenu } from "@/components/menu/FileMenu";
import { EditMenu } from "@/components/menu/EditMenu";
import { SearchMenu } from "@/components/menu/SearchMenu";
import { ViewMenu } from "@/components/menu/ViewMenu";
import { EncodingMenu } from "@/components/menu/EncodingMenu";
import { LanguageMenu } from "@/components/menu/LanguageMenu";
import { ToolsMenu } from "@/components/menu/ToolsMenu";
import { WindowMenu } from "@/components/menu/WindowMenu";
import { HelpMenu } from "@/components/menu/HelpMenu";
import { AccountMenu } from "@/components/auth/AccountMenu";
import { SyncStatusBadge } from "@/components/auth/SyncStatusBadge";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import { useDialogStore } from "@/store/dialogStore";
import { useDevToolsStore } from "@/store/devToolsStore";
import { useLockStore } from "@/store/lockStore";
import { useLockDialogStore } from "@/store/lockDialogStore";
import { useExplorerSelectionStore } from "@/store/explorerSelectionStore";
import { useActiveFile } from "@/hooks/useActiveFile";
import { useSettingsStore } from "@/store/settingsStore";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { copyNote } from "@/services/copyNote";
import { treeFormatFor } from "@/services/treeView/parseNote";
import { SUPPORT_LINKS } from "@/lib/constants/branding";
import { toast } from "sonner";
import { openTodayDailyNote } from "@/services/dailyNotes";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";

interface MenuRowProps {
  icon: LucideIcon;
  label: string;
  hint?: string;
  onClick: () => void;
}

function MenuRow({ icon: Icon, label, hint, onClick }: MenuRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="active:bg-accent/70 flex min-h-12 w-full touch-manipulation items-center gap-3.5 px-4 py-2.5 text-left transition-colors duration-150"
    >
      <span className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-foreground block truncate text-[14px] font-medium">
          {label}
        </span>
        {hint && (
          <span className="text-muted-foreground block truncate text-xs">
            {hint}
          </span>
        )}
      </span>
      <ChevronRight className="text-muted-foreground/50 size-4 shrink-0" />
    </button>
  );
}

function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 first:mt-0">
      <h3 className="text-muted-foreground mb-1.5 px-1 text-[11px] font-semibold tracking-[0.1em] uppercase">
        {title}
      </h3>
      <div className="border-border/70 bg-background/70 divide-border/60 shadow-raised divide-y overflow-hidden rounded-2xl border">
        {children}
      </div>
    </section>
  );
}

export function MobileMenuSheet() {
  const open = useUIStore((s) => s.mobileMenuSheetOpen);
  const setOpen = useUIStore((s) => s.setMobileMenuSheetOpen);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const setMobileWorkspaceSheetOpen = useUIStore(
    (s) => s.setMobileWorkspaceSheetOpen,
  );
  const setExplorerShowTrash = useUIStore((s) => s.setExplorerShowTrash);
  const authStatus = useAuthStore((s) => s.status);
  const openDialog = useDialogStore((s) => s.openDialog);
  const wordWrap = useSettingsStore((s) => s.settings.wordWrap);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const mobileCodeEditor = useUIStore((s) => s.mobileCodeEditor);
  const toggleMobileCodeEditor = useUIStore((s) => s.toggleMobileCodeEditor);
  const { file, tab } = useActiveFile();

  /** Close the sheet first so the next screen isn't hidden behind it. */
  function run(action: () => void) {
    setOpen(false);
    action();
  }

  function renameActiveNote() {
    if (!file) return;
    const selection = useExplorerSelectionStore.getState();
    selection.setSelectedNodeId(file.id);
    selection.setRenamingNodeId(file.id);
    setMobileSidebarOpen(true);
  }

  function toggleNoteLock() {
    if (!file) return;
    const lockDialog = useLockDialogStore.getState();
    if (file.locked) lockDialog.openUnlockDialog(file.id);
    else lockDialog.openLockDialog(file.id);
  }

  function lockApp() {
    const lockStore = useLockStore.getState();
    if (lockStore.enabled) void lockStore.lock();
    else openDialog("settings");
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="np-scrollbar bg-popover max-h-[92dvh] gap-0 overflow-y-auto rounded-t-3xl border-x p-0"
      >
        <SheetHeader className="bg-popover/95 sticky top-0 z-10 gap-0 border-b px-4 pt-2.5 pb-3 backdrop-blur-xl">
          <div className="bg-muted-foreground/25 mx-auto mb-3 h-1 w-10 rounded-full" />
          <SheetTitle className="sr-only">More options</SheetTitle>
          <div className="flex items-center justify-between gap-2 pr-8">
            <AccountMenu />
            <div className="flex items-center gap-1.5">
              <SyncStatusBadge />
              <InstallAppButton />
            </div>
          </div>
          {authStatus === "guest" && (
            <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-xs">
              <HardDriveDownload className="size-3.5" />
              Guest Mode — notes are saved on this device
            </p>
          )}
        </SheetHeader>

        <div className="px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {file && tab && (
            <div className="mb-5 grid grid-cols-4 gap-2">
              <QuickTile
                icon={Save}
                label="Save"
                onClick={() => run(() => runAction("file.save"))}
              />
              <QuickTile
                icon={Undo2}
                label="Undo"
                onClick={() => run(() => runAction("edit.undo"))}
              />
              <QuickTile
                icon={Redo2}
                label="Redo"
                onClick={() => run(() => runAction("edit.redo"))}
              />
              <QuickTile
                icon={WrapText}
                label={wordWrap ? "Wrap: On" : "Wrap: Off"}
                active={wordWrap}
                onClick={() => updateSettings({ wordWrap: !wordWrap })}
              />
            </div>
          )}

          {file && tab && (
            <MenuGroup title="This note">
              <MenuRow
                icon={PencilLine}
                label="Rename"
                hint={file.name}
                onClick={() => run(renameActiveNote)}
              />
              {!file.locked && (
                <>
                  <MenuRow
                    icon={ClipboardPaste}
                    label="Paste at cursor"
                    onClick={() => run(() => runAction("edit.paste"))}
                  />
                  <MenuRow
                    icon={TextCursorInput}
                    label="Select all text"
                    onClick={() => run(() => runAction("edit.selectAll"))}
                  />
                  <MenuRow
                    icon={Copy}
                    label="Copy entire note"
                    onClick={() => run(() => void copyNote(file.id))}
                  />
                  <MenuRow
                    icon={Code2}
                    label={
                      mobileCodeEditor
                        ? "Switch to touch editor"
                        : "Switch to code editor"
                    }
                    hint={
                      mobileCodeEditor
                        ? "Native mobile typing & text selection"
                        : "Syntax highlighting & line numbers"
                    }
                    onClick={() => run(toggleMobileCodeEditor)}
                  />
                </>
              )}
              <MenuRow
                icon={Replace}
                label="Find & replace"
                onClick={() => run(() => runAction("search.replace"))}
              />
              <MenuRow
                icon={CopyPlus}
                label="Duplicate"
                onClick={() => run(() => runAction("file.saveAs"))}
              />
              {!file.locked && treeFormatFor(file.language, file.name) && (
                <MenuRow
                  icon={ListTree}
                  label="Tree view"
                  hint="Browse and search keys and values"
                  onClick={() => run(() => runAction("view.toggleTreeView"))}
                />
              )}
              <MenuRow
                icon={FileClock}
                label="Version history"
                hint="See and restore earlier versions"
                onClick={() => run(() => runAction("file.versionHistory"))}
              />
              <MenuRow
                icon={FileDown}
                label="Download"
                hint="Save a copy to this device"
                onClick={() => run(() => runAction("file.download"))}
              />
              <MenuRow
                icon={Printer}
                label="Print"
                hint="Or save as PDF"
                onClick={() => run(() => runAction("file.print"))}
              />
              <MenuRow
                icon={Focus}
                label="Focus mode"
                hint="Just you and your text"
                onClick={() => run(() => runAction("view.toggleFocusMode"))}
              />
              <MenuRow
                icon={FileLock2}
                label={file.locked ? "Unlock note" : "Lock note"}
                hint={file.locked ? undefined : "Protect with a password"}
                onClick={() => run(toggleNoteLock)}
              />
              <MenuRow
                icon={FileX2}
                label="Close note"
                onClick={() =>
                  run(() => runAction("file.closeTab"))
                }
              />
            </MenuGroup>
          )}

          <MenuGroup title="Workspace">
            <MenuRow
              icon={CalendarDays}
              label="Today's daily note"
              hint="Done, next and blocked"
              onClick={() =>
                run(() => void openTodayDailyNote().catch(() => toast.error("Couldn't open today's daily note.")))
              }
            />
            <MenuRow
              icon={Target}
              label="Calendar & Goals"
              hint="Monthly & Weekly goals"
              onClick={() => run(() => openGoalsCalendarView())}
            />
            <MenuRow
              icon={Layers}
              label="Switch workspace"
              onClick={() => run(() => setMobileWorkspaceSheetOpen(true))}
            />
            <MenuRow
              icon={Trash2}
              label="Recycle bin"
              onClick={() =>
                run(() => {
                  setExplorerShowTrash(true);
                  setMobileSidebarOpen(true);
                })
              }
            />
            <MenuRow
              icon={ArrowDownUp}
              label="Export / import"
              hint="Back up or restore as a zip file"
              onClick={() => run(() => openDialog("exportImport"))}
            />
            <MenuRow
              icon={BarChart3}
              label="Workspace stats"
              onClick={() => run(() => openDialog("workspaceStats"))}
            />
          </MenuGroup>

          <MenuGroup title="App">
            <MenuRow
              icon={Settings2}
              label="Settings"
              onClick={() => run(() => openDialog("settings"))}
            />
            <MenuRow
              icon={Wrench}
              label="Developer tools hub"
              hint="JSON, Regex, JWT, cURL, Cron, Subnet & more"
              onClick={() => run(() => useDevToolsStore.getState().openHub(null))}
            />
            <MenuRow
              icon={Command}
              label="All commands"
              hint="Search every action and tool"
              onClick={() => run(() => useDialogStore.getState().openSearch(">"))}
            />
            <MenuRow icon={Lock} label="Lock app" onClick={() => run(lockApp)} />
            <MenuRow
              icon={Heart}
              label="Support developer"
              hint="Buy Me a Coffee or contact on Telegram"
              onClick={() => run(() => openDialog("support"))}
            />
            <MenuRow
              icon={Coffee}
              label="Buy me a coffee"
              hint="Support NextNotePad development"
              onClick={() =>
                run(() => window.open(SUPPORT_LINKS.buyMeACoffeeUrl, "_blank", "noopener,noreferrer"))
              }
            />
            <MenuRow
              icon={Send}
              label="Contact developer"
              hint={`${SUPPORT_LINKS.telegramHandle} on Telegram`}
              onClick={() =>
                run(() => window.open(SUPPORT_LINKS.telegramUrl, "_blank", "noopener,noreferrer"))
              }
            />
            <MenuRow
              icon={Info}
              label="About"
              onClick={() => run(() => openDialog("about"))}
            />
          </MenuGroup>

          <section className="mt-5">
            <h3 className="text-muted-foreground mb-1.5 px-1 text-[11px] font-semibold tracking-[0.1em] uppercase">
              Classic menus
            </h3>
            <div className="flex flex-wrap gap-1.5 [&>button]:border-border/70 [&>button]:bg-background/70 [&>button]:h-9 [&>button]:rounded-full [&>button]:border [&>button]:px-3.5 [&>button]:text-[13px]">
              <FileMenu />
              <EditMenu />
              <SearchMenu />
              <ViewMenu />
              <EncodingMenu />
              <LanguageMenu />
              <ToolsMenu />
              <WindowMenu />
              <HelpMenu />
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function QuickTile({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex touch-manipulation flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-[11px] font-medium shadow-raised active:shadow-sunken transition-[background-color,box-shadow,transform] duration-150 active:translate-y-px ${
        active
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border/70 bg-background/70 text-foreground active:bg-accent/70"
      }`}
    >
      <Icon className="size-4" />
      <span className="truncate">{label}</span>
    </button>
  );
}
