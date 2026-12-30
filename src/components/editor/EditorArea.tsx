"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { ClipboardPaste, PenLine, TextCursorInput } from "lucide-react";
import { EditorTabs } from "./EditorTabs";
import { MonacoEditorWrapper } from "./MonacoEditorWrapper";
import { MobileNoteEditor } from "./MobileNoteEditor";
import { SplitEditor } from "./SplitEditor";
import { DiffTabView } from "./DiffTabView";
import { ScratchDiffView } from "./ScratchDiffView";
import { EditorWelcome } from "./EditorWelcome";
import { MobileReadView } from "./MobileReadView";
import { MobileSelectionBar } from "./MobileSelectionBar";
import { SkeletonText } from "@/components/ui/skeleton";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { useTabsStore } from "@/store/tabsStore";
import { useUIStore } from "@/store/uiStore";
import { useDiffViewStore } from "@/store/diffViewStore";
import { useMarkdownFullPageViewStore } from "@/store/markdownFullPageViewStore";
import { useAdminViewStore } from "@/store/adminViewStore";
import { useDevToolsStore } from "@/store/devToolsStore";
import { useGoalsViewStore } from "@/store/goalsViewStore";
import { useAuthStore } from "@/store/authStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useEditorStatusStore } from "@/store/editorStatusStore";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { treeFormatFor } from "@/services/treeView/parseNote";
import { runAction } from "@/services/shortcuts/actionRegistry";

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

const ExpandedDevTools = dynamic(
  () => import("@/components/devTools/ExpandedDevTools").then((m) => m.ExpandedDevTools),
  { ssr: false, loading: () => <SkeletonText lines={8} className="p-4" /> },
);

function MobileCodeModeBanner({
  readOnly,
  onSwitchTouch,
}: {
  readOnly: boolean;
  onSwitchTouch: () => void;
}) {
  return (
    <div className="border-border/50 bg-background/90 flex h-9 shrink-0 items-center justify-between gap-2 border-b px-3 text-[11px]">
      <span className="text-muted-foreground truncate font-medium">
        Code editor mode
      </span>
      <div className="flex shrink-0 items-center gap-1">
        {!readOnly && (
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => runAction("edit.paste")}
            className="text-primary active:bg-primary/10 flex h-7 touch-manipulation items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium transition-colors"
          >
            <ClipboardPaste className="size-3.5" />
            Paste
          </button>
        )}
        <button
          type="button"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => runAction("edit.selectAll")}
          className="text-muted-foreground active:bg-accent active:text-foreground flex h-7 touch-manipulation items-center gap-1 rounded-full px-2 text-[11.5px] font-medium transition-colors"
        >
          <TextCursorInput className="size-3.5" />
          All
        </button>
        <button
          type="button"
          onClick={onSwitchTouch}
          className="border-border/70 bg-background text-foreground active:bg-accent flex h-7 touch-manipulation items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors"
        >
          <PenLine className="size-3" />
          Touch editor
        </button>
      </div>
    </div>
  );
}

interface EditorAreaProps {
  keyboardOpen?: boolean;
}

export function EditorArea({ keyboardOpen = false }: EditorAreaProps) {
  const tabs = useTabsStore((s) => s.tabs);
  const activeTabId = useTabsStore((s) => s.activeTabId);
  const splitView = useTabsStore((s) => s.splitView);
  const setSplitView = useTabsStore((s) => s.setSplitView);
  const isSplitView = useUIStore((s) => s.isSplitView);
  const diffView = useDiffViewStore((s) => s.diffView);
  const scratchDiffOpen = useDiffViewStore((s) => s.scratchOpen);
  const markdownFullPageFileId = useMarkdownFullPageViewStore((s) => s.fileId);
  const adminViewOpen = useAdminViewStore((s) => s.isOpen);
  const goalsViewOpen = useGoalsViewStore((s) => s.isOpen);
  const toolsExpanded = useDevToolsStore((s) => s.expanded);
  const markdownPreviewVisible = useUIStore((s) => s.markdownPreviewVisible);
  const markdownEditingFileIds = useUIStore((s) => s.markdownEditingFileIds);
  const setMarkdownEditing = useUIStore((s) => s.setMarkdownEditing);
  const authStatus = useAuthStore((s) => s.status);
  const workspaceReady = useAuthStore((s) => s.workspaceReady);
  const isMobile = useIsMobile();
  const mobileReadMode = useUIStore((s) => s.mobileReadMode);
  const mobileCodeEditor = useUIStore((s) => s.mobileCodeEditor);
  const setMobileCodeEditor = useUIStore((s) => s.setMobileCodeEditor);
  const focusMode = useUIStore((s) => s.focusMode);
  const treeViewVisible = useUIStore((s) => s.treeViewVisible);
  const setTreeViewVisible = useUIStore((s) => s.setTreeViewVisible);
  const treeViewLayout = useUIStore((s) => s.treeViewLayout);
  const selectionLength = useEditorStatusStore((s) => s.selectionLength);
  const selectionWords = useEditorStatusStore((s) => s.selectionWords);
  const characters = useEditorStatusStore((s) => s.characters);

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

  const showMobileTouchEditor =
    isMobile &&
    !mobileCodeEditor &&
    !isSplitView &&
    activeNode?.type === "file" &&
    !showMobileReadView &&
    !(isMarkdown && !isEditingMarkdown);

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
        ) : scratchDiffOpen ? (
          <ScratchDiffView />
        ) : markdownFullPageFileId ? (
          <MarkdownFullPageView
            key={markdownFullPageFileId}
            fileId={markdownFullPageFileId}
            showClose
          />
        ) : goalsViewOpen ? (
          <GoalsCalendarView />
        ) : toolsExpanded ? (
          <ExpandedDevTools />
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
        ) : showMobileTouchEditor ? (
          <MobileNoteEditor
            key={activeTab.fileId}
            fileId={activeTab.fileId}
            tabId={activeTab.id}
            keyboardOpen={keyboardOpen}
          />
        ) : isSplitView && splitView ? (
          <SplitEditor split={splitView} />
        ) : (
          <div className="flex h-full min-h-0 flex-col">
            {isMobile && mobileCodeEditor && (
              <MobileCodeModeBanner
                readOnly={Boolean(
                  activeTab.readOnly ||
                    (activeNode?.type === "file" && activeNode.locked),
                )}
                onSwitchTouch={() => setMobileCodeEditor(false)}
              />
            )}
            <div className="relative min-h-0 flex-1">
              {isMobile && (
                <MobileSelectionBar
                  selectionLength={selectionLength}
                  selectionWords={selectionWords}
                  totalLength={characters}
                  canEdit={
                    !activeTab.readOnly &&
                    !(activeNode?.type === "file" && activeNode.locked)
                  }
                  onCut={() => runAction("edit.cut")}
                  onCopy={() => {
                    runAction("edit.copySelection");
                  }}
                  onPaste={() => runAction("edit.paste")}
                  onSelectAll={() => runAction("edit.selectAll")}
                />
              )}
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
            </div>
          </div>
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
