"use client";

import {
  BarChart3,
  Braces,
  Command as CommandIcon,
  FileCode,
  FileDiff,
  Sparkles,
  Wand2,
  Wrench,
} from "lucide-react";
import { TopMenu } from "./TopMenu";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
} from "@/components/ui/dropdown-menu";
import { VoiceDictationButton } from "@/components/editor/VoiceDictationButton";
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
      <DropdownMenuItem onSelect={() => runAction("tools.textStats")}>
        <BarChart3 /> Word / Character Count
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => runAction("tools.ai.fixGrammar")}>
        <Sparkles /> Fix Grammar &amp; Spelling (AI)
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("tools.ai.generateMdSyntax")}>
        <FileCode /> Generate MD Syntax (AI)
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => runAction("tools.ai.generatePrompt")}>
        <Wand2 /> Generate Prompt (AI)
      </DropdownMenuItem>
      <VoiceDictationButton variant="menu" />
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => runAction("view.commandPalette")}>
        <CommandIcon /> Change Note Text…
        <DropdownMenuShortcut>{SHORTCUT_BY_ACTION["view.commandPalette"].keys}</DropdownMenuShortcut>
      </DropdownMenuItem>
    </TopMenu>
  );
}
