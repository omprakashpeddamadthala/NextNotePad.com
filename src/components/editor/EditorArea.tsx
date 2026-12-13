"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { EditorTabs } from "./EditorTabs";
import { MonacoEditorWrapper } from "./MonacoEditorWrapper";
import { SplitEditor } from "./SplitEditor";
import { DiffTabView } from "./DiffTabView";
import { EditorWelcome } from "./EditorWelcome";
import { MobileReadView } from "./MobileReadView";
import { MobileCopyButton } from "./MobileCopyButton";
import { SkeletonText } from "@/components/ui/skeleton";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { useTabsStore } from "@/store/tabsStore";
import { useUIStore } from "@/store/uiStore";
import { useDiffViewStore } from "@/store/diffViewStore";
import { useMarkdownFullPageViewStore } from "@/store/markdownFullPageViewStore";
import { useAdminViewStore } from "@/store/adminViewStore";
import { useGoalsViewStore } from "@/store/goalsViewStore";
import { useAuthStore } from "@/store/authStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { treeFormatFor } from "@/services/treeView/parseNote";

const TreeViewPanel = dynamic(() => import("./TreeViewPanel").then((m) => m.TreeViewPanel), {
  ssr: false,
  loading: () => (
    <div className="h-full border-l px-4 py-3">
      <SkeletonText lines={8} />
    </div>
  ),
});
const MarkdownPreview = dynamic(() => import("./MarkdownPreview").then((m) => m.MarkdownPreview), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading preview…</div>
  ),
});
const MarkdownFullPageView = dynamic(
  () => import("./MarkdownFullPageView").then((m) => m.MarkdownFullPageView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading preview…</div>
    ),
  },
);
const AdminView = dynamic(() => import("@/components/admin/AdminView").then((m) => m.AdminView), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading…</div>
  ),
});
const GoalsCalendarView = dynamic(
  () => import("@/components/goals/GoalsCalendarView").then((m) => m.GoalsCalendarView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading Calendar &amp; Goals…</div>
    ),
  },
);

