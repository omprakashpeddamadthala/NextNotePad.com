import { toast } from "sonner";
import { collectSubtree } from "@/lib/utils/treeUtils";
import { readNoteContent } from "@/services/copyNote";
import { createFile } from "@/services/fileOperations";
import { ensureRootFolder, findRootFolder } from "@/services/rootFolder";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode } from "@/types/file";
import { formatSnippet, parseSnippet, type Snippet } from "./snippetText";

export const SNIPPETS_FOLDER = "Snippets";

/** Every unlocked note in the Snippets folder. Snippets are normal notes, so nothing else stores them. */
export async function loadSnippets(): Promise<{ snippets: Snippet[]; failed: number }> {
  const { nodes } = useWorkspaceStore.getState();
  const folder = findRootFolder(nodes, SNIPPETS_FOLDER);
  if (!folder) return { snippets: [], failed: 0 };

  const files = collectSubtree(nodes, folder.id).filter(
    (n): n is FileNode => n.type === "file" && !n.deleted && !n.locked,
  );
  const results = await Promise.allSettled(
    files.map(async (file) => ({
      id: file.id,
      name: file.name.replace(/\.[^.]+$/, ""),
      ...parseSnippet(await readNoteContent(file.id)),
    })),
  );
  const snippets = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
  return {
    snippets: snippets.sort((a, b) => a.name.localeCompare(b.name)),
    failed: results.length - snippets.length,
  };
}

/** Returns false when nothing was saved; the reason is shown to the user. */
export async function saveSnippet(input: {
  name: string;
  tags: string;
  body: string;
  extension: string;
}): Promise<boolean> {
  const name = input.name.replace(/[\\/:*?"<>|]/g, "-").trim();
  if (!name) return false;
  try {
    const folderId = await ensureRootFolder(SNIPPETS_FOLDER);
    await createFile(folderId, `${name}.${input.extension}`, formatSnippet(input.body, input.tags));
    toast.success(`Saved "${name}" to your ${SNIPPETS_FOLDER} folder`);
    return true;
  } catch (err) {
    // createFile already explains a name that is taken.
    if (!(err instanceof Error && err.message === "duplicate-name")) toast.error("Couldn't save this snippet.");
    return false;
  }
}
