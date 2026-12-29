import { create } from "zustand";

interface SnippetsState {
  /** "insert" picks a saved snippet; "save" stores the selected text as a new one. */
  mode: "insert" | "save" | null;
  selection: { text: string; extension: string };
  openInsert: () => void;
  openSave: (text: string, extension: string) => void;
  close: () => void;
}

export const useSnippetsStore = create<SnippetsState>()((set) => ({
  mode: null,
  selection: { text: "", extension: "txt" },
  openInsert: () => set({ mode: "insert" }),
  openSave: (text, extension) => set({ mode: "save", selection: { text, extension } }),
  close: () => set({ mode: null }),
}));
