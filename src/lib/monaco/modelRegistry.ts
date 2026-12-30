import type { Monaco } from "@monaco-editor/react";
import type { editor as MonacoEditorNS } from "monaco-editor";

export interface NoteModelRange {
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
}

/** Minimal text-model contract shared by Monaco models and the mobile touch editor buffer. */
export interface NoteTextModel {
  getValue(): string;
  setValue(value: string): void;
  getLineCount(): number;
  getFullModelRange(): NoteModelRange;
  pushEditOperations(
    beforeCursorState: never[] | null,
    editOperations: Array<{ range: NoteModelRange; text: string | null }>,
    cursorStateComputer: () => null,
  ): unknown;
  onDidChangeContent(listener: () => void): { dispose: () => void };
  dispose(): void;
}

interface Entry {
  model: NoteTextModel;
  lastSavedValue: string;
  isMonaco: boolean;
}

const registry = new Map<string, Entry>();
const createdListeners = new Set<
  (fileId: string, model: NoteTextModel) => void
>();

function createPlainTextModel(initialValue: string): NoteTextModel {
  let value = initialValue;
  const listeners = new Set<() => void>();

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  const getLineCount = () => {
    if (!value) return 1;
    let count = 1;
    for (let i = 0; i < value.length; i++) {
      if (value.charCodeAt(i) === 10) count++;
    }
    return count;
  };

  const getFullModelRange = (): NoteModelRange => {
    const lines = value.split("\n");
    const lastLine = lines.length;
    const lastCol = (lines[lastLine - 1]?.length ?? 0) + 1;
    return {
      startLineNumber: 1,
      startColumn: 1,
      endLineNumber: lastLine,
      endColumn: lastCol,
    };
  };

  return {
    getValue: () => value,
    setValue: (nextValue: string) => {
      if (nextValue === value) return;
      value = nextValue;
      notify();
    },
    getLineCount,
    getFullModelRange,
    pushEditOperations: (_before, ops) => {
      // Used by replaceNoteText to replace full document text cleanly.
      const fullReplace = ops[0]?.text;
      if (typeof fullReplace === "string" && fullReplace !== value) {
        value = fullReplace;
        notify();
      }
      return null;
    },
    onDidChangeContent: (listener: () => void) => {
      listeners.add(listener);
      return {
        dispose: () => {
          listeners.delete(listener);
        },
      };
    },
    dispose: () => {
      listeners.clear();
    },
  };
}

/** Calls back when a note's model is created, e.g. when its editor finishes loading. */
export function onModelCreated(
  listener: (fileId: string, model: NoteTextModel) => void,
): () => void {
  createdListeners.add(listener);
  return () => createdListeners.delete(listener);
}

export function getModel(fileId: string): NoteTextModel | undefined {
  return registry.get(fileId)?.model;
}

export function getMonacoModel(
  fileId: string,
): MonacoEditorNS.ITextModel | undefined {
  const entry = registry.get(fileId);
  return entry?.isMonaco ? (entry.model as MonacoEditorNS.ITextModel) : undefined;
}

export function getOrCreatePlainModel(
  fileId: string,
  content: string,
): NoteTextModel {
  const existing = registry.get(fileId);
  if (existing) return existing.model;
  const model = createPlainTextModel(content);
  registry.set(fileId, { model, lastSavedValue: content, isMonaco: false });
  createdListeners.forEach((listener) => listener(fileId, model));
  return model;
}

export function getOrCreateModel(
  monaco: Monaco,
  fileId: string,
  content: string,
  language: string,
): MonacoEditorNS.ITextModel {
  const existing = registry.get(fileId);
  if (existing?.isMonaco) {
    return existing.model as MonacoEditorNS.ITextModel;
  }

  const initialText = existing ? existing.model.getValue() : content;
  if (existing && !existing.isMonaco) {
    existing.model.dispose();
  }

  const uri = monaco.Uri.parse(`inmemory://notepad-web/${fileId}`);
  const existingMonaco = monaco.editor.getModel(uri);
  if (existingMonaco && existingMonaco.getValue() !== initialText) {
    existingMonaco.setValue(initialText);
  }
  const model =
    existingMonaco ?? monaco.editor.createModel(initialText, language, uri);

  // Monaco makes mixed line endings the same, which is not an edit by the user.
  const lastSavedValue = existing ? existing.lastSavedValue : model.getValue();
  registry.set(fileId, { model, lastSavedValue, isMonaco: true });
  createdListeners.forEach((listener) => listener(fileId, model));
  return model;
}

export function setModelLanguage(
  monaco: Monaco,
  fileId: string,
  language: string,
): void {
  const entry = registry.get(fileId);
  if (entry?.isMonaco) {
    monaco.editor.setModelLanguage(
      entry.model as MonacoEditorNS.ITextModel,
      language,
    );
  }
}

export function markSaved(fileId: string, value: string): void {
  const entry = registry.get(fileId);
  if (entry) entry.lastSavedValue = value;
}

export function isDirty(fileId: string): boolean {
  const entry = registry.get(fileId);
  if (!entry) return false;
  return entry.model.getValue() !== entry.lastSavedValue;
}

export function disposeModel(fileId: string): void {
  const entry = registry.get(fileId);
  if (!entry) return;
  entry.model.dispose();
  registry.delete(fileId);
}
