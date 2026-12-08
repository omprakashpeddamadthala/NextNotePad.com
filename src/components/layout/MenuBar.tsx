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
        className="np-topbar glass-surface relative z-20 flex h-10 shrink-0 items-center justify-between gap-2 px-2.5 text-xs transition-colors select-none"
        style={{
          background: "var(--np-rail-bg)",
        }}
      >
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => openDialog("about")}
            title="About NextNotePad.com"
            aria-label="About NextNotePad.com"
            className="focus-visible:ring-ring/40 mr-1 flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 transition-all duration-150 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-1"
          >
            <AppLogo size="sm" showText={false} showDomain={false} />
            <span className="font-heading text-[13px] font-bold tracking-tight text-foreground hidden xl:flex items-center leading-none">
              <span className="np-brand-gradient">Next</span>
              <span>NotePad</span>
              <span className="text-amber-500 font-semibold text-[11px] ml-px">.com</span>
            </span>
          </button>

          <div className="mx-0.5 h-4 w-px bg-border/50" />

          <nav aria-label="Menu bar" className="flex items-center gap-0.5">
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

        <div className="mx-2 flex min-w-28 flex-1 items-center justify-center">
          <button
            type="button"
            onClick={() => openDialog("quickOpen")}
            title="Search files across all workspaces (Ctrl+P)"
            aria-label="Search files across all workspaces"
            className="np-search-pill group flex h-7 w-full min-w-28 max-w-xs sm:max-w-sm items-center justify-between gap-2 px-2.5 text-[11.5px] text-muted-foreground cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2 truncate">
              <Search className="size-3.5 shrink-0 opacity-60 group-hover:opacity-90 transition-opacity" />
              <span className="truncate font-normal">
                Search files…
              </span>
            </div>
            <kbd className="hidden xl:inline-flex shrink-0 items-center gap-0.5 rounded border border-border/60 bg-muted/50 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              Ctrl P
            </kbd>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Toggle Side Bar (Ctrl+B)"
                aria-pressed={sidebarVisible}
                onClick={() => toggleSidebar()}
                className={cn(
                  "flex size-7 items-center justify-center rounded-lg border transition-all duration-150 cursor-pointer outline-none",
                  sidebarVisible
                    ? "bg-accent text-foreground border-border/70 shadow-2xs"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/50",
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
                className="flex h-7 items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/10 px-2 text-[11px] font-medium text-primary transition-all duration-150 hover:bg-primary/15 cursor-pointer outline-none"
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
                  "flex h-7 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition-all duration-150 cursor-pointer outline-none border",
                  toolsRailVisible
                    ? "bg-amber-500/15 text-amber-500 border-amber-500/30 shadow-2xs"
                    : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-accent/50",
                )}
              >
                <Sparkles className="size-3.5 text-amber-500" />
                <span className="hidden xl:inline font-medium">Dev Tools</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Toggle Developer Toolkit
            </TooltipContent>
          </Tooltip>

          <div className="mx-0.5 h-4 w-px bg-border/50" />

          <VoiceDictationButton />
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Support Developer"
                onClick={() => openDialog("support")}
                className="flex h-7 items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/8 px-2 text-[11px] font-medium text-rose-500 transition-all duration-150 hover:bg-rose-500/15 hover:border-rose-500/35 cursor-pointer outline-none"
              >
                <Heart className="size-3.5 shrink-0" />
                <span className="hidden 2xl:inline">Support</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              Support Developer (UPI / Telegram)
            </TooltipContent>
          </Tooltip>
          <ToolbarButton
            icon={Settings2}
            label="Open Settings"
            onClick={() => openDialog("settings")}
          />
          <InstallAppButton />

          {authStatus === "guest" && (
            <span
              className="border-border/60 bg-muted/50 text-muted-foreground hidden 2xl:flex h-6 items-center gap-1.5 rounded-full border px-2 text-[10px] font-medium"
              title="Guest mode — files stored locally in browser"
            >
              <span className="size-1.5 rounded-full bg-emerald-500 np-glow-dot" />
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
