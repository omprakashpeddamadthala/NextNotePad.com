import type { Monaco } from "@monaco-editor/react";
import type { editor as MonacoEditorNS, IRange } from "monaco-editor";
import { detectPaste, detectSecret, type PasteKind } from "@/services/smartPaste/detect";

/** What the bar under the editor offers for the latest paste. */
export interface PasteHint {
  kind: PasteKind | null;
  secret: string | null;
  text: string;
  isWholeNote: boolean;
  replace: (text: string) => void;
  undo: () => void;
}

export interface SmartPaste {
  /** Offers actions for the whole note, used when a paste created it. */
  offerWholeNote: () => void;
  hide: () => void;
}

/** Note created by pasting on the home screen, waiting for its editor to open. */
let noteFromPaste: string | null = null;

export function offerPasteActionsIn(fileId: string): void {
  noteFromPaste = fileId;
}

export function takeNoteFromPaste(fileId: string): boolean {
  if (noteFromPaste !== fileId) return false;
  noteFromPaste = null;
  return true;
}

export function attachSmartPaste(
  monaco: Monaco,
  editor: MonacoEditorNS.IStandaloneCodeEditor,
  callbacks: {
    isEnabled: () => boolean;
    onHint: (hint: PasteHint | null) => void;
    runFirst: () => void;
  },
): SmartPaste {
  const barVisible = editor.createContextKey<boolean>("nnpPasteBar", false);

  function hide() {
    if (!barVisible.get()) return;
    barVisible.set(false);
    callbacks.onHint(null);
  }

  function offer(range: IRange, canUndo: boolean) {
    const model = editor.getModel();
    if (!model) return;
    const text = model.getValueInRange(range);
    const secret = detectSecret(text);
    const kind = !secret && callbacks.isEnabled() ? detectPaste(text) : null;
    if (!secret && !kind) return;
    barVisible.set(true);
    callbacks.onHint({
      kind,
      secret,
      text: text.trim(),
      isWholeNote: model.getFullModelRange().equalsRange(range),
      replace: (next) => {
        // Keep the blank space around the paste, and make this its own undo step.
        const [, before, after] = /^(\s*)[\s\S]*?(\s*)$/.exec(text) ?? ["", "", ""];
        editor.pushUndoStop();
        editor.executeEdits("smart-paste", [{ range, text: before + next + after }]);
        editor.pushUndoStop();
        editor.focus();
      },
      undo: () => {
        // Monaco sends "undo" to whichever text field has focus, so the note must have it.
        editor.focus();
        if (canUndo) editor.trigger("smart-paste", "undo", null);
        else editor.executeEdits("smart-paste", [{ range, text: "" }]);
      },
    });
  }

  // Any later edit would move the pasted text, so the offer ends there.
  editor.onDidChangeModelContent(hide);
  editor.onDidChangeModel(hide);
  editor.onDidPaste(({ range }) => {
    if ((editor.getSelections()?.length ?? 0) === 1) offer(range, true);
  });

  editor.addAction({
    id: "smartPaste.runFirst",
    label: "Smart Paste: Run First Action",
    keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
    precondition: "nnpPasteBar",
    run: callbacks.runFirst,
  });
  editor.addAction({
    id: "smartPaste.hide",
    label: "Smart Paste: Hide",
    keybindings: [monaco.KeyCode.Escape],
    precondition: "nnpPasteBar",
    run: hide,
  });

  return {
    hide,
    offerWholeNote: () => {
      const model = editor.getModel();
      if (model) offer(model.getFullModelRange(), false);
    },
  };
}
