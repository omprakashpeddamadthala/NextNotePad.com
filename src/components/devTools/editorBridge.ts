import { toast } from "sonner";
import { getModel } from "@/lib/monaco/modelRegistry";
import { createFile } from "@/services/fileOperations";
import { getActiveRepository } from "@/services/storage/activeRepository";
import { useEditorInsertStore } from "@/store/editorInsertStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";

export async function getActiveNoteContent(): Promise<{ name: string; content: string } | null> {
  const { tabs, activeTabId } = useTabsStore.getState();
  const activeTab = tabs.find((t) => t.id === activeTabId);
  if (!activeTab) return null;
  const node = useWorkspaceStore.getState().nodes[activeTab.fileId];
  if (!node || node.type !== "file" || node.locked) return null;

  const model = getModel(activeTab.fileId);
  if (model) return { name: node.name, content: model.getValue() };

  const content = await getActiveRepository().readFileContent(activeTab.fileId);
  return { name: node.name, content: content ?? "" };
}

export async function openOutputAsNewTab(filename: string, content: string): Promise<void> {
  const id = await createFile(null, filename, content);
  useTabsStore.getState().openTab(id);
  toast.success(`Opened ${filename} in a new tab`);
}

export async function insertIntoActiveOrNewNote(content: string, fallbackName = "dev-tool-output.txt"): Promise<void> {
  const beginLiveInsert = useEditorInsertStore.getState().beginLiveInsert;
  const session = beginLiveInsert?.();
  if (session) {
    session.commit(content);
    toast.success("Inserted output into active note");
    return;
  }
  await openOutputAsNewTab(fallbackName, content);
}

export async function copyToClipboard(text: string, label = "Output"): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  } catch {
    toast.error("Couldn't copy to clipboard.");
  }
}
