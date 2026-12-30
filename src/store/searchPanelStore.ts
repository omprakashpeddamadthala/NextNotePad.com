import { create } from "zustand";

interface SearchPanelState {
  /** What Find in Files looks for. Kept here so a tag can start a search. */
  query: string;
  setQuery: (query: string) => void;
}

export const useSearchPanelStore = create<SearchPanelState>()((set) => ({
  query: "",
  setQuery: (query) => set({ query }),
}));
