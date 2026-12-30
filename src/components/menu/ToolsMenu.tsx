"use client";

import {
  Braces,
  Command as CommandIcon,
  FileCode,
  FileDiff,
  Sparkles,
  SpellCheck,
  Wand2,
  Wrench,
} from "lucide-react";
import { TopMenu } from "./TopMenu";
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { VoiceDictationItem } from "@/components/editor/VoiceDictationItem";
import { DEV_TOOL_COUNT } from "@/lib/constants/devTools";
import { SHORTCUT_BY_ACTION } from "@/lib/constants/shortcuts";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { useDevToolsStore } from "@/store/devToolsStore";

export function ToolsMenu() {
  return (
    <TopMenu label="Tools">
      <DropdownMenuItem onSelect={() => useDevToolsStore.getState().openHub(null)}>
        <Wrench /> Developer Tools ({DEV_TOOL_COUNT})
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("tools.snippets.insert")}>
        <Braces /> Insert Snippet…
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("tools.diffChecker")}>
        <FileDiff /> Diff Checker
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Sparkles /> AI
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-60">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            Sends your text to Google Gemini
          </DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => runAction("tools.ai.fixGrammar")}>
            <SpellCheck /> Fix Grammar &amp; Spelling
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => runAction("tools.ai.generateMdSyntax")}>
            <FileCode /> Turn into Markdown
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => runAction("tools.ai.generatePrompt")}>
            <Wand2 /> Generate Prompt
          </DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <VoiceDictationItem />
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => runAction("view.commandPalette")}>
        <CommandIcon /> Change Note Text…
        <DropdownMenuShortcut>{SHORTCUT_BY_ACTION["view.commandPalette"].keys}</DropdownMenuShortcut>
      </DropdownMenuItem>
    </TopMenu>
  );
}