export function EditorArea() {
  const tabs = useTabsStore((s) => s.tabs);
  const activeTabId = useTabsStore((s) => s.activeTabId);
  const splitView = useTabsStore((s) => s.splitView);
  const setSplitView = useTabsStore((s) => s.setSplitView);
  const isSplitView = useUIStore((s) => s.isSplitView);
  const diffView = useDiffViewStore((s) => s.diffView);
  const markdownFullPageFileId = useMarkdownFullPageViewStore((s) => s.fileId);
  const adminViewOpen = useAdminViewStore((s) => s.isOpen);
  const goalsViewOpen = useGoalsViewStore((s) => s.isOpen);
  const markdownPreviewVisible = useUIStore((s) => s.markdownPreviewVisible);
  const markdownEditingFileIds = useUIStore((s) => s.markdownEditingFileIds);
  const setMarkdownEditing = useUIStore((s) => s.setMarkdownEditing);
  const authStatus = useAuthStore((s) => s.status);
  const workspaceReady = useAuthStore((s) => s.workspaceReady);
  const isMobile = useIsMobile();
  const mobileReadMode = useUIStore((s) => s.mobileReadMode);
  const focusMode = useUIStore((s) => s.focusMode);
  const treeViewVisible = useUIStore((s) => s.treeViewVisible);
  const setTreeViewVisible = useUIStore((s) => s.setTreeViewVisible);
  const treeViewLayout = useUIStore((s) => s.treeViewLayout);

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const activeNode = useWorkspaceStore((s) => (activeTab ? s.nodes[activeTab.fileId] : undefined));
  const isMarkdown =
    activeNode?.type === "file" &&
    (activeNode.language === "markdown" ||
      activeNode.name.toLowerCase().endsWith(".md") ||
      activeNode.name.toLowerCase().endsWith(".markdown"));

  const isEditingMarkdown = activeTab ? Boolean(markdownEditingFileIds[activeTab.fileId]) : false;

  const showMarkdownPreview =
    markdownPreviewVisible &&
    !isSplitView &&
    isMarkdown &&
    isEditingMarkdown &&
    !activeNode.locked;

  const showMobileReadView =
    isMobile && mobileReadMode && !isMarkdown && activeNode?.type === "file" && !activeNode.locked;

  const workspaceLoading = authStatus === "loading" || (authStatus === "authenticated" && !workspaceReady);

  const treeFormat =
    activeNode?.type === "file" && !activeNode.locked ? treeFormatFor(activeNode.language, activeNode.name) : null;
  const showTreeView = treeViewVisible && treeFormat !== null && !isSplitView && !focusMode && !workspaceLoading;
  // Phones are too narrow for side by side, so they always get the full tree.
  const treeBeside = showTreeView && treeViewLayout === "side" && !isMobile;

  useEffect(() => {
    if (workspaceLoading || !isSplitView || splitView || tabs.length === 0 || !activeTabId) return;
    const other = tabs.find((t) => t.id !== activeTabId) ?? tabs[0];
    setSplitView({ leftTabId: activeTabId, rightTabId: other.id });
  }, [workspaceLoading, isSplitView, splitView, tabs, activeTabId, setSplitView]);

  return (
    <div
      id="editor-main"
      role="main"
      aria-label="Editor"
      tabIndex={-1}
      className="flex h-full min-h-0 flex-col outline-none"
    >
      {!adminViewOpen && !focusMode && <EditorTabs />}
      <div className="relative min-h-0 flex-1">
        {adminViewOpen ? (
          <AdminView />
        ) : workspaceLoading ? (
          <div className="animate-in fade-in h-full px-4 py-3 duration-150">
            <SkeletonText lines={10} />
          </div>
        ) : diffView ? (
          <DiffTabView diff={diffView} />
        ) : markdownFullPageFileId ? (
          <MarkdownFullPageView
            key={markdownFullPageFileId}
            fileId={markdownFullPageFileId}
            showClose
          />
        ) : goalsViewOpen ? (
          <GoalsCalendarView />
        ) : tabs.length === 0 || !activeTab ? (
          <EditorWelcome />
        ) : isMarkdown && !isEditingMarkdown ? (
          <MarkdownFullPageView
            key={activeTab.fileId}
            fileId={activeTab.fileId}
            onEdit={() => setMarkdownEditing(activeTab.fileId, true)}
            showClose={false}
          />
        ) : showMobileReadView ? (
          <MobileReadView key={activeTab.fileId} fileId={activeTab.fileId} />
        ) : isSplitView && splitView ? (
          <SplitEditor split={splitView} />
        ) : (
          <>
          {isMobile && <MobileCopyButton />}
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel defaultSize={showMarkdownPreview || treeBeside ? "55%" : "100%"} minSize="20%">
              <MonacoEditorWrapper
                key="primary-pane"
                fileId={activeTab.fileId}
                tabId={activeTab.id}
                registerGlobalActions
              />
            </ResizablePanel>
            {showMarkdownPreview && (
              <>
                <ResizableHandle />
                <ResizablePanel defaultSize="50%" minSize="20%">
                  <MarkdownPreview key={activeTab.fileId} fileId={activeTab.fileId} />
                </ResizablePanel>
              </>
            )}
            {treeBeside && treeFormat && (
              <>
                <ResizableHandle />
                <ResizablePanel defaultSize="45%" minSize="20%">
                  <TreeViewPanel
                    key={activeTab.fileId}
                    fileId={activeTab.fileId}
                    format={treeFormat}
                    beside
                    onClose={() => setTreeViewVisible(false)}
                  />
                </ResizablePanel>
              </>
            )}
          </ResizablePanelGroup>
          </>
        )}
        {/* The tree covers the editor in the same tab; the editor stays mounted so "Show in text" can jump. */}
        {showTreeView && !treeBeside && treeFormat && activeTab && (
          <div className="bg-background animate-in fade-in absolute inset-0 z-10 duration-150">
            <TreeViewPanel
              key={activeTab.fileId}
              fileId={activeTab.fileId}
              format={treeFormat}
              onClose={() => setTreeViewVisible(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
