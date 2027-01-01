"use client";

import dynamic from "next/dynamic";

import { MenuBar } from "./MenuBar";
import { MobileAppBar } from "./MobileAppBar";
import { MobileMenuSheet } from "./MobileMenuSheet";
import { MobileBottomBar } from "./MobileBottomBar";
import { MobileWorkspaceSheet } from "@/components/workspace/MobileWorkspaceSheet";
import { StatusBar } from "./StatusBar";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SkeletonText } from "@/components/ui/skeleton";
import { useDevToolsStore } from "@/store/devToolsStore";
import { useAdminViewStore } from "@/store/adminViewStore";
import { closeAllSpecialViews } from "@/services/specialViews";
import { useUIStore } from "@/store/uiStore";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import { CollectionsSidebar } from "@/components/layout/PostmanSidebar";
import { FileExplorer } from "@/components/explorer/FileExplorer";
import { EditorArea } from "@/components/editor/EditorArea";
import { BottomPanel } from "@/components/panels/BottomPanel";
import { useAppBootstrap } from "@/hooks/useAppBootstrap";
import { useAuthBootstrap } from "@/hooks/useAuthBootstrap";
import { GlobalActionsRegistrar } from "./GlobalActionsRegistrar";
import { ApiLoadingBar } from "./ApiLoadingBar";
import { CenterApiLoader } from "./CenterApiLoader";
import { DriveLoadingScreen } from "./DriveLoadingScreen";
import { FocusModeExit } from "./FocusModeExit";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useActivitySignal } from "@/hooks/useActivitySignal";
import { useAutoSyncNotes } from "@/hooks/useAutoSyncNotes";
import { useLocalMirror } from "@/hooks/useLocalMirror";
import { useDictationHotkey } from "@/hooks/useDictationHotkey";
import { DictationOverlay } from "@/components/editor/DictationOverlay";
import { cn } from "@/lib/utils";

const SettingsDialog = dynamic(
  () =>
    import("@/components/settings/SettingsDialog").then(
      (m) => m.SettingsDialog,
    ),
  {
    ssr: false,
  },
);
const SearchBox = dynamic(
  () => import("@/components/search/SearchBox").then((m) => m.SearchBox),
  { ssr: false },
);
const AboutDialog = dynamic(
  () => import("@/components/dialogs/AboutDialog").then((m) => m.AboutDialog),
  {
    ssr: false,
  },
);
const SupportDialog = dynamic(
  () => import("@/components/dialogs/SupportDialog").then((m) => m.SupportDialog),
  {
    ssr: false,
  },
);
const DevToolsHubView = dynamic(
  () => import("@/components/devTools/DevToolsHubView").then((m) => m.DevToolsHubView),
  {
    ssr: false,
    loading: () => <SkeletonText lines={8} className="p-4" />,
  },
);
const DevToolsDialog = dynamic(
  () => import("@/components/devTools/DevToolsDialog").then((m) => m.DevToolsDialog),
  {
    ssr: false,
  },
);
const FirstVisitCard = dynamic(
  () => import("@/components/onboarding/FirstVisitCard").then((m) => m.FirstVisitCard),
  { ssr: false },
);
const RunbookValuesDialog = dynamic(
  () => import("@/components/dialogs/RunbookValuesDialog").then((m) => m.RunbookValuesDialog),
  { ssr: false },
);
const SnippetsDialog = dynamic(
  () => import("@/components/snippets/SnippetsDialog").then((m) => m.SnippetsDialog),
  { ssr: false },
);
const ExportImportDialog = dynamic(
  () =>
    import("@/components/dialogs/ExportImportDialog").then(
      (m) => m.ExportImportDialog,
    ),
  { ssr: false },
);
const VersionHistoryDialog = dynamic(
  () =>
    import("@/components/dialogs/VersionHistoryDialog").then(
      (m) => m.VersionHistoryDialog,
    ),
  { ssr: false },
);
const TemplatesDialog = dynamic(
  () =>
    import("@/components/dialogs/TemplatesDialog").then(
      (m) => m.TemplatesDialog,
    ),
  { ssr: false },
);
const WorkspaceStatsDialog = dynamic(
  () =>
    import("@/components/dialogs/WorkspaceStatsDialog").then(
      (m) => m.WorkspaceStatsDialog,
    ),
  { ssr: false },
);
const LockUnlockDialog = dynamic(
  () =>
    import("@/components/dialogs/LockUnlockDialog").then(
      (m) => m.LockUnlockDialog,
    ),
  { ssr: false },
);
const SyncOfflineFilesDialog = dynamic(
  () =>
    import("@/components/auth/SyncOfflineFilesDialog").then(
      (m) => m.SyncOfflineFilesDialog,
    ),
  { ssr: false },
);
const CreateWorkspaceModal = dynamic(
  () =>
    import("@/components/workspace/CreateWorkspaceModal").then(
      (m) => m.CreateWorkspaceModal,
    ),
  { ssr: false },
);
const RenameWorkspaceModal = dynamic(
  () =>
    import("@/components/workspace/RenameWorkspaceModal").then(
      (m) => m.RenameWorkspaceModal,
    ),
  { ssr: false },
);
const DeleteWorkspaceModal = dynamic(
  () =>
    import("@/components/workspace/DeleteWorkspaceModal").then(
      (m) => m.DeleteWorkspaceModal,
    ),
  { ssr: false },
);

