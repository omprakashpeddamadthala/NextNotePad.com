"use client";

import {
  FilePlus,
  FolderOpen,
  Target,
  Command as CommandIcon,
  Clock,
  ChevronRight,
  Wrench,
  Search,
  Star,
  LayoutTemplate,
  Trash2,
} from "lucide-react";
import { getFileIcon } from "@/lib/fileIcons";
import { SaveStatusDot } from "@/components/auth/SaveStatusDot";
import { usePasteToNewNote } from "@/hooks/usePasteToNewNote";
import { useSaveStatus } from "@/hooks/useSaveStatus";
import { DEV_TOOL_COUNT } from "@/lib/constants/devTools";
import { shortcutKeys, withShortcut } from "@/lib/constants/shortcuts";
import { recentNotes } from "@/services/lastNote";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useDialogStore } from "@/store/dialogStore";
import { useDevToolsStore } from "@/store/devToolsStore";
import { openFileForUser } from "@/services/openFile";
import type { FileNode } from "@/types/file";
import { HomeTasks } from "./HomeTasks";
import { OnlineCount } from "./OnlineCount";
import { AppLogo } from "@/components/ui/AppLogo";
import { TiltCard } from "@/components/ui/TiltCard";
import { APP_VERSION } from "@/lib/constants/version";

interface StartCardProps {
  icon: typeof FilePlus;
  title: string;
  hint: string;
  onClick: () => void;
}

function StartCard({ icon: Icon, title, hint, onClick }: StartCardProps) {
  return (
    <TiltCard asChild>
      <button
        type="button"
        onClick={onClick}
        className="group shadow-raised hover:shadow-floating active:shadow-sunken flex touch-manipulation flex-col items-start gap-2.5 rounded-2xl border border-border/70 bg-card p-3.5 text-left hover:border-primary/40 focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none cursor-pointer sm:flex-row sm:items-center sm:gap-3.5 sm:p-4"
      >
        <span className="shadow-raised flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:size-10">
          <Icon className="size-4.5" />
        </span>
        <span className="w-full min-w-0 sm:flex-1">
          <span className="block text-[13.5px] leading-snug font-semibold text-foreground sm:text-sm">
            {title}
          </span>
          <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground sm:text-xs">
            {hint}
          </span>
        </span>
      </button>
    </TiltCard>
  );
}

interface ToolRowProps {
  icon: typeof FilePlus;
  label: string;
  description: string;
  shortcut?: string;
  onClick: () => void;
}

function ToolRow({ icon: Icon, label, description, shortcut, onClick }: ToolRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50 focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none cursor-pointer"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-xs font-semibold text-foreground">
            {label}
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {description}
          </span>
        </span>
      </span>
      {shortcut ? (
        <kbd className="shrink-0 rounded border border-border/60 bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
          {shortcut}
        </kbd>
      ) : (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
      )}
    </button>
  );
}

