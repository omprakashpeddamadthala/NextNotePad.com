import { isInternalGoalsNode, type NodeMap } from "@/lib/utils/treeUtils";
import { useRecentFilesStore } from "@/store/recentFilesStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { FileNode, RecentEntry } from "@/types/file";

/** Recently opened notes that still exist in this workspace, newest first. */
export function recentNotes(recent: RecentEntry[], nodes: NodeMap): FileNode[] {
  return recent
    .map((entry) => nodes[entry.fileId])
    .filter(
      (node): node is FileNode =>
        node?.type === "file" && !node.deleted && !isInternalGoalsNode(nodes, node),
    );
}

/** Puts a returning user back in their last note, unless a note is already open. */
export function reopenLastNote(): void {
  const { nodes } = useWorkspaceStore.getState();
  const { tabs, openTab } = useTabsStore.getState();
  if (tabs.some((tab) => nodes[tab.fileId])) return;
  const last = recentNotes(useRecentFilesStore.getState().recent, nodes)[0];
  if (last) openTab(last.id);
}
