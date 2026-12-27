"use client";

import {
  Settings2,
  Search,
  PanelLeft,
  Sparkles,
  Target,
  Wrench,
} from "lucide-react";
import { FileMenu } from "@/components/menu/FileMenu";
import { EditMenu } from "@/components/menu/EditMenu";
import { SearchMenu } from "@/components/menu/SearchMenu";
import { ViewMenu } from "@/components/menu/ViewMenu";
import { ToolsMenu } from "@/components/menu/ToolsMenu";
import { MoreMenu } from "@/components/menu/MoreMenu";
import { useUIStore } from "@/store/uiStore";
import { AccountMenu } from "@/components/auth/AccountMenu";
import { SyncStatusBadge } from "@/components/auth/SyncStatusBadge";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { AppLogo } from "@/components/ui/AppLogo";
import { ToolbarButton } from "./ToolbarButton";
import { VoiceDictationButton } from "@/components/editor/VoiceDictationButton";
import { useDialogStore } from "@/store/dialogStore";
import { useDevToolsStore } from "@/store/devToolsStore";
import { useGoalsViewStore } from "@/store/goalsViewStore";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function MenuBar() {
  const openDialog = useDialogStore((s) => s.openDialog);

  const sidebarVisible = useUIStore((s) => s.sidebarVisible);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const toolsRailVisible = useUIStore((s) => s.toolsRailVisible);
  const toggleToolsRail = useUIStore((s) => s.toggleToolsRail);
  const goalsViewOpen = useGoalsViewStore((s) => s.isOpen);

  return (
    <TooltipProvider>
      <header
        role="menubar"
        aria-label="Application titlebar and menu"
        className="np-topbar np-desktop-topbar relative z-20 flex h-11 shrink-0 items-center justify-between gap-2 px-3 text-xs select-none"
      >
        {/* Left: Brand + Core Menus */}
        <div className="flex min-w-0 shrink items-center gap-1.5">
          <button
            type="button"
            onClick={() => openDialog("about")}
            title="About NextNotePad.com"
            aria-label="About NextNotePad.com"
            className="focus-visible:ring-ring/40 flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 transition-colors duration-150 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-1"
          >
            <AppLogo size="sm" showText={false} showDomain={false} />
            <span className="font-heading hidden items-center text-[13.5px] leading-none font-bold tracking-tight text-foreground xl:flex">
              <span className="np-brand-gradient">Next</span>
              <span>NotePad</span>
              <span className="ml-px text-[11px] font-semibold text-amber-500">.com</span>
            </span>
          </button>

          <div className="bg-border/60 mx-0.5 h-4 w-px shrink-0" />

          <nav
            aria-label="Menu bar"
            className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto"
          >
            <FileMenu />
            <EditMenu />
            <SearchMenu />
            <ViewMenu />
            <ToolsMenu />
            <MoreMenu />
          </nav>
        </div>

        {/* Center: Quick Search */}
        <div className="mx-2 hidden min-w-28 flex-1 items-center justify-center md:flex">
          <button
            type="button"
            onClick={() => openDialog("quickOpen")}
            title="Search files across all workspaces (Ctrl+P)"
            aria-label="Search files across all workspaces"
            className="np-search-pill group flex h-7.5 w-full max-w-md min-w-28 cursor-pointer items-center justify-between gap-2 px-3 text-[12px] text-muted-foreground"
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <Search className="size-3.5 shrink-0 opacity-65 transition-opacity group-hover:opacity-100" />
              <span className="truncate font-normal">Search files…</span>
            </span>
            <kbd className="border-border/60 bg-muted/60 text-muted-foreground hidden shrink-0 items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[10px] lg:inline-flex">
              Ctrl P
            </kbd>
          </button>
        </div>

        {/* Right: Primary Workspace Actions + Utilities + Account */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="md:hidden">
            <ToolbarButton
              icon={Search}
              label="Search files (Ctrl+P)"
              onClick={() => openDialog("quickOpen")}
            />
          </div>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Toggle Side Bar (Ctrl+B)"
                aria-pressed={sidebarVisible}
                onClick={() => toggleSidebar()}
                className={cn(
                  "flex size-7.5 cursor-pointer items-center justify-center rounded-lg border transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring/40",
                  sidebarVisible
                    ? "bg-accent text-foreground border-border/70 shadow-sunken"
                    : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <PanelLeft className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Toggle Side Bar (Ctrl+B)
            </TooltipContent>
          </Tooltip>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Open Calendar & Goals"
                aria-pressed={goalsViewOpen}
                onClick={() => openGoalsCalendarView()}
                className={cn(
                  "flex h-7.5 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring/40",
                  goalsViewOpen
                    ? "bg-primary text-primary-foreground border-primary shadow-key"
                    : "border-border/70 bg-background/70 text-foreground shadow-raised active:translate-y-px active:shadow-sunken hover:border-primary/40 hover:bg-primary/10 hover:text-primary",
                )}
              >
                <Target className="size-3.5" />
                <span>Goals</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Calendar &amp; Goals (Monthly &amp; Weekly)
            </TooltipContent>
          </Tooltip>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Open Developer Tools Hub"
                onClick={() => useDevToolsStore.getState().openHub(null)}
                className="border-border/70 bg-background/70 text-foreground shadow-raised active:translate-y-px active:shadow-sunken hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:ring-ring/40 flex h-7.5 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-1"
              >
                <Wrench className="size-3.5" />
                <span className="hidden lg:inline">Dev Tools</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Developer Tools Hub (45+ tools)
            </TooltipContent>
          </Tooltip>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Toggle Quick Toolkit"
                aria-pressed={toolsRailVisible}
                onClick={() => toggleToolsRail()}
                className={cn(
                  "flex h-7.5 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring/40",
                  toolsRailVisible
                    ? "bg-primary/12 text-primary border-primary/30 shadow-sunken"
                    : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <Sparkles className="size-3.5 text-amber-500" />
                <span className="hidden xl:inline">Toolkit</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Toggle Quick Toolkit Sidebar
            </TooltipContent>
          </Tooltip>

          <div className="bg-border/60 mx-0.5 h-4 w-px shrink-0" />

          <VoiceDictationButton />
          <ToolbarButton
            icon={Settings2}
            label="Settings (Ctrl+,)"
            onClick={() => openDialog("settings")}
          />
          <InstallAppButton />

          <div className="bg-border/60 mx-0.5 h-4 w-px shrink-0" />

          <SyncStatusBadge />
          <AccountMenu />
        </div>
      </header>
    </TooltipProvider>
  );
}
