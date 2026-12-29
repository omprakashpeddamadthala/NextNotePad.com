"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SaveStatusDot } from "@/components/auth/SaveStatusDot";
import { useSaveStatus } from "@/hooks/useSaveStatus";
import { useDialogStore } from "@/store/dialogStore";
import { useSettingsStore } from "@/store/settingsStore";
import { GeneralSettingsTab } from "./GeneralSettingsTab";
import { EditorSettingsTab } from "./EditorSettingsTab";
import { ThemesSettingsTab } from "./ThemesSettingsTab";
import { SecuritySettingsTab } from "./SecuritySettingsTab";
import {
  Palette,
  Settings2,
  SlidersHorizontal,
  Code2,
  RotateCcw,
  X,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type SettingsTabKey = "general" | "editor" | "themes" | "security";

interface TabItem {
  id: SettingsTabKey;
  label: string;
  subtitle: string;
  icon: typeof SlidersHorizontal;
  badge?: string;
}

const TABS: TabItem[] = [
  {
    id: "general",
    label: "General",
    subtitle: "Session, autosave & defaults",
    icon: SlidersHorizontal,
  },
  {
    id: "editor",
    label: "Editor",
    subtitle: "Fonts, indentation & preview",
    icon: Code2,
  },
  {
    id: "themes",
    label: "Themes",
    subtitle: "Appearance & color schemes",
    icon: Palette,
  },
  {
    id: "security",
    label: "Security",
    subtitle: "Password lock & privacy",
    icon: Shield,
  },
];

export function SettingsDialog() {
  const saveStatus = useSaveStatus();
  const open = useDialogStore((s) => s.open.settings);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  const resetSettings = useSettingsStore((s) => s.resetSettings);
  const [activeTab, setActiveTab] = useState<SettingsTabKey>("general");

  const handleResetDefaults = () => {
    resetSettings();
    toast.success("Settings have been reset to factory defaults.");
  };

  const currentTabDef = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <Dialog open={open} onOpenChange={(v) => setDialogOpen("settings", v)}>
      <DialogContent
        showCloseButton={false}
        className="h-[min(720px,90dvh)] max-h-[90dvh] max-w-[calc(100%-1rem)] gap-0 overflow-hidden rounded-2xl border-border/70 bg-card/95 p-0 shadow-top backdrop-blur-2xl sm:max-w-4xl lg:max-w-5xl"
      >
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <div className="flex h-full flex-col overflow-hidden md:flex-row">
          <aside className="flex w-full shrink-0 flex-col justify-between border-b border-border/70 bg-muted/20 md:w-64 md:border-r md:border-b-0">
            <div>
              <div className="flex items-center justify-between border-b border-border/50 px-4 py-3 sm:p-5 sm:pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20 shadow-raised sm:size-9">
                    <Settings2 className="size-4 sm:size-5" />
                  </div>
                  <div>
                    <h3 className="font-heading flex items-center gap-1.5 text-sm font-semibold tracking-tight text-foreground">
                      Preferences
                    </h3>
                    <p className="text-[11px] text-muted-foreground">Editor &amp; Workspace</p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setDialogOpen("settings", false)}
                  className="size-8 cursor-pointer rounded-lg border-border/70 text-muted-foreground hover:text-foreground md:hidden"
                  aria-label="Close settings"
                >
                  <X className="size-4" />
                </Button>
              </div>

              <nav
                aria-label="Settings sections"
                className="grid grid-cols-4 gap-1 p-1.5 md:flex md:flex-col md:gap-0 md:space-y-1 md:p-3"
              >
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "group flex cursor-pointer items-center justify-center rounded-xl px-2 py-2 text-center transition-all md:w-full md:justify-between md:px-3 md:py-2.5 md:text-left",
                        isActive
                          ? "bg-primary/10 font-medium text-primary shadow-raised"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                      )}
                    >
                      <div className="flex min-w-0 flex-col items-center gap-1 md:flex-row md:gap-3">
                        <Icon
                          className={cn(
                            "size-4 shrink-0 transition-colors",
                            isActive
                              ? "text-primary"
                              : "text-muted-foreground group-hover:text-foreground",
                          )}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-medium leading-none md:text-xs">
                            {tab.label}
                          </div>
                          <div
                            className={cn(
                              "mt-1 hidden truncate text-[10px] md:block",
                              isActive ? "text-primary" : "text-muted-foreground",
                            )}
                          >
                            {tab.subtitle}
                          </div>
                        </div>
                      </div>

                      {tab.badge && (
                        <span
                          className={cn(
                            "ml-2 shrink-0 rounded-full px-1.5 py-0.2 text-[10px] font-semibold tracking-wider uppercase",
                            isActive
                              ? "bg-primary/15 text-primary"
                              : "border border-border/50 bg-muted text-muted-foreground",
                          )}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="m-3 hidden rounded-xl border border-border/60 bg-background/50 p-3 md:block">
              <div className="flex items-center gap-2 text-[11px] font-medium text-foreground">
                <SaveStatusDot phase={saveStatus.phase} />
                <span>{saveStatus.label}</span>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                No copy of your notes is kept in our database
              </p>
            </div>
          </aside>

          <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background/50">
            <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card/40 px-4 backdrop-blur-md sm:h-16 sm:px-6">
              <div className="min-w-0">
                <h2 className="font-heading flex items-center gap-2 truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
                  {currentTabDef.label}
                </h2>
                <p className="hidden truncate text-xs text-muted-foreground sm:block">
                  {currentTabDef.subtitle}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1.5 text-xs text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      title="Reset settings to factory defaults"
                    >
                      <RotateCcw className="size-3.5" />
                      <span className="hidden sm:inline">Reset Defaults</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Reset editor settings?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This restores all editor preferences to their defaults. Your notes and files will not be affected.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleResetDefaults}>
                        Reset Defaults
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setDialogOpen("settings", false)}
                  className="hidden size-8 cursor-pointer rounded-lg border-border/70 text-muted-foreground hover:text-foreground md:inline-flex"
                  title="Close settings (Esc)"
                  aria-label="Close settings"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </header>

            <div className="np-scrollbar flex-1 overflow-y-auto p-4 sm:p-6">
              {activeTab === "general" && <GeneralSettingsTab />}
              {activeTab === "editor" && <EditorSettingsTab />}
              {activeTab === "themes" && <ThemesSettingsTab />}
              {activeTab === "security" && <SecuritySettingsTab />}
            </div>
          </main>
        </div>
      </DialogContent>
    </Dialog>
  );
}
