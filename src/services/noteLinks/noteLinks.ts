import { toast } from "sonner";
import { mapConcurrent } from "@/lib/utils/mapConcurrent";
import { isInternalGoalsNode } from "@/lib/utils/treeUtils";
import { readNoteContent } from "@/services/copyNote";
import { createFile } from "@/services/fileOperations";
import { openFileForUser } from "@/services/openFile";
import { useSearchPanelStore } from "@/store/searchPanelStore";
import { useUIStore } from "@/store/uiStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode } from "@/types/file";
import { findNoteLinks, resolveNoteLink } from "./noteLinkText";

/** Opens the linked note. A link to a note that doesn't exist yet creates it beside the current one. */
export async function openNoteLink(target: string, fromId: string | null): Promise<void> {
  const { nodes } = useWorkspaceStore.getState();
  const note = resolveNoteLink(nodes, target, fromId);
  if (note) {
    openFileForUser(note.id);
    return;
  }
  const name = target.split("/").at(-1)!.replace(/[\\:*?"<>|]/g, "-");
  try {
    const parentId = (fromId && nodes[fromId]?.parentId) || null;
    const id = await createFile(parentId, /\.[^.]+$/.test(name) ? name : `${name}.md`, `# ${name}\n\n`);
    useUIStore.getState().setMarkdownEditing(id, true);
    openFileForUser(id);
    toast.success(`Created "${name}"`);
  } catch {
    toast.error(`Couldn't create "${name}".`);
  }
}

/** Lists every note with this tag, using Find in Files. */
export function showTag(tag: string): void {
  useSearchPanelStore.getState().setQuery(`#${tag}`);
  useUIStore.getState().setActiveBottomTab("search");
  useUIStore.getState().setBottomPanelVisible(true);
}

/** Links of notes that were already read, so only changed notes are read again. */
const knownLinks = new Map<string, { updatedAt: number; targets: string[] }>();

/** Notes that link to this one. */
export async function findBacklinks(fileId: string): Promise<{ notes: FileNode[]; failed: number }> {
  const { nodes } = useWorkspaceStore.getState();
  const files = Object.values(nodes).filter(
    (n): n is FileNode =>
      n.type === "file" && !n.deleted && !n.locked && n.id !== fileId && !isInternalGoalsNode(nodes, n),
  );
  const notes: FileNode[] = [];
  let failed = 0;
  await mapConcurrent(files, 8, async (file) => {
    let known = knownLinks.get(file.id);
    if (known?.updatedAt !== file.updatedAt) {
      try {
        known = {
          updatedAt: file.updatedAt,
          targets: findNoteLinks(await readNoteContent(file.id)).map((link) => link.target),
        };
        knownLinks.set(file.id, known);
      } catch {
        failed += 1;
        return;
      }
    }
    if (known?.targets.some((target) => resolveNoteLink(nodes, target, file.id)?.id === fileId)) notes.push(file);
  });
  return { notes: notes.sort((a, b) => a.name.localeCompare(b.name)), failed };
}
