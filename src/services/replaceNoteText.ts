import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { getActiveRepository } from "@/services/storage/activeRepository";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";

/** Saves new text for a note and shows it in an open editor too, where Undo (Ctrl+Z) still works. */
export async function replaceNoteText(fileId: string, content: string): Promise<void> {
  await getActiveRepository().writeFileContent(fileId, content);
  const model = modelRegistry.getModel(fileId);
  if (model) {
    // Mark saved first so the editor doesn't treat the new text as unsaved.
    modelRegistry.markSaved(fileId, content);
    model.pushEditOperations([], [{ range: model.getFullModelRange(), text: content }], () => null);
  }
  useWorkspaceStore.getState().updateNode(fileId, { size: content.length });
  const { tabs, setDirty } = useTabsStore.getState();
  for (const tab of tabs) if (tab.fileId === fileId) setDirty(tab.id, false);
}
