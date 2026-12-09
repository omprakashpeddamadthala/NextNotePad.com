"use client";

import {
  HardDriveDownload,
  Settings2,
  Search,
  PanelLeft,
  Sparkles,
  Heart,
  Wrench,
} from "lucide-react";
import { FileMenu } from "@/components/menu/FileMenu";
import { EditMenu } from "@/components/menu/EditMenu";
import { SearchMenu } from "@/components/menu/SearchMenu";
import { ViewMenu } from "@/components/menu/ViewMenu";

import { ToolsMenu } from "@/components/menu/ToolsMenu";
import { EncodingMenu } from "@/components/menu/EncodingMenu";
import { LanguageMenu } from "@/components/menu/LanguageMenu";
import { WindowMenu } from "@/components/menu/WindowMenu";
import { HelpMenu } from "@/components/menu/HelpMenu";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { AccountMenu } from "@/components/auth/AccountMenu";
import { SyncStatusBadge } from "@/components/auth/SyncStatusBadge";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { AppLogo } from "@/components/ui/AppLogo";
import { ToolbarButton } from "./ToolbarButton";
import { VoiceDictationButton } from "@/components/editor/VoiceDictationButton";
import { useDialogStore } from "@/store/dialogStore";
import { useDevToolsStore } from "@/store/devToolsStore";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function MenuBar() {
  const authStatus = useAuthStore((s) => s.status);
  const openDialog = useDialogStore((s) => s.openDialog);

  const sidebarVisible = useUIStore((s) => s.sidebarVisible);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const toolsRailVisible = useUIStore((s) => s.toolsRailVisible);
  const toggleToolsRail = useUIStore((s) => s.toggleToolsRail);


  return (
    <TooltipProvider>
      <header
        role="menubar"
        aria-label="Application titlebar and menu"
        className="np-topbar glass-surface relative z-20 flex h-10 shrink-0 items-center justify-between gap-1 px-2 text-xs transition-colors select-none xl:gap-2 xl:px-2.5"
        style={{
          background: "var(--np-rail-bg)",
        }}
      >
        <div className="flex min-w-0 shrink items-center gap-1">
          <button
            type="button"
            onClick={() => openDialog("about")}
            title="About NextNotePad.com"
            aria-label="About NextNotePad.com"
            className="focus-visible:ring-ring/40 mr-0.5 flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 transition-colors duration-150 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-1"
          >
            <AppLogo size="sm" showText={false} showDomain={false} />
            <span className="font-heading hidden items-center text-[13px] leading-none font-bold tracking-tight text-foreground xl:flex">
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
            <EncodingMenu />
            <LanguageMenu />
            <WindowMenu />
            <HelpMenu />
          </nav>
        </div>

        <div className="mx-1 hidden min-w-20 flex-1 items-center justify-center lg:flex">
          <button
            type="button"
            onClick={() => openDialog("quickOpen")}
            title="Search files across all workspaces (Ctrl+P)"
            aria-label="Search files across all workspaces"
            className="np-search-pill group flex h-7 w-full max-w-sm min-w-20 cursor-pointer items-center justify-between gap-2 px-2.5 text-[11.5px] text-muted-foreground"
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <Search className="size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-90" />
              <span className="truncate font-normal">Search files…</span>
            </span>
            <kbd className="border-border/60 bg-muted/50 text-muted-foreground hidden shrink-0 items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[10px] xl:inline-flex">
              Ctrl P
            </kbd>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <div className="lg:hidden">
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
                  "flex size-7 cursor-pointer items-center justify-center rounded-lg border transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring/40",
                  sidebarVisible
                    ? "bg-accent text-foreground border-border/70 shadow-2xs"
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
                aria-label="Open All Developer Tools Hub"
                onClick={() => useDevToolsStore.getState().openHub(null)}
                className="border-border/60 bg-background/60 text-foreground/85 hover:border-primary/35 hover:bg-primary/10 hover:text-primary focus-visible:ring-ring/40 flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium transition-colors duration-150 outline-none focus-visible:ring-1"
              >
                <Wrench className="size-3.5" />
                <span className="hidden lg:inline">All Tools</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Open Developer Tools Hub (45+ tools)
            </TooltipContent>
          </Tooltip>

          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Developer Toolkit"
                aria-pressed={toolsRailVisible}
                onClick={() => toggleToolsRail()}
                className={cn(
                  "flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring/40",
                  toolsRailVisible
                    ? "bg-primary/12 text-primary border-primary/30 shadow-2xs"
                    : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <Sparkles className="size-3.5 text-amber-500" />
                <span className="hidden xl:inline font-medium">Toolkit</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Toggle Developer Toolkit
            </TooltipContent>
          </Tooltip>

          <div className="bg-border/60 mx-0.5 h-4 w-px" />

          <VoiceDictationButton />
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Support Developer"
                onClick={() => openDialog("support")}
                className="text-muted-foreground hover:bg-rose-500/10 hover:text-rose-500 focus-visible:ring-ring/40 flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition-colors duration-150 outline-none focus-visible:ring-1"
              >
                <Heart className="size-3.5 shrink-0 text-rose-500" />
                <span className="hidden 2xl:inline">Support</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Support Developer (UPI / Telegram)
            </TooltipContent>
          </Tooltip>
          <ToolbarButton
            icon={Settings2}
            label="Open Settings (Ctrl+,)"
            onClick={() => openDialog("settings")}
          />
          <InstallAppButton />

          {authStatus === "guest" && (
            <span
              className="border-border/60 bg-muted/50 text-muted-foreground hidden h-6 items-center gap-1.5 rounded-full border px-2 text-[10px] font-medium 2xl:flex"
              title="Guest mode — files stored locally in browser"
            >
              <span className="np-glow-dot size-1.5 rounded-full bg-emerald-500" />
              <HardDriveDownload className="size-2.5 opacity-70" />
              <span>Guest</span>
            </span>
          )}

          <SyncStatusBadge />
          <AccountMenu />
        </div>
      </header>
    </TooltipProvider>
  );
}
