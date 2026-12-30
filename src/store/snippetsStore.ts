import { create } from "zustand";
import type { Snippet } from "@/services/snippets/snippetText";

interface SnippetsState {
  /** "insert" picks a saved snippet; "save" stores the selected text as a new one. */
  mode: "insert" | "save" | null;
  selection: { text: string; extension: string };
  /** Chosen in the search box; only its values are still needed. */
  picked: Snippet | null;
  openInsert: (picked?: Snippet) => void;
  openSave: (text: string, extension: string) => void;
  close: () => void;
}

export const useSnippetsStore = create<SnippetsState>()((set) => ({
  mode: null,
  selection: { text: "", extension: "txt" },
  picked: null,
  openInsert: (picked) => set({ mode: "insert", picked: picked ?? null }),
  openSave: (text, extension) => set({ mode: "save", selection: { text, extension } }),
  close: () => set({ mode: null }),
}));
