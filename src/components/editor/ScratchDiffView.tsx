"use client";

import { useRef } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import type { DiffOnMount, MonacoDiffEditor as DiffEditorInstance } from "@monaco-editor/react";
import { MonacoDiff } from "./MonacoDiff";
import { Button } from "@/components/ui/button";
import { useDiffViewStore } from "@/store/diffViewStore";
import type { ThemeName } from "@/types/theme";

// Kept in memory until the page reloads, like the input of the other tools.
const pasted = { left: "", right: "" };

/** Compares two pasted texts when there are no two notes to compare. */
export function ScratchDiffView({ themeName }: { themeName?: ThemeName }) {
  const closeDiff = useDiffViewStore((s) => s.closeDiff);
  const editorRef = useRef<DiffEditorInstance | null>(null);

  const handleMount: DiffOnMount = (editor) => {
    editorRef.current = editor;
    const left = editor.getOriginalEditor();
    const right = editor.getModifiedEditor();
    left.setValue(pasted.left);
    right.setValue(pasted.right);
    left.onDidChangeModelContent(() => (pasted.left = left.getValue()));
    right.onDidChangeModelContent(() => (pasted.right = right.getValue()));
    left.focus();
  };

  function swap() {
    const { left, right } = pasted;
    editorRef.current?.getOriginalEditor().setValue(right);
    editorRef.current?.getModifiedEditor().setValue(left);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b bg-[var(--np-toolbar-bg)] px-2.5 text-sm">
        <span className="truncate">Paste text in both panes</span>
        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Button size="sm" variant="ghost" onClick={swap} title="Swap sides">
            <ArrowLeftRight className="size-3.5" />
            <span className="hidden sm:inline">Swap</span>
          </Button>
          <Button size="sm" variant="ghost" onClick={closeDiff} title="Close Diff" className="in-data-standalone:hidden">
            <X className="size-3.5" />
            <span className="hidden sm:inline">Close Diff</span>
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <MonacoDiff
          original=""
          modified=""
          language="plaintext"
          themeName={themeName}
          onMount={handleMount}
          options={{
            originalEditable: true,
            // The inline view has no left pane to paste into.
            renderSideBySide: true,
            useInlineViewWhenSpaceIsLimited: false,
            minimap: { enabled: false },
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
