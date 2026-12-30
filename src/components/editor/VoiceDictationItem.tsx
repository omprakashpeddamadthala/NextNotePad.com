"use client";

import { Mic } from "lucide-react";
import { DropdownMenuItem, DropdownMenuShortcut } from "@/components/ui/dropdown-menu";
import { useDictationStore } from "@/store/dictationStore";
import { toggleDictation } from "@/services/dictation/dictationController";
import { DICTATION_HOTKEY_LABEL } from "@/hooks/useDictationHotkey";

export function VoiceDictationItem() {
  const listening = useDictationStore((s) => s.phase === "listening");
  return (
    <DropdownMenuItem onSelect={() => toggleDictation()}>
      <Mic /> {listening ? "Stop Voice Typing" : "Voice Typing"}
      <DropdownMenuShortcut>Hold {DICTATION_HOTKEY_LABEL}</DropdownMenuShortcut>
    </DropdownMenuItem>
  );
}
