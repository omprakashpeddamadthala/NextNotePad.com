import type { RefObject } from "react";
import type { editor as MonacoEditorNS } from "monaco-editor";
import { toast } from "sonner";
import { useTabsStore } from "@/store/tabsStore";
import { useExplorerSelectionStore } from "@/store/explorerSelectionStore";
import { duplicateNode } from "@/services/fileOperations";
import { formatActiveEditor } from "@/services/formatting/formatActiveEditor";
import { useRegisterAction } from "@/hooks/useRegisterAction";
import { toggleFindWidget } from "@/lib/monaco/findWidget";
import { copyText, readClipboardText } from "@/services/copyNote";

interface UseMonacoGlobalActionsParams {
  registerGlobalActions: boolean | undefined;
  editorRef: RefObject<MonacoEditorNS.IStandaloneCodeEditor | null>;
  fileId: string;
  tabId: string;
  saveActiveFile: () => void;
}

function getSelectedEditorText(
  editor: MonacoEditorNS.IStandaloneCodeEditor | null,
): string {
  const model = editor?.getModel();
  if (!editor || !model) return "";
  return (editor.getSelections() ?? [])
    .map((range) => model.getValueInRange(range))
    .filter(Boolean)
    .join("\n");
}

export function useMonacoGlobalActions({
  registerGlobalActions,
  editorRef,
  fileId,
  tabId,
  saveActiveFile,
}: UseMonacoGlobalActionsParams): void {
  const setSelectedNodeId = useExplorerSelectionStore((s) => s.setSelectedNodeId);
  const setRenamingNodeId = useExplorerSelectionStore((s) => s.setRenamingNodeId);

  useRegisterAction(
    "file.save",
    () => {
      if (registerGlobalActions) saveActiveFile();
    },
    [registerGlobalActions, fileId, tabId],
  );

  useRegisterAction(
    "file.saveAs",
    () => {
      if (!registerGlobalActions) return;
      saveActiveFile();
      void duplicateNode(fileId).then((newId) => {
        if (!newId) return;
        setSelectedNodeId(newId);
        setRenamingNodeId(newId);
        useTabsStore.getState().openTab(newId);
      });
    },
    [registerGlobalActions, fileId],
  );

  useRegisterAction(
    "edit.cut",
    () => {
      if (!registerGlobalActions) return;
      const editor = editorRef.current;
      const text = getSelectedEditorText(editor);
      if (text && editor) {
        void copyText(text, "Cut to clipboard").then((ok) => {
          if (!ok) return;
          const selections = editor.getSelections() ?? [];
          if (selections.length === 0) return;
          editor.pushUndoStop();
          editor.executeEdits(
            "clipboard",
            selections.map((range) => ({ range, text: "" })),
          );
          editor.pushUndoStop();
        });
      } else {
        editor?.getAction("editor.action.clipboardCutAction")?.run();
      }
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.copy",
    () => {
      if (!registerGlobalActions) return;
      const editor = editorRef.current;
      const text = getSelectedEditorText(editor);
      if (text) {
        void copyText(text, "Copied");
      } else {
        editor?.getAction("editor.action.clipboardCopyAction")?.run();
      }
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.copySelection",
    () => {
      if (!registerGlobalActions) return;
      const text = getSelectedEditorText(editorRef.current);
      if (text) void copyText(text, "Selection copied");
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.paste",
    () => {
      if (!registerGlobalActions) return;
      const editor = editorRef.current;
      if (!editor) return;
      void readClipboardText().then((res) => {
        if (res.ok) {
          const selection = editor.getSelection();
          if (!selection) return;
          editor.pushUndoStop();
          const applied = editor.executeEdits("clipboard", [
            { range: selection, text: res.text, forceMoveMarkers: true },
          ]);
          if (applied) {
            editor.pushUndoStop();
            const pos = editor.getPosition();
            if (pos) editor.revealPositionInCenter(pos);
          } else {
            toast.error("This file is read-only.");
          }
          return;
        }
        if (res.reason === "empty") {
          toast.info("Clipboard is empty.");
          return;
        }
        // Fallback to Monaco's native paste action when navigator.clipboard.readText is blocked
        editor.getAction("editor.action.clipboardPasteAction")?.run();
      });
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.selectAll",
    () => {
      if (!registerGlobalActions) return;
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (editor && model) editor.setSelection(model.getFullModelRange());
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.deleteLine",
    () => {
      if (registerGlobalActions) editorRef.current?.getAction("editor.action.deleteLines")?.run();
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.duplicateLine",
    () => {
      if (registerGlobalActions) editorRef.current?.getAction("editor.action.copyLinesDownAction")?.run();
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.undo",
    () => {
      if (registerGlobalActions) editorRef.current?.trigger("menu", "undo", null);
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.redo",
    () => {
      if (registerGlobalActions) editorRef.current?.trigger("menu", "redo", null);
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "search.find",
    () => {
      if (!registerGlobalActions || !editorRef.current) return;
      toggleFindWidget(editorRef.current);
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "search.replace",
    () => {
      if (registerGlobalActions) editorRef.current?.getAction("editor.action.startFindReplaceAction")?.run();
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "search.goToLine",
    () => {
      if (registerGlobalActions) editorRef.current?.getAction("editor.action.gotoLine")?.run();
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "edit.formatDocument",
    () => {
      if (registerGlobalActions && editorRef.current) formatActiveEditor(editorRef.current);
    },
    [registerGlobalActions],
  );
}
