"use client";

import { Search, Terminal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/uiStore";
import { SearchResultsPanel } from "./SearchResultsPanel";

export function BottomPanel() {
  const activeBottomTab = useUIStore((s) => s.activeBottomTab);
  const setActiveBottomTab = useUIStore((s) => s.setActiveBottomTab);
  const setBottomPanelVisible = useUIStore((s) => s.setBottomPanelVisible);

  return (
    <div className="bg-background flex h-full flex-col">
      <div
        className="flex h-9 shrink-0 items-center border-b bg-[var(--np-tab-inactive-bg)]"
        style={{ borderBottomColor: "var(--np-tab-border)" }}
      >
        <button
          type="button"
          onClick={() => setActiveBottomTab("search")}
          className={cn(
            "focus-visible:ring-ring relative flex h-full items-center gap-2 border-r px-4 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
            activeBottomTab === "search"
              ? "bg-background text-foreground after:bg-primary font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-0.5"
              : "text-muted-foreground hover:bg-[var(--np-menu-hover)]",
          )}
        >
          <Search className="size-3.5" /> Search Results
        </button>
        <button
          type="button"
          onClick={() => setActiveBottomTab("console")}
          className={cn(
            "focus-visible:ring-ring relative flex h-full items-center gap-2 border-r px-4 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
            activeBottomTab === "console"
              ? "bg-background text-foreground after:bg-primary font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-0.5"
              : "text-muted-foreground hover:bg-[var(--np-menu-hover)]",
          )}
        >
          <Terminal className="size-3.5" /> Console
        </button>
        <button
          type="button"
          aria-label="Close panel"
          onClick={() => setBottomPanelVisible(false)}
          className="text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:ring-ring ml-auto flex h-full cursor-pointer items-center rounded-none px-3 transition-colors focus-visible:ring-1 focus-visible:outline-none focus-visible:ring-inset"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1">
        {activeBottomTab === "search" ? (
          <SearchResultsPanel />
        ) : (
          <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-1.5 px-4 text-center text-xs">
            <Terminal className="size-5 opacity-40" />
            <p className="text-foreground/80 font-medium">No console output</p>
            <p className="max-w-sm text-[11px] opacity-80">
              Notes and browser tools run locally — there&apos;s no build or server log to show here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
