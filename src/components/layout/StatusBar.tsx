"use client";

import { Loader2 } from "lucide-react";
import { SaveStatusDot } from "@/components/auth/SaveStatusDot";
import { FLUSH_SYNC_EVENT } from "@/hooks/useAutoSyncNotes";
import { useSaveStatus } from "@/hooks/useSaveStatus";
import { useEditorStatusStore } from "@/store/editorStatusStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useActiveFile } from "@/hooks/useActiveFile";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useDialogStore } from "@/store/dialogStore";
import { useApiActivityStore } from "@/store/apiActivityStore";
import { countNodes } from "@/lib/utils/treeUtils";
import { runAction } from "@/services/shortcuts/actionRegistry";

function Segment({
  children,
  className,
  onClick,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  title?: string;
}) {
  const Tag = onClick ? "button" : "span";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      title={title}
      onClick={onClick}
      className={`flex h-full items-center border-l border-[var(--np-statusbar-border)] px-2.5 font-mono text-[11px] tabular-nums transition-colors ${
        onClick ? "cursor-pointer hover:bg-[var(--np-statusbar-hover)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring" : ""
      } ${className ?? ""}`}
    >
      {children}
    </Tag>
  );
}

function ApiActivitySegment() {
  const visible = useApiActivityStore((s) => s.visible);
  if (!visible) return null;
  return (
    <Segment className="bg-primary/20 text-primary font-medium">
      <span className="flex items-center gap-1.5">
        <Loader2 className="size-3 animate-spin opacity-90" />
        Syncing…
      </span>
    </Segment>
  );
}

const RETRY = () => window.dispatchEvent(new Event(FLUSH_SYNC_EVENT));

function SaveSegment() {
  const { phase, label } = useSaveStatus();
  const failed = phase === "failed";
  return (
    <Segment onClick={failed ? RETRY : undefined} title={failed ? "Try saving again" : label} className="whitespace-nowrap">
      <span className="flex items-center gap-1.5">
        <SaveStatusDot phase={phase} />
        {failed ? `${label} — Retry` : label}
      </span>
    </Segment>
  );
}

export function StatusBar() {
  const {
    line,
    column,
    selectionLength,
    totalLines,
    insertMode,
    eol,
    words,
    characters,
    selectionWords,
  } = useEditorStatusStore();
  const zoomPercent = useSettingsStore(({ settings: { fontSize, zoomLevel } }) =>
    Math.round(((fontSize + zoomLevel) / fontSize) * 100),
  );
  const { file } = useActiveFile();
  const nodes = useWorkspaceStore((s) => s.nodes);
  const openDialog = useDialogStore((s) => s.openDialog);
  const stats = countNodes(nodes);

  return (
    <div
      role="status"
      aria-label="Status bar"
      className="np-frame relative flex h-6.5 shrink-0 items-center overflow-hidden px-2 text-[11px] text-muted-foreground select-none"
    >
      <Segment
        onClick={() => openDialog("workspaceStats")}
        title="Workspace statistics"
        className="font-semibold border-l-0 whitespace-nowrap"
      >
        {stats.files} file{stats.files === 1 ? "" : "s"},{" "}
        {stats.folders} folder{stats.folders === 1 ? "" : "s"}
      </Segment>
      <SaveSegment />

      <div className="flex h-full min-w-0 flex-1 items-center justify-end overflow-hidden">
        <ApiActivitySegment />
        {file && (
          <>
            {!file.locked && (
              <Segment
                onClick={() => runAction("tools.textStats")}
                title={
                  selectionWords > 0
                    ? "Words selected / total words (Click for Text Stats)"
                    : "Words and characters in this note (Click for Text Stats)"
                }
              >
                {selectionWords > 0
                  ? `${selectionWords.toLocaleString()} of ${words.toLocaleString()} words`
                  : `${words.toLocaleString()} word${words === 1 ? "" : "s"} · ${characters.toLocaleString()} char${characters === 1 ? "" : "s"}`}
              </Segment>
            )}
            <Segment
              onClick={() => runAction("search.goToLine")}
              title="Cursor position (Click to Go to Line · Ctrl+G)"
            >
              Ln {line}, Col {column}
              {selectionLength > 0 ? ` (${selectionLength} sel)` : ""}
            </Segment>
            <Segment title="Total lines" className="hidden lg:flex">
              {totalLines} lines
            </Segment>
            <Segment title="Line ending" className="hidden xl:flex">
              {eol === "CRLF" ? "CRLF" : "LF"}
            </Segment>
            <Segment title="File encoding" className="hidden lg:flex">
              {file.encoding}
            </Segment>
            <Segment title="Language">
              <span className="capitalize">{file.language}</span>
            </Segment>
            <Segment title="Insert/Overwrite mode" className="hidden xl:flex">
              {insertMode ? "INS" : "OVR"}
            </Segment>
          </>
        )}
        <Segment
          onClick={() => runAction("view.resetZoom")}
          title="Zoom level (Click to reset · Ctrl+0)"
        >
          {zoomPercent}%
        </Segment>
      </div>
    </div>
  );
}
