"use client";

import { Loader2 } from "lucide-react";
import { useEditorStatusStore } from "@/store/editorStatusStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useActiveFile } from "@/hooks/useActiveFile";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useDialogStore } from "@/store/dialogStore";
import { useApiActivityStore } from "@/store/apiActivityStore";
import { countNodes } from "@/lib/utils/treeUtils";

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
  const zoomLevel = useSettingsStore((s) => s.settings.zoomLevel);
  const { file } = useActiveFile();
  const nodes = useWorkspaceStore((s) => s.nodes);
  const openDialog = useDialogStore((s) => s.openDialog);
  const stats = countNodes(nodes);

  return (
    <div
      role="status"
      aria-label="Status bar"
      className="np-statusbar-gradient flex h-6.5 shrink-0 items-center border-t border-[var(--np-statusbar-border)] text-[11px] text-[var(--np-statusbar-fg)] select-none"
    >
      <Segment
        onClick={() => openDialog("workspaceStats")}
        title="Workspace statistics"
        className="font-semibold border-l-0"
      >
        {stats.files} file{stats.files === 1 ? "" : "s"},{" "}
        {stats.folders} folder{stats.folders === 1 ? "" : "s"}
      </Segment>

      <div className="flex h-full flex-1 items-center justify-end">
        <ApiActivitySegment />
        {file && (
          <>
            {!file.locked && (
              <Segment
                title={
                  selectionWords > 0
                    ? "Words selected / total words"
                    : "Words and characters in this note"
                }
              >
                {selectionWords > 0
                  ? `${selectionWords.toLocaleString()} of ${words.toLocaleString()} words`
                  : `${words.toLocaleString()} word${words === 1 ? "" : "s"} · ${characters.toLocaleString()} char${characters === 1 ? "" : "s"}`}
              </Segment>
            )}
            <Segment title="Cursor position">
              Ln {line}, Col {column}
              {selectionLength > 0 ? ` (${selectionLength} sel)` : ""}
            </Segment>
            <Segment title="Total lines">{totalLines} lines</Segment>
            <Segment title="Line ending">{eol === "CRLF" ? "CRLF" : "LF"}</Segment>
            <Segment title="File encoding">{file.encoding}</Segment>
            <Segment title="Language">
              <span className="capitalize">{file.language}</span>
            </Segment>
            <Segment title="Insert/Overwrite mode">
              {insertMode ? "INS" : "OVR"}
            </Segment>
          </>
        )}
        <Segment title="Zoom level">
          Zoom {zoomLevel >= 0 ? `+${zoomLevel}` : zoomLevel}
        </Segment>
      </div>
    </div>
  );
}