// The panel library clips its panels by default, which would cut off the depth
// shadows. Each raised panel clips its own content instead (.np-panel).
const RAISED_PANEL_STYLE = { overflow: "visible" } as const;

function expandTools(): void {
  useAdminViewStore.getState().close();
  closeAllSpecialViews();
  useDevToolsStore.getState().setExpanded(true);
}

export function AppShell() {
  useKeyboardShortcuts();
  useAuthBootstrap();
  useAppBootstrap();
  useDocumentTitle();
  useAutoSyncNotes();
  useLocalMirror();
  useDictationHotkey();
  useActivitySignal();

  const sidebarVisible = useUIStore((s) => s.sidebarVisible);
  const bottomPanelVisible = useUIStore((s) => s.bottomPanelVisible);
  const toolsRailVisible = useUIStore((s) => s.toolsRailVisible);
  const setToolsRailVisible = useUIStore((s) => s.setToolsRailVisible);
  const toolsExpanded = useDevToolsStore((s) => s.expanded);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const mobileEditorFocused = useUIStore((s) => s.mobileEditorFocused);
  const focusMode = useUIStore((s) => s.focusMode);
  const isMobile = useIsMobile();
  const viewport = useVisualViewport(isMobile);

  // Focus mode hides the surroundings instead of re-rendering the editor, so
  // the open note, cursor and undo history stay exactly as they were.
  const showSidebar = sidebarVisible && !focusMode;
  const showToolsRail = toolsRailVisible && !toolsExpanded && !focusMode;
  const showBottomPanel = bottomPanelVisible && !focusMode;
  const editorFrameClass = focusMode
    ? "animate-in fade-in mx-auto h-full w-full max-w-4xl pt-6 duration-300"
    : isMobile
      ? "h-full"
      : "np-panel bg-background h-full";

  const hideBottomBarForEditing =
    isMobile && (mobileEditorFocused || viewport.keyboardOpen);

  return (
    <div
      className="bg-background text-foreground flex h-full min-h-0 flex-1 flex-col overscroll-y-contain"
      style={
        isMobile && viewport.height !== null
          ? { height: `${viewport.height}px` }
          : undefined
      }
    >
      <a
        href="#editor-main"
        className="focus:bg-background focus:text-foreground focus:ring-ring sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:ring-2"
      >
        Skip to editor
      </a>
      <GlobalActionsRegistrar />
      <ApiLoadingBar />
      <CenterApiLoader />
      <DriveLoadingScreen />
      <DictationOverlay />

      {isMobile ? (
        <>
          {!focusMode && <MobileAppBar />}
          <MobileMenuSheet />
          <MobileWorkspaceSheet />
        </>
      ) : (
        !focusMode && <MenuBar />
      )}

      {isMobile ? (
        <div className="min-h-0 flex-1">
          <div className="flex h-full flex-col">
            <div className="min-h-0 flex-1">
              <div className={editorFrameClass}>
                <EditorArea keyboardOpen={viewport.keyboardOpen} />
              </div>
            </div>
            {showBottomPanel && (
              <div className="h-[45dvh] max-h-[50dvh] shrink-0 border-t">
                <BottomPanel />
              </div>
            )}
          </div>
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetContent
              side="left"
              showCloseButton={false}
              aria-describedby={undefined}
              className="w-[min(88vw,22rem)] gap-0 p-0 sm:max-w-sm"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>File Explorer</SheetTitle>
              </SheetHeader>
              <FileExplorer />
            </SheetContent>
          </Sheet>
        </div>
      ) : (
        <div
          className={cn(
            "flex min-h-0 flex-1 overflow-hidden",
            focusMode ? "bg-background" : "np-frame px-2 pb-1",
          )}
        >
          <ResizablePanelGroup
            orientation="horizontal"
            style={RAISED_PANEL_STYLE}
          >
            {showSidebar && (
              <>
                <ResizablePanel
                  defaultSize="260px"
                  minSize="190px"
                  maxSize="420px"
                  groupResizeBehavior="preserve-pixel-size"
                  style={RAISED_PANEL_STYLE}
                >
                  <div className="np-panel h-full w-full min-w-0">
                    <CollectionsSidebar />
                  </div>
                </ResizablePanel>
                <ResizableHandle withHandle gutter />
              </>
            )}
            <ResizablePanel minSize="260px" style={RAISED_PANEL_STYLE}>
              <ResizablePanelGroup
                orientation="vertical"
                style={RAISED_PANEL_STYLE}
              >
                <ResizablePanel
                  defaultSize={showBottomPanel ? "70%" : "100%"}
                  minSize="30%"
                  style={RAISED_PANEL_STYLE}
                >
                  <div className={editorFrameClass}>
                    <EditorArea />
                  </div>
                </ResizablePanel>
                {showBottomPanel && (
                  <>
                    <ResizableHandle withHandle gutter />
                    <ResizablePanel
                      defaultSize="30%"
                      minSize="10%"
                      maxSize="70%"
                      style={RAISED_PANEL_STYLE}
                    >
                      <div className="np-panel h-full w-full">
                        <BottomPanel />
                      </div>
                    </ResizablePanel>
                  </>
                )}
              </ResizablePanelGroup>
            </ResizablePanel>
            {showToolsRail && (
              <>
                <ResizableHandle withHandle gutter />
                <ResizablePanel
                  defaultSize="360px"
                  minSize="280px"
                  maxSize="760px"
                  groupResizeBehavior="preserve-pixel-size"
                  style={RAISED_PANEL_STYLE}
                >
                  <aside aria-label="Developer tools" className="np-panel h-full w-full min-w-0">
                    <DevToolsHubView docked onExpandedChange={expandTools} onClose={() => setToolsRailVisible(false)} />
                  </aside>
                </ResizablePanel>
              </>
            )}
          </ResizablePanelGroup>
        </div>
      )}

      {!focusMode &&
        (isMobile ? (
          !hideBottomBarForEditing && <MobileBottomBar />
        ) : (
          <StatusBar />
        ))}
      {focusMode && <FocusModeExit />}

      <SettingsDialog />
      <SearchBox />
      <AboutDialog />
      <SupportDialog />
      {isMobile && <DevToolsDialog />}
      <ExportImportDialog />
      <WorkspaceStatsDialog />
      <TemplatesDialog />
      <SnippetsDialog />
      <RunbookValuesDialog />
      <FirstVisitCard />
      <VersionHistoryDialog />
      <SyncOfflineFilesDialog />
      <LockUnlockDialog />
      <CreateWorkspaceModal />
      <RenameWorkspaceModal />
      <DeleteWorkspaceModal />
    </div>
  );
}
