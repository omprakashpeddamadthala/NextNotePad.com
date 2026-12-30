import { create } from "zustand";

type DialogName =
  | "search"
  | "settings"
  | "about"
  | "exportImport"
  | "workspaceStats"
  | "templates"
  | "support"
  | "runbookValues"
  | "firstVisit";

interface DialogState {
  open: Record<DialogName, boolean>;
  /** What is typed in the search box. A leading ">" shows commands only. */
  searchText: string;
}

interface DialogActions {
  openSearch: (text?: string) => void;
  setSearchText: (text: string) => void;
  openDialog: (name: DialogName) => void;
  closeDialog: (name: DialogName) => void;
  setDialogOpen: (name: DialogName, open: boolean) => void;
}

const initialOpen: Record<DialogName, boolean> = {
  search: false,
  settings: false,
  about: false,
  exportImport: false,
  workspaceStats: false,
  templates: false,
  support: false,
  runbookValues: false,
  firstVisit: false,
};

export const useDialogStore = create<DialogState & DialogActions>()((set) => ({
  open: initialOpen,
  searchText: "",
  openSearch: (text = "") => set((s) => ({ open: { ...s.open, search: true }, searchText: text })),
  setSearchText: (searchText) => set({ searchText }),
  openDialog: (name) => set((s) => ({ open: { ...s.open, [name]: true } })),
  closeDialog: (name) => set((s) => ({ open: { ...s.open, [name]: false } })),
  setDialogOpen: (name, value) => set((s) => ({ open: { ...s.open, [name]: value } })),
}));
