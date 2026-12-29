import { useEffect } from "react";
import { toast } from "sonner";
import { offerPasteActionsIn } from "@/lib/monaco/smartPaste";
import { createFile, nextUntitledName } from "@/services/fileOperations";
import { detectPaste } from "@/services/smartPaste/detect";
import { PASTE_EXTENSIONS } from "@/services/smartPaste/pasteActions";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";

/** Pasting while no note is open starts a new note with that text. */
export function usePasteToNewNote(): void {
  useEffect(() => {
    async function onPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable], [role=dialog]")) return;
      const text = e.clipboardData?.getData("text/plain");
      if (!text?.trim()) return;
      e.preventDefault();

      const kind = detectPaste(text);
      const extension = (kind && PASTE_EXTENSIONS[kind]) ?? "txt";
      const name = nextUntitledName(useWorkspaceStore.getState().nodes, null, extension);
      try {
        const id = await createFile(null, name, text);
        offerPasteActionsIn(id);
        useTabsStore.getState().openTab(id);
      } catch {
        toast.error("Couldn't create a note from this paste.");
      }
    }
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);
}
