import { create } from "zustand";
import { MERGED_TOOLS } from "@/lib/constants/devTools";
import type { DevToolCategory } from "@/services/devTools/registry";
import { useUIStore } from "@/store/uiStore";

const FAVORITES_KEY = "np-devtools-favorites";
const RECENT_KEY = "np-devtools-recent";

function readStringArray(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function readToolIds(key: string): string[] {
  return [...new Set(readStringArray(key).map((id) => MERGED_TOOLS[id] ?? id))];
}

function writeStringArray(key: string, items: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {}
}

interface DevToolsState {
  isOpen: boolean;
  /** Shown large in the editor area instead of in the side panel. */
  expanded: boolean;
  activeToolId: string | null;
  category: DevToolCategory | "all";
  searchQuery: string;
  favorites: string[];
  recentToolIds: string[];

  openHub: (toolId?: string | null, category?: DevToolCategory | "all") => void;
  closeHub: () => void;
  setOpen: (open: boolean) => void;
  setExpanded: (expanded: boolean) => void;
  selectTool: (toolId: string | null) => void;
  setCategory: (category: DevToolCategory | "all") => void;
  setSearchQuery: (query: string) => void;
  toggleFavorite: (toolId: string) => void;
  hydratePrefs: () => void;
}

export const useDevToolsStore = create<DevToolsState>()((set, get) => ({
  isOpen: false,
  expanded: false,
  activeToolId: null,
  category: "all",
  searchQuery: "",
  favorites: [],
  recentToolIds: [],

  openHub: (toolId = null, category) => {
    const state = get();
    const recent = toolId
      ? [toolId, ...state.recentToolIds.filter((id) => id !== toolId)].slice(0, 8)
      : state.recentToolIds;
    if (toolId) writeStringArray(RECENT_KEY, recent);
    // `isOpen` drives the phone dialog; on wider screens the docked panel shows the tools.
    useUIStore.setState({ toolsRailVisible: true, focusMode: false });
    set({
      isOpen: true,
      activeToolId: toolId,
      ...(category !== undefined ? { category } : {}),
      recentToolIds: recent,
    });
  },

  closeHub: () => set({ isOpen: false }),

  setOpen: (isOpen) => set({ isOpen }),

  setExpanded: (expanded) => set({ expanded }),

  selectTool: (toolId) => {
    if (!toolId) {
      set({ activeToolId: null });
      return;
    }
    const recent = [toolId, ...get().recentToolIds.filter((id) => id !== toolId)].slice(0, 8);
    writeStringArray(RECENT_KEY, recent);
    set({ activeToolId: toolId, recentToolIds: recent });
  },

  setCategory: (category) => set({ category }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  toggleFavorite: (toolId) => {
    const curr = get().favorites;
    const next = curr.includes(toolId)
      ? curr.filter((id) => id !== toolId)
      : [toolId, ...curr];
    writeStringArray(FAVORITES_KEY, next);
    set({ favorites: next });
  },

  hydratePrefs: () => {
    set({
      favorites: readToolIds(FAVORITES_KEY),
      recentToolIds: readToolIds(RECENT_KEY),
    });
  },
}));
