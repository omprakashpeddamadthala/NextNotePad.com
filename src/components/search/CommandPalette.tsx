"use client";

import { Fragment, useState } from "react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
} from "@/components/ui/command";
import { useDialogStore } from "@/store/dialogStore";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { SHORTCUTS, shortcutKeys } from "@/lib/constants/shortcuts";
import { PALETTE_COMMAND_GROUPS, searchCommands, type PaletteCommand } from "@/services/shortcuts/paletteCommands";
import { useSettingsStore } from "@/store/settingsStore";


export function CommandPalette() {
  const open = useDialogStore((s) => s.open.commandPalette);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  const setOpen = (v: boolean) => setDialogOpen("commandPalette", v);
  const isMobile = useIsMobile();
  const vsCodeKeys = useSettingsStore((s) => s.settings.vsCodeKeys);
  const [search, setSearch] = useState("");
  const query = search.trim();
  const matches = query ? searchCommands(query) : [];
  const groups: typeof PALETTE_COMMAND_GROUPS = !query
    ? PALETTE_COMMAND_GROUPS
    : matches.length > 0
      ? [["Best matches", matches]]
      : [];

  function keysFor(cmd: PaletteCommand): string | undefined {
    const builtIn = SHORTCUTS.find((s) => s.action === cmd.id);
    return builtIn ? shortcutKeys(builtIn.action, vsCodeKeys) : cmd.shortcut;
  }

  function handleSelect(cmd: PaletteCommand) {
    setOpen(false);
    setSearch("");
    cmd.run();
  }

  return (
    // cmdk keeps groups in a fixed order and sorts before new rows exist, so the search is done here.
    <CommandDialog
      shouldFilter={false}
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setSearch("");
      }}
      className={
        isMobile
          ? "top-[calc(0.5rem+env(safe-area-inset-top))] max-w-[calc(100%-1rem)] rounded-2xl!"
          : undefined
      }
    >
      <CommandInput
        className={isMobile ? "text-base" : undefined}
        placeholder="Type a command…"
        value={search}
        onValueChange={setSearch}
      />
      <CommandList className={isMobile ? "max-h-[calc(100dvh-7rem)]" : undefined}>
        <CommandEmpty>No commands found.</CommandEmpty>
        {groups.map(([category, categoryCommands], i) => (
          <Fragment key={category}>
            {i > 0 && <CommandSeparator />}
            <CommandGroup heading={category}>
              {categoryCommands.map((cmd) => {
                const Icon = cmd.icon;
                const keys = keysFor(cmd);
                return (
                  <CommandItem
                    key={cmd.id}
                    value={`${cmd.label} ${cmd.category}`}
                    onSelect={() => handleSelect(cmd)}
                  >
                    {Icon && <Icon className="size-4 shrink-0" />}
                    <span>{cmd.label}</span>
                    {keys && <CommandShortcut>{keys}</CommandShortcut>}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </Fragment>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
