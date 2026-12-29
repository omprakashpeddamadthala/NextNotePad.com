"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { DiffEditorProps, DiffOnMount, MonacoDiffEditor } from "@monaco-editor/react";
import { handleMonacoBeforeMount } from "@/lib/monaco/setupMonaco";
import { loadMonacoReact } from "@/lib/monaco/loadMonacoReact";
import { THEME_MODULES } from "@/lib/monaco/themes";
import { useSettingsStore } from "@/store/settingsStore";

const DiffEditor = dynamic(() => loadMonacoReact().then((m) => m.DiffEditor), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading diff editor…</div>
  ),
});

/** The diff editor in the app's theme. */
export function MonacoDiff({ onMount, ...props }: DiffEditorProps) {
  const theme = useSettingsStore((s) => s.theme);
  const editorRef = useRef<MonacoDiffEditor | null>(null);

  // The library disposes the texts while the editor still shows them, which throws. Detach them first.
  useEffect(
    () => () => {
      const models = editorRef.current?.getModel();
      editorRef.current?.setModel(null);
      models?.original.dispose();
      models?.modified.dispose();
    },
    [],
  );

  const handleMount: DiffOnMount = (editor, monaco) => {
    editorRef.current = editor;
    onMount?.(editor, monaco);
  };

  return (
    <DiffEditor
      {...props}
      theme={THEME_MODULES[theme].monacoThemeId}
      beforeMount={handleMonacoBeforeMount}
      onMount={handleMount}
    />
  );
}