function FileList({ files }: { files: FileNode[] }) {
  return (
    <ul className="divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-raised">
      {files.map((node) => {
        const Icon = getFileIcon(node.name);
        return (
          <li key={node.id}>
            <button
              type="button"
              onClick={() => openFileForUser(node.id)}
              className="group flex w-full items-center gap-3 px-4 py-3 text-left text-xs transition-colors hover:bg-accent/50 focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none cursor-pointer"
            >
              <Icon className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
                {node.name}
              </span>
              <span className="hidden max-w-[260px] truncate text-[11px] text-muted-foreground sm:block">
                {node.path}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function EditorWelcome() {
  const recent = useRecentFilesStore((s) => s.recent);
  const favorites = useRecentFilesStore((s) => s.favorites);
  const nodes = useWorkspaceStore((s) => s.nodes);
  const openDialog = useDialogStore((s) => s.openDialog);
  const saveStatus = useSaveStatus();
  usePasteToNewNote();
  const newFileKeys = shortcutKeys("file.new");

  const recentFiles = recentNotes(recent, nodes).slice(0, 6);
  const favoriteFiles = recentNotes(favorites.map((fileId) => ({ fileId, openedAt: 0 })), nodes);

  return (
    <div className="socratix-bg np-scrollbar @container h-full w-full overflow-y-auto px-5 py-5 select-none sm:px-7 sm:py-6">
      <div className="animate-in fade-in flex min-h-full w-full flex-col gap-5 duration-200">
        {/* Full-Width Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
          <div className="flex items-center gap-3.5">
            <AppLogo size="lg" priority iconClassName="shadow-floating" />
            <div>
              <h1 className="font-heading text-xl font-bold tracking-tight text-foreground">
                <span className="np-brand-gradient">Next</span>NotePad
                <span className="ml-0.5 text-xs font-semibold text-amber-500">
                  .com
                </span>
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Paste anything to start a note, or choose an option below.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <OnlineCount />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/85 px-3 py-1 text-xs font-medium text-foreground shadow-raised">
              <SaveStatusDot phase={saveStatus.phase} />
              {saveStatus.label}
            </span>
          </div>
        </div>

        {/* Full-Width Quick Start Row */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 @4xl:grid-cols-4">
          <StartCard
            icon={FilePlus}
            title="New File"
            hint={withShortcut("Create a note", "file.new")}
            onClick={() => runAction("file.new")}
          />
          <StartCard
            icon={FolderOpen}
            title="Open / Import"
            hint="Open local files (Ctrl+O)"
            onClick={() => runAction("file.open")}
          />
          <StartCard
            icon={LayoutTemplate}
            title="From Template"
            hint="Meeting, checklist or bug report"
            onClick={() => openDialog("templates")}
          />
          <StartCard
            icon={Target}
            title="Calendar & Goals"
            hint="Monthly & weekly goals"
            onClick={() => openGoalsCalendarView()}
          />
        </div>

        {/* Full-Height Split Columns */}
        <div className="grid flex-1 grid-cols-1 gap-5 @4xl:grid-cols-12">
          <div className="flex flex-col gap-5 @4xl:col-span-7">
            <HomeTasks />
            <section className="flex flex-col">
              <h2 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <Clock className="size-3.5" />
                Recent Files
              </h2>
              {recentFiles.length > 0 ? (
                <FileList files={recentFiles} />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-card/45 shadow-sunken px-6 py-12 text-center">
                  <p className="text-sm font-medium text-foreground">
                    No recent files yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Create a new note
                    {newFileKeys && (
                      <>
                        {" "}or press{" "}
                        <kbd className="rounded border border-border/70 bg-muted px-1.5 py-0.5 font-mono text-[10.5px]">
                          {newFileKeys}
                        </kbd>
                      </>
                    )}{" "}
                    to get started.
                  </p>
                </div>
              )}
            </section>
          </div>

          <div className="flex flex-col gap-5 @4xl:col-span-5">
            {favoriteFiles.length > 0 && (
              <section>
                <h2 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <Star className="size-3.5" />
                  Favorites
                </h2>
                <FileList files={favoriteFiles} />
              </section>
            )}
            <section className="flex flex-col">
            <h2 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              <Wrench className="size-3.5" />
              Tools &amp; Shortcuts
            </h2>

            <div className="flex-1 divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-raised">
              <ToolRow
                icon={Wrench}
                label="Developer Tools Hub"
                description={`${DEV_TOOL_COUNT} local tools: JSON, Regex, JWT, Cron & more`}
                onClick={() => useDevToolsStore.getState().openHub(null)}
              />
              <ToolRow
                icon={Search}
                label="Find in Files"
                description="Search and replace across your workspace"
                shortcut="Ctrl+Shift+F"
                onClick={() => runAction("search.findInFiles")}
              />
              <ToolRow
                icon={CommandIcon}
                label="Search Everything"
                description="Files, commands, tools and snippets"
                shortcut="Ctrl+P"
                onClick={() => runAction("search.quickOpen")}
              />
            </div>
            </section>
          </div>
        </div>

        {/* Full-Width Footer */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-3.5 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>NextNotePad.com v{APP_VERSION.version}</span>
            <span>•</span>
            <button
              type="button"
              onClick={() => runAction("view.toggleRecycleBin")}
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
            >
              <Trash2 className="size-3" />
              Recycle Bin
            </button>
          </div>

          <div className="hidden items-center gap-4 sm:flex">
            {newFileKeys && (
              <span>
                <kbd className="rounded border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  {newFileKeys}
                </kbd>{" "}
                New
              </span>
            )}
            <span>
              <kbd className="rounded border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                Ctrl+P
              </kbd>{" "}
              Search
            </span>
            <span>
              <kbd className="rounded border border-border/60 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                Ctrl+B
              </kbd>{" "}
              Sidebar
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
