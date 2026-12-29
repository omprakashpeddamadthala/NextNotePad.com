import { useTabsStore } from "@/store/tabsStore";
import { useDiffViewStore } from "@/store/diffViewStore";
import { closeAllSpecialViews } from "@/services/specialViews";

export function openDiffCheckerForActiveTab(): void {
  const { tabs, activeTabId } = useTabsStore.getState();
  const other = activeTabId ? tabs.find((t) => t.id !== activeTabId) : undefined;
  closeAllSpecialViews();
  if (activeTabId && other) useDiffViewStore.getState().openDiff(activeTabId, other.id);
  else useDiffViewStore.getState().openScratch();
}
