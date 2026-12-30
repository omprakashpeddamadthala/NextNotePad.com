import { toast } from "sonner";
import { getModel } from "@/lib/monaco/modelRegistry";
import type { DevToolDef } from "@/services/devTools/registry";
import { createFile } from "@/services/fileOperations";
import { closeAllSpecialViews } from "@/services/specialViews";
import { getActiveRepository } from "@/services/storage/activeRepository";
import { useEditorInsertStore } from "@/store/editorInsertStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { keepState } from "./useKeptState";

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

/** Puts the open note's text into a tool, or says why it can't. */
export async function loadFromNote(setInput: (text: string) => void): Promise<void> {
  const note = await getActiveNoteContent();
  if (!note) {
    toast.info("Open an unlocked note first to load its text.");
    return;
  }
  setInput(note.content);
  toast.success(`Loaded ${note.name}`);
}

/** The selection last sent to each tool, so reopening a tool does not overwrite what was typed in it. */
const lastFilled = new Map<string, string>();

/** Puts the text selected in the note into a tool that is being opened. */
export function fillFromSelection(tool: DevToolDef): void {
  const key = tool.kind === "transform" ? `${tool.id}.input` : tool.inputKey;
  const text = useEditorInsertStore.getState().getSelection?.();
  if (!key || !text || lastFilled.get(tool.id) === text) return;
  lastFilled.set(tool.id, text);
  keepState(key, text);
}

export async function openOutputAsNewTab(filename: string, content: string): Promise<void> {
  const id = await createFile(null, filename, content);
  closeAllSpecialViews();
  useTabsStore.getState().openTab(id);
  toast.success(`Opened ${filename} in a new tab`);
}

export async function insertIntoActiveOrNewNote(content: string, fallbackName = "dev-tool-output.txt"): Promise<void> {
  if (useEditorInsertStore.getState().insertText?.(content)) {
    toast.success("Inserted into the open note");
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
