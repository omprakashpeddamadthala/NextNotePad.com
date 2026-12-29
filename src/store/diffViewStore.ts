import { create } from "zustand";

export interface DiffView {
  leftTabId: string;
  rightTabId: string;
}

interface DiffViewState {
  diffView: DiffView | null;
  /** Two empty panes to paste into, not tied to any note. */
  scratchOpen: boolean;
  openScratch: () => void;
  openDiff: (leftTabId: string, rightTabId: string) => void;
  closeDiff: () => void;
  swapDiff: () => void;
}

export const useDiffViewStore = create<DiffViewState>((set) => ({
  diffView: null,
  scratchOpen: false,
  openScratch: () => set({ diffView: null, scratchOpen: true }),
  openDiff: (leftTabId, rightTabId) =>
    set({ diffView: { leftTabId, rightTabId }, scratchOpen: false }),
  closeDiff: () => set({ diffView: null, scratchOpen: false }),
  swapDiff: () =>
    set((state) =>
      state.diffView
        ? { diffView: { leftTabId: state.diffView.rightTabId, rightTabId: state.diffView.leftTabId } }
        : state,
    ),
}));
