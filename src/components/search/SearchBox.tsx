"use client";

import { Fragment, useEffect, useState } from "react";
import { Braces, FolderGit2, type LucideIcon } from "lucide-react";
import { insertIntoActiveOrNewNote } from "@/components/devTools/editorBridge";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useSearchableFiles, type SearchableFile } from "@/hooks/useSearchableFiles";
import { SHORTCUTS, shortcutKeys } from "@/lib/constants/shortcuts";
import { getFileIcon } from "@/lib/fileIcons";
import { orderGroups, rank, type ResultGroup } from "@/services/search/rank";
import { PALETTE_COMMAND_GROUPS, searchCommands, type PaletteCommand } from "@/services/shortcuts/paletteCommands";
import { loadSnippets } from "@/services/snippets/snippets";
import { fillSnippet, matchesSnippet, snippetFields, type Snippet } from "@/services/snippets/snippetText";
import { useDialogStore } from "@/store/dialogStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useSnippetsStore } from "@/store/snippetsStore";

const MAX_FILES = 50;
/** Snippets whose text matches rank below anything that matches by name. */
const TEXT_MATCH_SCORE = 0.2;

interface Entry {
  key: string;
  label: string;
  detail?: string;
  icon?: LucideIcon | ReturnType<typeof getFileIcon>;
  /** Set for files outside the open workspace. */
  workspace?: string;
  keys?: string;
  run: () => void;
}

/** One place to find files, commands, tools and snippets. Starting with ">" shows commands only. */
export function SearchBox() {
  const open = useDialogStore((s) => s.open.search);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  const text = useDialogStore((s) => s.searchText);
  const setText = useDialogStore((s) => s.setSearchText);
  const vsCodeKeys = useSettingsStore((s) => s.settings.vsCodeKeys);
  const isMobile = useIsMobile();
  const { files, openFile, activeWorkspaceId } = useSearchableFiles(open);
  const [snippets, setSnippets] = useState<Snippet[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void loadSnippets().then((loaded) => !cancelled && setSnippets(loaded.snippets));
    return () => {
      cancelled = true;
    };
  }, [open]);

  function commandEntry(cmd: PaletteCommand): Entry {
    const builtIn = SHORTCUTS.find((s) => s.action === cmd.id);
    return {
      key: `command:${cmd.id}`,
      label: cmd.label,
      icon: cmd.icon,
      keys: builtIn ? shortcutKeys(builtIn.action, vsCodeKeys) : cmd.shortcut,
      run: cmd.run,
    };
  }

  function fileEntry(file: SearchableFile): Entry {
    const elsewhere = file.workspaceId && activeWorkspaceId && file.workspaceId !== activeWorkspaceId;
    return {
      key: `file:${file.workspaceId ?? ""}:${file.id}`,
      label: file.name,
      detail: file.path.slice(0, -file.name.length).replace(/^\/|\/$/g, ""),
      icon: getFileIcon(file.name),
      workspace: elsewhere ? file.workspaceName : undefined,
      run: () => void openFile(file),
    };
  }

  function snippetEntry(snippet: Snippet): Entry {
    return {
      key: `snippet:${snippet.id}`,
      label: snippet.name,
      detail: snippet.body.trim().split("\n")[0],
      icon: Braces,
      run: () => {
        if (snippetFields(snippet.body).length > 0) useSnippetsStore.getState().openInsert(snippet);
        else void insertIntoActiveOrNewNote(fillSnippet(snippet.body, {}, new Date()), `${snippet.name}.txt`);
      },
    };
  }

  function findGroups(): { heading: string; items: Entry[] }[] {
    const commandsOnly = text.startsWith(">");
    const query = (commandsOnly ? text.slice(1) : text).trim();
    if (!query) {
      return commandsOnly
        ? PALETTE_COMMAND_GROUPS.map(([heading, commands]) => ({ heading, items: commands.map(commandEntry) }))
        : files.length > 0
          ? [{ heading: "Files, recent first", items: files.slice(0, MAX_FILES).map(fileEntry) }]
          : [];
    }
    const commands: ResultGroup<Entry> = {
      heading: "Commands and tools",
      max: commandsOnly ? 100 : 8,
      results: searchCommands(query).map(({ item, score }) => ({ item: commandEntry(item), score })),
    };
    if (commandsOnly) return orderGroups([commands]);
    return orderGroups<Entry>([
      {
        heading: "Files",
        max: 20,
        results: rank(files, query, (f) => [`${f.name} ${f.path} ${f.workspaceName ?? ""}`]).map(({ item, score }) => ({
          item: fileEntry(item),
          score,
        })),
      },
      commands,
      {
        heading: "Snippets, press Enter to insert",
        max: 6,
        results: snippets
          .filter((snippet) => matchesSnippet(snippet, query))
          .map((snippet) => ({
            item: snippetEntry(snippet),
            score: Math.max(TEXT_MATCH_SCORE, rank([snippet], query, (s) => [s.name, s.tags])[0]?.score ?? 0),
          }))
          .sort((a, b) => b.score - a.score),
      },
    ]);
  }

  const groups = open ? findGroups() : [];

  return (
    <CommandDialog
      // cmdk keeps groups in a fixed order and sorts before new rows exist, so the search is done here.
      shouldFilter={false}
      open={open}
      onOpenChange={(v) => setDialogOpen("search", v)}
      title="Search"
      description="Search files, commands, tools and snippets"
      className={
        isMobile
          ? "top-[calc(0.5rem+env(safe-area-inset-top))] max-w-[calc(100%-1rem)] rounded-2xl!"
          : "sm:max-w-xl"
      }
    >
      <CommandInput
        className={isMobile ? "text-base" : undefined}
        placeholder={isMobile ? "Search everything…" : "Search files, commands, tools and snippets…"}
        value={text}
        onValueChange={setText}
        onFocus={(e) => {
          // The dialog selects the text on opening, so the first key would replace the ">".
          const input = e.currentTarget;
          requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
        }}
      />
      <CommandList className={isMobile ? "max-h-[calc(100dvh-9rem)]" : "max-h-96"}>
        <CommandEmpty>{text.trim() ? "Nothing found." : "Type to search."}</CommandEmpty>
        {groups.map(({ heading, items }, i) => (
          <Fragment key={heading}>
            {i > 0 && <CommandSeparator />}
            <CommandGroup heading={heading}>
              {items.map((entry) => {
                const Icon = entry.icon;
                return (
                  <CommandItem
                    key={entry.key}
                    value={entry.key}
                    onSelect={() => {
                      setDialogOpen("search", false);
                      entry.run();
                    }}
                  >
                    {Icon && <Icon className="size-4 shrink-0" />}
                    <span className="truncate">{entry.label}</span>
                    {entry.workspace && (
                      <span
                        title={`Workspace: ${entry.workspace}`}
                        className="inline-flex max-w-32 shrink-0 items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                      >
                        <FolderGit2 className="size-2.5!" />
                        <span className="truncate">{entry.workspace}</span>
                      </span>
                    )}
                    {entry.detail && (
                      <span className="min-w-0 flex-1 truncate pl-3 text-right text-[11px] text-muted-foreground">
                        {entry.detail}
                      </span>
                    )}
                    {entry.keys && <CommandShortcut>{entry.keys}</CommandShortcut>}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </Fragment>
        ))}
      </CommandList>
      <p className="border-t border-border/60 px-3 pt-2 pb-1 text-[11px] text-muted-foreground">
        Start with <kbd className="rounded border bg-muted px-1 font-mono">&gt;</kbd> to see commands only.
      </p>
    </CommandDialog>
  );
}
