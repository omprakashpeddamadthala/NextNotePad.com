"use client";

import { X } from "lucide-react";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { useDialogStore } from "@/store/dialogStore";
import { useSettingsStore } from "@/store/settingsStore";

function Choice({
  label,
  options,
}: {
  label: string;
  options: { name: string; chosen: boolean; choose: () => void }[];
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium">{label}</p>
      <div role="group" aria-label={label} className="flex gap-1 rounded-lg bg-muted/50 p-1 shadow-sunken">
        {options.map(({ name, chosen, choose }) => (
          <button
            key={name}
            type="button"
            aria-pressed={chosen}
            onClick={choose}
            className={cn(
              "flex-1 cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-md:min-h-9",
              chosen ? "bg-primary/12 text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A few choices for new visitors. A card and not a dialog, so they can ignore it and just write. */
export function FirstVisitCard() {
  const open = useDialogStore((s) => s.open.firstVisit);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const vsCodeKeys = useSettingsStore((s) => s.settings.vsCodeKeys);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const isMobile = useIsMobile();
  if (!open) return null;

  const close = () => setDialogOpen("firstVisit", false);

  return (
    <aside
      aria-label="Set up NextNotePad"
      className="animate-in fade-in slide-in-from-bottom-2 fixed right-3 bottom-20 z-40 w-[min(20rem,calc(100vw-1.5rem))] space-y-3 rounded-2xl border border-border/70 bg-popover p-4 text-popover-foreground shadow-floating duration-200 md:bottom-10"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Make it yours</h2>
          <p className="text-xs text-muted-foreground">You can change all of this later in Settings.</p>
        </div>
        <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Close" onClick={close}>
          <X className="size-3.5" />
        </Button>
      </div>

      <Choice
        label="Theme"
        options={[
          { name: "Dark", chosen: theme === "notepad-dark", choose: () => setTheme("notepad-dark") },
          { name: "Light", chosen: theme === "notepad-light", choose: () => setTheme("notepad-light") },
        ]}
      />
      {!isMobile && (
        <Choice
          label="What Ctrl+D does"
          options={[
            { name: "Copy the line", chosen: !vsCodeKeys, choose: () => updateSettings({ vsCodeKeys: false }) },
            { name: "Next match (VS Code)", chosen: vsCodeKeys, choose: () => updateSettings({ vsCodeKeys: true }) },
          ]}
        />
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-medium">Where to save</p>
        <p className="text-xs text-muted-foreground">
          Notes are saved in this browser. Sign in to keep them in your own Google Drive instead.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 w-full gap-2 text-xs"
          onClick={() => {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/api/auth/google");
          }}
        >
          <GoogleIcon /> Use Google Drive
        </Button>
      </div>

      <Button
        type="button"
        size="sm"
        className="w-full"
        onClick={() => {
          close();
          runAction("file.new");
        }}
      >
        Start writing
      </Button>
    </aside>
  );
}
