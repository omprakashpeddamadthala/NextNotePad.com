import { useDiffViewStore } from "@/store/diffViewStore";
import { useMarkdownFullPageViewStore } from "@/store/markdownFullPageViewStore";
import { useGoalsViewStore } from "@/store/goalsViewStore";

export function closeAllSpecialViews(): void {
  useDiffViewStore.getState().closeDiff();
  useMarkdownFullPageViewStore.getState().closeFullPage();
  useGoalsViewStore.getState().close();
}
