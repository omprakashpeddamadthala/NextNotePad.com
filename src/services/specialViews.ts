import { useDiffViewStore } from "@/store/diffViewStore";
import { useMarkdownFullPageViewStore } from "@/store/markdownFullPageViewStore";
import { useGoalsViewStore } from "@/store/goalsViewStore";
import { useDevToolsStore } from "@/store/devToolsStore";

export function closeAllSpecialViews(): void {
  useDiffViewStore.getState().closeDiff();
  useMarkdownFullPageViewStore.getState().closeFullPage();
  useGoalsViewStore.getState().close();
  useDevToolsStore.getState().setExpanded(false);
}
