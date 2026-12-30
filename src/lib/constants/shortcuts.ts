import { isInstalledPwa } from "@/lib/pwa";

export type ActionId =
  | "file.new"
  | "file.newFolder"
  | "file.open"
  | "file.save"
  | "file.saveAs"
  | "file.closeTab"
  | "file.closeAllTabs"
  | "edit.undo"
  | "edit.redo"
  | "edit.deleteLine"
  | "edit.duplicateLine"
  | "edit.selectAll"
  | "edit.formatDocument"
  | "search.find"
  | "search.replace"
  | "search.goToLine"
  | "search.findInFiles"
  | "search.quickOpen"
  | "view.commandPalette"
  | "view.openSettings"
  | "view.toggleWordWrap"
  | "view.toggleMinimap"
  | "view.toggleSidebar"
  | "view.toggleFocusMode"
  | "view.toggleTreeView"
  | "view.zoomIn"
  | "view.zoomOut"
  | "view.resetZoom"
  | "tabs.next"
  | "tabs.previous"
  | "tabs.reopenClosed";

export interface ShortcutDef {
  action: ActionId;
  label: string;
  keys: string;
  /** Used in a normal browser tab, where the browser keeps `keys` for itself. */
  browserKeys?: string;
  /** Replaces `keys` when "VS Code keys" is on in Settings. The editor itself already knows these. */
  vsCodeKeys?: string;
  category: "File" | "Edit" | "Search" | "View" | "Window";
}

export const SHORTCUTS: ShortcutDef[] = [
  { action: "file.new", label: "New File", keys: "Ctrl+N", browserKeys: "Alt+N", category: "File" },
  { action: "file.newFolder", label: "New Folder", keys: "Ctrl+Shift+N", browserKeys: "Alt+Shift+N", category: "File" },
  { action: "file.open", label: "Open / Import", keys: "Ctrl+O", category: "File" },
  { action: "file.save", label: "Save", keys: "Ctrl+S", category: "File" },
  { action: "file.saveAs", label: "Save As", keys: "Ctrl+Shift+S", category: "File" },
  { action: "file.closeTab", label: "Close Tab", keys: "Ctrl+W", browserKeys: "Alt+Q", category: "File" },
  { action: "file.closeAllTabs", label: "Close All Tabs", keys: "Ctrl+Shift+W", browserKeys: "Alt+Shift+Q", category: "File" },
  { action: "edit.undo", label: "Undo", keys: "Ctrl+Z", category: "Edit" },
  { action: "edit.redo", label: "Redo", keys: "Ctrl+Y", category: "Edit" },
  { action: "edit.deleteLine", label: "Delete Line", keys: "Ctrl+L", vsCodeKeys: "Ctrl+Shift+K", category: "Edit" },
  { action: "edit.duplicateLine", label: "Duplicate Line", keys: "Ctrl+D", vsCodeKeys: "Alt+Shift+Down", category: "Edit" },
  { action: "edit.selectAll", label: "Select All", keys: "Ctrl+A", category: "Edit" },
  { action: "edit.formatDocument", label: "Format Document / Selection", keys: "Shift+Alt+F", category: "Edit" },
  { action: "search.find", label: "Find", keys: "Ctrl+F", category: "Search" },
  { action: "search.replace", label: "Replace", keys: "Ctrl+H", category: "Search" },
  { action: "search.goToLine", label: "Go To Line", keys: "Ctrl+G", category: "Search" },
  { action: "search.findInFiles", label: "Find in Files", keys: "Ctrl+Shift+F", category: "Search" },
  { action: "search.quickOpen", label: "Search Everything", keys: "Ctrl+P", category: "Search" },
  { action: "view.commandPalette", label: "Command Palette", keys: "Ctrl+Shift+P", category: "View" },
  { action: "view.openSettings", label: "Open Settings", keys: "Ctrl+,", category: "View" },
  { action: "view.toggleWordWrap", label: "Toggle Word Wrap", keys: "Alt+Z", category: "View" },
  { action: "view.toggleMinimap", label: "Toggle Minimap", keys: "Alt+M", category: "View" },
  { action: "view.toggleSidebar", label: "Toggle Sidebar", keys: "Ctrl+B", category: "View" },
  { action: "view.toggleFocusMode", label: "Toggle Focus Mode", keys: "Ctrl+Shift+Enter", category: "View" },
  { action: "view.toggleTreeView", label: "Toggle Tree View (JSON, XML, YAML)", keys: "Alt+T", category: "View" },
  { action: "view.zoomIn", label: "Zoom In", keys: "Ctrl+=", category: "View" },
  { action: "view.zoomOut", label: "Zoom Out", keys: "Ctrl+-", category: "View" },
  { action: "view.resetZoom", label: "Reset Zoom", keys: "Ctrl+0", category: "View" },
  { action: "tabs.next", label: "Next Tab", keys: "Ctrl+Tab", browserKeys: "Alt+]", category: "Window" },
  { action: "tabs.previous", label: "Previous Tab", keys: "Ctrl+Shift+Tab", browserKeys: "Alt+[", category: "Window" },
  { action: "tabs.reopenClosed", label: "Reopen Closed Tab", keys: "Ctrl+Shift+T", browserKeys: "Alt+Shift+T", category: "Window" },
];

export const SHORTCUT_BY_ACTION: Record<ActionId, ShortcutDef> = SHORTCUTS.reduce(
  (acc, s) => {
    acc[s.action] = s;
    return acc;
  },
  {} as Record<ActionId, ShortcutDef>,
);

/**
 * The keys to show for an action here. Empty on a Mac browser tab for actions
 * with browserKeys, because Option+letter types a character there.
 */
export function shortcutKeys(action: ActionId, useVsCodeKeys = false): string {
  const { keys, browserKeys, vsCodeKeys } = SHORTCUT_BY_ACTION[action];
  if (useVsCodeKeys && vsCodeKeys) return vsCodeKeys;
  if (!browserKeys || isInstalledPwa()) return keys;
  return typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "" : browserKeys;
}

export function withShortcut(label: string, action: ActionId): string {
  const keys = shortcutKeys(action);
  return keys ? `${label} (${keys})` : label;
}

/** Both sets always work when the browser lets them through; only the displayed one differs. */
export function findShortcut(combo: string): ShortcutDef | undefined {
  const pressed = combo.toUpperCase();
  return SHORTCUTS.find(
    (s) => s.keys.toUpperCase() === pressed || s.browserKeys?.toUpperCase() === pressed,
  );
}
