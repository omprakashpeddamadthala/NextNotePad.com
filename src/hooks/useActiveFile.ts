import { useTabsStore } from "@/store/tabsStore";
import { useTabNodes } from "@/store/diskFilesStore";
import type { FileNode, Tab } from "@/types/file";

interface ActiveFileInfo {
  tab: Tab | null;
  file: FileNode | null;
}

export function useActiveFile(): ActiveFileInfo {
  const activeTabId = useTabsStore((s) => s.activeTabId);
  const tabs = useTabsStore((s) => s.tabs);
  const nodes = useTabNodes();

  const tab = tabs.find((t) => t.id === activeTabId) ?? null;
  const node = tab ? nodes[tab.fileId] : undefined;
  const file = node && node.type === "file" ? node : null;

  return { tab, file };
}
