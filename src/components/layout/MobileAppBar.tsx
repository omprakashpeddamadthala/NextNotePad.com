"use client";

import { createElement } from "react";
import { BookOpen, ChevronDown, Ellipsis, Lock, PanelLeft, PenLine, Target } from "lucide-react";
import { ToolbarButton } from "./ToolbarButton";
import { AppLogo } from "@/components/ui/AppLogo";
import { getFileIcon } from "@/lib/fileIcons";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import { useTabsStore } from "@/store/tabsStore";
import { useMultiWorkspaceStore } from "@/store/multiWorkspaceStore";
import { useActiveFile } from "@/hooks/useActiveFile";
import { useMobileReadMode } from "@/hooks/useMobileReadMode";
import { useGoalsViewStore } from "@/store/goalsViewStore";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import { APP_BRAND } from "@/lib/constants/branding";

export function MobileAppBar() {
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const toggleMobileSidebar = useUIStore((s) => s.toggleMobileSidebar);
  const setMobileMenuSheetOpen = useUIStore((s) => s.setMobileMenuSheetOpen);
  const setMobileWorkspaceSheetOpen = useUIStore(
    (s) => s.setMobileWorkspaceSheetOpen,
  );
  const authStatus = useAuthStore((s) => s.status);
  const workspaceName = useMultiWorkspaceStore(
    (s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId)?.name,
  );
  const { file, tab } = useActiveFile();
  const isDirty = useTabsStore((s) => (tab ? Boolean(s.dirtyTabIds[tab.id]) : false));
  const { canToggle, reading, toggle } = useMobileReadMode();
  const goalsViewOpen = useGoalsViewStore((s) => s.isOpen);

  const subtitle =
    authStatus === "guest"
      ? "Guest workspace"
      : (workspaceName ?? "My Workspace");

  return (
    <div
      role="toolbar"
      aria-label="Mobile toolbar"
      className="np-topbar shadow-raised relative z-20 flex shrink-0 items-center gap-0.5 border-b border-border/60 px-1.5 pt-[env(safe-area-inset-top)]"
    >
      <div className="flex h-13 w-full items-center gap-0.5">
        <ToolbarButton
          icon={PanelLeft}
          label="Files"
          active={mobileSidebarOpen}
          onClick={() => toggleMobileSidebar()}
          size="touch"
        />

        <button
          type="button"
          onClick={() => setMobileWorkspaceSheetOpen(true)}
          aria-label={`Switch workspace (current: ${subtitle})`}
          className="active:bg-accent/70 flex min-w-0 flex-1 touch-manipulation items-center gap-2 rounded-xl px-1.5 py-1.5 text-left transition-colors duration-150"
        >
          {file ? (
            <span className="bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center rounded-lg">
              {createElement(getFileIcon(file.name), { className: "size-3.5" })}
            </span>
          ) : (
            <AppLogo size="sm" className="shrink-0" />
          )}
          <span className="min-w-0 flex-1 leading-tight">
            <span className="flex items-center gap-1.5">
              <span className="text-foreground truncate text-[14.5px] font-semibold tracking-tight">
                {file ? file.name : APP_BRAND.name}
              </span>
              {isDirty && (
                <span
                  className="bg-primary size-1.5 shrink-0 rounded-full"
                  aria-label="Unsaved changes"
                />
              )}
              {file?.locked && (
                <Lock className="text-muted-foreground size-3 shrink-0" aria-label="Locked" />
              )}
            </span>
            <span className="text-muted-foreground flex items-center gap-0.5 text-[11px]">
              <span className="truncate">{subtitle}</span>
              <ChevronDown className="size-3 shrink-0 opacity-70" />
            </span>
          </span>
        </button>

        {canToggle && (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={reading}
            aria-label={reading ? "Switch to edit mode" : "Switch to read mode"}
            className="border-border/70 bg-background/85 text-foreground active:bg-accent relative flex h-9 shrink-0 touch-manipulation items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium shadow-raised transition-[background-color,transform] duration-150 after:absolute after:-inset-1 after:content-[''] active:scale-[0.97]"
          >
            {reading ? (
              <PenLine className="text-primary size-3.5" />
            ) : (
              <BookOpen className="text-primary size-3.5" />
            )}
            {reading ? "Edit" : "Read"}
          </button>
        )}

        <ToolbarButton
          icon={Target}
          label="Calendar & Goals"
          active={goalsViewOpen}
          onClick={() => openGoalsCalendarView()}
          size="touch"
        />

        <ToolbarButton
          icon={Ellipsis}
          label="More options"
          onClick={() => setMobileMenuSheetOpen(true)}
          size="touch"
        />
      </div>
    </div>
  );
}
