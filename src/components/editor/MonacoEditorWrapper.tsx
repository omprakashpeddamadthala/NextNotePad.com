"use client";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function insertImageMarkdown(
  editor: import("monaco-editor").editor.IStandaloneCodeEditor,
  altText: string,
  dataUrl: string,
): void {
  const position = editor.getPosition();
  if (!position) return;
  const snippet = `![${altText}](${dataUrl})`;
  editor.executeEdits("", [
    {
      range: {
        startLineNumber: position.lineNumber,
        startColumn: position.column,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      },
      text: snippet,
    },
  ]);
  const newColumn = position.column + snippet.length;
  editor.setPosition({ lineNumber: position.lineNumber, column: newColumn });
  editor.focus();
}

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import type { OnMount } from "@monaco-editor/react";
import type { editor as MonacoEditorNS } from "monaco-editor";
import { SkeletonText } from "@/components/ui/skeleton";
import { LoadFailure } from "@/components/ui/load-failure";
import { LockedFileOverlay } from "./LockedFileOverlay";
import { PasteBar } from "./PasteBar";
import { handleMonacoBeforeMount } from "@/lib/monaco/setupMonaco";
import { THEME_MODULES } from "@/lib/monaco/themes";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { getActiveRepository } from "@/services/storage/activeRepository";
import { useSettingsStore } from "@/store/settingsStore";
import { DiskConflictError } from "@/services/disk/diskFiles";
import { isDiskFile } from "@/services/disk/diskText";
import { findNode, useNode } from "@/store/diskFilesStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useEditorStatusStore } from "@/store/editorStatusStore";
import { AUTO_SAVE_INTERVALS_MS } from "@/lib/constants/defaultSettings";
import { useExplorerSelectionStore } from "@/store/explorerSelectionStore";
import { formatActiveEditor } from "@/services/formatting/formatActiveEditor";
import { toggleBookmark, nextBookmarkLine } from "@/lib/monaco/bookmarks";
import { closeFindWidget, toggleFindWidget } from "@/lib/monaco/findWidget";
import { detectLanguage } from "@/services/smartPaste/detect";
import { LanguageHint } from "./LanguageHint";
import { attachSmartPaste, takeNoteFromPaste, type PasteHint, type SmartPaste } from "@/lib/monaco/smartPaste";
import { attachSpellCheck } from "@/lib/monaco/spellcheck";
import { loadMonacoReact } from "@/lib/monaco/loadMonacoReact";
import { treeFormatFor } from "@/services/treeView/parseNote";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { usePendingGotoStore } from "@/store/pendingGotoStore";
import { useMarkdownPreviewContentStore } from "@/store/markdownPreviewContentStore";
import { useMonacoGlobalActions } from "@/hooks/useMonacoGlobalActions";
import { useMonacoTextToolActions } from "@/hooks/useMonacoTextToolActions";
import { useMonacoAiActions } from "@/hooks/useMonacoAiActions";
import { useVoiceDictationTarget } from "@/hooks/useVoiceDictationTarget";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { countWords } from "@/services/textTools/textTools";

const Editor = dynamic(
  () => loadMonacoReact().then((m) => m.default),
  {
    ssr: false,
    loading: () => (
      <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
        Loading editor…
      </div>
    ),
  },
);

interface MonacoEditorWrapperProps {
  fileId: string;
  tabId: string;
  registerGlobalActions?: boolean;
}

interface MonacoActionRegistrarProps {
  editorRef: RefObject<MonacoEditorNS.IStandaloneCodeEditor | null>;
  fileId: string;
  tabId: string;
  saveActiveFile: () => void;
}

function MonacoActionRegistrar({
  editorRef,
  fileId,
  tabId,
  saveActiveFile,
}: MonacoActionRegistrarProps) {
  useMonacoGlobalActions({
    registerGlobalActions: true,
    editorRef,
    fileId,
    tabId,
    saveActiveFile,
  });
  useMonacoTextToolActions({ registerGlobalActions: true, editorRef });
  useMonacoAiActions({ registerGlobalActions: true, editorRef });
  return null;
}

/** Notes where the language suggestion was closed, until the page reloads. */
const dismissedLanguageHints = new Set<string>();

export function MonacoEditorWrapper({
  fileId,
  tabId,
  registerGlobalActions,
}: MonacoEditorWrapperProps) {
  const editorRef = useRef<MonacoEditorNS.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Parameters<OnMount>[1] | null>(null);
  const currentFileIdRef = useRef<string | null>(null);
  const currentTabIdRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [pasteHint, setPasteHint] = useState<PasteHint | null>(null);
  const smartPasteRef = useRef<SmartPaste | null>(null);
  const [languageHint, setLanguageHint] = useState<{ fileId: string; language: string } | null>(null);
  const aiAllowedKeyRef = useRef<MonacoEditorNS.IContextKey<boolean> | null>(null);
  const runFirstPasteActionRef = useRef<(() => void) | null>(null);
  const isMobile = useIsMobile();

  const theme = useSettingsStore((s) => s.theme);
  const settings = useSettingsStore((s) => s.settings);
  const updateNode = useWorkspaceStore((s) => s.updateNode);
  const setDirty = useTabsStore((s) => s.setDirty);
  const updateViewState = useTabsStore((s) => s.updateViewState);
  const setStatus = useEditorStatusStore((s) => s.setStatus);
  const setSelectedNodeId = useExplorerSelectionStore(
    (s) => s.setSelectedNodeId,
  );

  const file = useNode(fileId);
  const language = file?.type === "file" ? file.language : "plaintext";
  const isLocked = file?.type === "file" && file.locked;
  const readOnly = useTabsStore(
    (s) => s.tabs.find((t) => t.id === tabId)?.readOnly ?? false,
  );

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function suggestLanguage(id: string | null, text: string) {
    const node = id ? findNode(id) : undefined;
    const unclear = node?.type === "file" && node.language === "plaintext" && !node.name.includes(".");
    const language = unclear && !dismissedLanguageHints.has(node.id) ? detectLanguage(text) : null;
    setLanguageHint(language && node ? { fileId: node.id, language } : null);
  }

  // Debounced so counting a large note never slows down typing.
  function scheduleWordCount() {
    if (countTimerRef.current) clearTimeout(countTimerRef.current);
    countTimerRef.current = setTimeout(() => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (!editor || !model) return;
      const selection = editor.getSelection();
      const selectionWords =
        selection && !selection.isEmpty()
          ? countWords(model.getValueInRange(selection))
          : 0;
      setStatus({
        words: countWords(model.getValue()),
        characters: model.getValueLength(),
        selectionWords,
      });
      suggestLanguage(currentFileIdRef.current, model.getValue());
    }, 250);
  }

  useEffect(
    () => () => {
      if (countTimerRef.current) clearTimeout(countTimerRef.current);
    },
    [],
  );

  function scheduleAutoSave(id: string, tid: string) {
    if (isDiskFile(id)) return;
    const autoSave = useSettingsStore.getState().settings.autoSave;
    if (autoSave === "off" || autoSave === "manual") return;
    const delay = AUTO_SAVE_INTERVALS_MS[autoSave] ?? 5000;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      void persistFile(id, tid, { silent: true });
    }, delay);
  }

  async function persistFile(
    id: string,
    tid: string,
    opts?: { silent?: boolean },
  ) {
    const model = modelRegistry.getModel(id);
    if (!model) return;
    const value = model.getValue();
    try {
      await getActiveRepository().writeFileContent(id, value);
      modelRegistry.markSaved(id, value);
      setDirty(tid, false);
      updateNode(id, { size: value.length });
    } catch (err) {
      if (err instanceof DiskConflictError) return;
      const detail = err instanceof Error ? err.message : "Unknown error.";
      toast.error(`Couldn't save "${findNode(id)?.name ?? "file"}".`, {
        id: `save-failed-${id}`,
        description: opts?.silent
          ? `${detail} Your changes are still here — retry with Ctrl+S.`
          : detail,
      });
    }
  }

  function persistViewState(prevTabId: string | null) {
    const editor = editorRef.current;
    if (!editor || !prevTabId) return;
    const state = editor.saveViewState();
    if (!state) return;
    const position = editor.getPosition();
    const selection = editor.getSelection();
    updateViewState(prevTabId, {
      cursor: {
        lineNumber: position?.lineNumber ?? 1,
        column: position?.column ?? 1,
      },
      scrollTop: state.viewState.scrollTop ?? 0,
      selection: selection
        ? {
            startLineNumber: selection.startLineNumber,
            startColumn: selection.startColumn,
            endLineNumber: selection.endLineNumber,
            endColumn: selection.endColumn,
          }
        : undefined,
    });
  }

  function pushMarkdownPreviewContent(
    id: string,
    model: modelRegistry.NoteTextModel,
  ) {
    if (!registerGlobalActions) return;
    const node = findNode(id);
    if (
      node?.type === "file" &&
      (node.language === "markdown" ||
        node.name.toLowerCase().endsWith(".md") ||
        node.name.toLowerCase().endsWith(".markdown"))
    ) {
      useMarkdownPreviewContentStore
        .getState()
        .setContent(id, model.getValue());
    }
  }

  /** Jumps to a requested line. Also called after loading, because a note may not be open yet when asked. */
  function goToPendingLine(id: string) {
    const target = usePendingGotoStore.getState().pending;
    const editor = editorRef.current;
    if (!editor || target?.fileId !== id || editor.getModel() !== modelRegistry.getModel(id)) return;
    editor.setPosition({ lineNumber: target.line, column: target.column });
    editor.revealLineInCenter(target.line);
    editor.focus();
    usePendingGotoStore.getState().clear();
  }

  async function switchToFile(id: string, tid: string) {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor) return;

    persistViewState(currentTabIdRef.current);

    const node = findNode(id);
    if (node?.type === "file" && node.locked) {
      setLoading(false);
      currentFileIdRef.current = id;
      currentTabIdRef.current = tid;
      return;
    }

    let model = modelRegistry.getMonacoModel(id);
    if (!model) {
      setLoading(true);
      setLoadError(null);
      let content: string;
      try {
        content = await getActiveRepository().readFileContent(id);
      } catch (err) {
        setLoadError(err);
        setLoading(false);
        return;
      }
      const loadedNode = findNode(id);
      model = modelRegistry.getOrCreateModel(
        monaco,
        id,
        content,
        loadedNode?.type === "file" ? loadedNode.language : "plaintext",
      );
    }
    setLoading(false);

    editor.setModel(model);
    setDirty(tid, modelRegistry.isDirty(id));
    pushMarkdownPreviewContent(id, model);

    const tab = useTabsStore.getState().tabs.find((t) => t.id === tid);
    if (tab?.viewState) {
      editor.setPosition(tab.viewState.cursor);
      editor.revealPositionInCenter(tab.viewState.cursor);
    } else {
      editor.revealLine(1);
    }
    if (!isMobile && !useExplorerSelectionStore.getState().renamingNodeId) {
      editor.focus();
    }

    currentFileIdRef.current = id;
    currentTabIdRef.current = tid;

    const totalLines = model.getLineCount();
    const pos = editor.getPosition();
    setStatus({
      line: pos?.lineNumber ?? 1,
      column: pos?.column ?? 1,
      totalLines,
      selectionLength: 0,
      eol: model.getValue().includes("\r\n") ? "CRLF" : "LF",
    });
    scheduleWordCount();
    goToPendingLine(id);
    if (takeNoteFromPaste(id)) smartPasteRef.current?.offerWholeNote();
  }

  useEffect(() => {
    if (editorRef.current) void switchToFile(fileId, tabId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId, tabId, isLocked, reloadNonce]);

  useEffect(() => {
    const monaco = monacoRef.current;
    if (monaco && file)
      modelRegistry.setModelLanguage(monaco, fileId, language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    aiAllowedKeyRef.current?.set(settings.aiAllowed);
  }, [settings.aiAllowed]);

  const pendingGoto = usePendingGotoStore((s) => s.pending);
  useEffect(() => {
    if (pendingGoto) goToPendingLine(fileId);
  }, [pendingGoto, fileId]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    const detachSpellCheck = attachSpellCheck(monaco, editor);
    editor.onDidDispose(detachSpellCheck);
    smartPasteRef.current = attachSmartPaste(monaco, editor, {
      isEnabled: () => useSettingsStore.getState().settings.smartPaste,
      onHint: setPasteHint,
      runFirst: () => runFirstPasteActionRef.current?.(),
    });

    const initialModel = editor.getModel();
    void switchToFile(fileId, tabId).then(() => {
      if (initialModel && initialModel !== editorRef.current?.getModel())
        initialModel.dispose();
    });

    editor.onDidChangeModelContent(() => {
      const id = currentFileIdRef.current;
      const tid = currentTabIdRef.current;
      if (!id || !tid) return;
      const dirty = modelRegistry.isDirty(id);
      setDirty(tid, dirty);
      if (dirty) scheduleAutoSave(id, tid);
      const model = modelRegistry.getModel(id);
      if (model) pushMarkdownPreviewContent(id, model);
      scheduleWordCount();
    });

    editor.onDidChangeCursorSelection(() => scheduleWordCount());

    editor.onDidChangeCursorPosition((e) => {
      const model = editor.getModel();
      const selection = editor.getSelection();
      let selectionLength = 0;
      if (model && selection && !selection.isEmpty()) {
        selectionLength = model.getValueLengthInRange(selection);
      }
      setStatus({
        line: e.position.lineNumber,
        column: e.position.column,
        totalLines: model?.getLineCount() ?? 1,
        selectionLength,
      });
    });

    editor.onKeyDown((e) => {
      if (e.keyCode === monaco.KeyCode.Insert) {
        setStatus({ insertMode: !useEditorStatusStore.getState().insertMode });
      }
    });

    editor.onDidFocusEditorText(() => {
      const node = useWorkspaceStore.getState().nodes[fileId];
      if (node) setSelectedNodeId(node.id);
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF, () =>
      toggleFindWidget(editor),
    );
    // Replaces Monaco's "insert line above" so the app shortcut runs only once.
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
      () => runAction("view.toggleFocusMode"),
    );

    const editorDom = editor.getDomNode();
    if (editorDom) {
      const handleCloseClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target?.closest(".find-widget .button.codicon-widget-close") ||
          target?.closest(".find-widget [aria-label*='Close']") ||
          target?.closest(".find-widget .codicon-widget-close")
        ) {
          e.preventDefault();
          e.stopPropagation();
          closeFindWidget(editor);
        }
      };
      editorDom.addEventListener("click", handleCloseClick, true);
    }

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyD, () => {
      const vsCodeKeys = useSettingsStore.getState().settings.vsCodeKeys;
      editor
        .getAction(
          vsCodeKeys
            ? "editor.action.addSelectionToNextFindMatch"
            : "editor.action.copyLinesDownAction",
        )
        ?.run();
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyL, () => {
      if (useSettingsStore.getState().settings.vsCodeKeys)
        editor.trigger("keyboard", "expandLineSelection", null);
      else editor.getAction("editor.action.deleteLines")?.run();
    });

    editor.addCommand(
      monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
      () => {
        formatActiveEditor(editor);
      },
    );

    editor.onMouseDown((e) => {
      if (e.target.type !== monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN)
        return;
      const model = editor.getModel();
      const id = currentFileIdRef.current;
      if (model && id && e.target.position) {
        toggleBookmark(model, id, e.target.position.lineNumber, monaco);
      }
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.F2, () => {
      const model = editor.getModel();
      const id = currentFileIdRef.current;
      const pos = editor.getPosition();
      if (model && id && pos) toggleBookmark(model, id, pos.lineNumber, monaco);
    });

    editor.addCommand(monaco.KeyCode.F2, () => {
      const id = currentFileIdRef.current;
      const pos = editor.getPosition();
      if (!id || !pos) return;
      const nextLine = nextBookmarkLine(id, pos.lineNumber);
      if (nextLine) {
        editor.setPosition({ lineNumber: nextLine, column: 1 });
        editor.revealLineInCenter(nextLine);
      }
    });

    aiAllowedKeyRef.current = editor.createContextKey("nnpAiAllowed", useSettingsStore.getState().settings.aiAllowed);

    editor.addAction({
      id: "tools.snippets.save.contextMenu",
      label: "Save Selection as Snippet…",
      contextMenuGroupId: "8_snippets",
      contextMenuOrder: 1,
      precondition: "editorHasSelection",
      run: () => {
        runAction("tools.snippets.save");
      },
    });
    editor.addAction({
      id: "tools.snippets.insert.contextMenu",
      label: "Insert Snippet…",
      contextMenuGroupId: "8_snippets",
      contextMenuOrder: 2,
      run: () => {
        runAction("tools.snippets.insert");
      },
    });

    const AI_CONTEXT_MENU_ACTIONS: {
      id: string;
      label: string;
      order: number;
      actionId: string;
    }[] = [
      {
        id: "tools.ai.fixGrammar.contextMenu",
        label: "Correct the Sentence (AI)",
        order: 1,
        actionId: "tools.ai.fixGrammar",
      },
      {
        id: "tools.ai.generateMdSyntax.contextMenu",
        label: "Generate MD Syntax (AI)",
        order: 2,
        actionId: "tools.ai.generateMdSyntax",
      },
      {
        id: "tools.ai.generatePrompt.contextMenu",
        label: "Generate Prompt (AI)",
        order: 3,
        actionId: "tools.ai.generatePrompt",
      },
    ];

    for (const { id, label, order, actionId } of AI_CONTEXT_MENU_ACTIONS) {
      editor.addAction({
        id,
        label,
        contextMenuGroupId: "9_ai",
        contextMenuOrder: order,
        // Right-clicking shows AI only to people who use it. The Tools menu always has it.
        precondition: "editorHasSelection && nnpAiAllowed",
        run: () => {
          runAction(actionId);
        },
      });
    }
  };

  useVoiceDictationTarget(editorRef, registerGlobalActions);

  function saveActiveFile() {
    const id = currentFileIdRef.current;
    const tid = currentTabIdRef.current;
    if (!id || !tid) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    void persistFile(id, tid);
  }

  const themeModule = THEME_MODULES[theme];

  const isMarkdown =
    file?.type === "file" &&
    (file.language === "markdown" ||
      file.name.toLowerCase().endsWith(".md") ||
      file.name.toLowerCase().endsWith(".markdown"));

  async function handleImageFile(imgFile: File) {
    const editor = editorRef.current;
    if (!editor) return;
    if (!imgFile.type.startsWith("image/")) return;
    try {
      const dataUrl = await fileToDataUrl(imgFile);
      const altText = imgFile.name.replace(/\.[^.]+$/, "");
      insertImageMarkdown(editor, altText, dataUrl);
    } catch {
      toast.error("Couldn't read the image file.");
    }
  }

  useEffect(() => {
    function onDocumentPaste(e: ClipboardEvent) {
      if (!editorRef.current?.hasTextFocus()) return;

      const node =
        findNode(currentFileIdRef.current ?? "");
      if (node?.type !== "file" || node.language !== "markdown") return;

      const imgItem = Array.from(e.clipboardData?.items ?? []).find(
        (item) => item.kind === "file" && item.type.startsWith("image/"),
      );
      if (!imgItem) return;

      const imgFile = imgItem.getAsFile();
      if (!imgFile) return;

      e.stopImmediatePropagation();
      e.preventDefault();

      void handleImageFile(imgFile);
    }

    function onInsertImage(e: Event) {
      const evtFileId = (e as CustomEvent<string>).detail;
      if (evtFileId !== currentFileIdRef.current) return;
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => {
        const picked = input.files?.[0];
        if (picked) void handleImageFile(picked);
      };
      input.click();
    }

    document.addEventListener("paste", onDocumentPaste, { capture: true });
    document.addEventListener("md-insert-image", onInsertImage);
    return () => {
      document.removeEventListener("paste", onDocumentPaste, { capture: true });
      document.removeEventListener("md-insert-image", onInsertImage);
    };
  }, []);

  return (
    <div
      className="relative h-full"
      onDragOver={(e) => {
        if (!isMarkdown) return;
        const hasImage = Array.from(e.dataTransfer.items).some(
          (item) => item.kind === "file" && item.type.startsWith("image/"),
        );
        if (hasImage) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!isMarkdown) return;
        const imgFile = Array.from(e.dataTransfer.files).find((f) =>
          f.type.startsWith("image/"),
        );
        if (!imgFile) return;
        e.preventDefault();
        void handleImageFile(imgFile);
      }}
    >
      {registerGlobalActions && (
        <MonacoActionRegistrar
          editorRef={editorRef}
          fileId={fileId}
          tabId={tabId}
          saveActiveFile={saveActiveFile}
        />
      )}
      {pasteHint && !isLocked && (
        <PasteBar
          hint={pasteHint}
          fileId={fileId}
          canShowTree={file?.type === "file" && treeFormatFor(file.language, file.name) === "json"}
          runFirstRef={runFirstPasteActionRef}
          onHide={() => smartPasteRef.current?.hide()}
        />
      )}
      {languageHint?.fileId === fileId && language === "plaintext" && !pasteHint && !isLocked && (
        <LanguageHint
          fileId={fileId}
          language={languageHint.language}
          onDismiss={() => {
            dismissedLanguageHints.add(fileId);
            setLanguageHint(null);
          }}
        />
      )}
      {isLocked && <LockedFileOverlay key={fileId} fileId={fileId} />}
      {loadError !== null && !isLocked && (
        <div className="bg-background absolute inset-0 z-10">
          <LoadFailure
            error={loadError}
            onRetry={() => {
              setLoadError(null);
              setReloadNonce((n) => n + 1);
            }}
          />
        </div>
      )}
      {loading && !isLocked && !loadError && (
        <div className="animate-in fade-in bg-background absolute inset-0 z-10 px-4 py-3 duration-150">
          <SkeletonText lines={8} />
        </div>
      )}
      <Editor
        height="100%"
        theme={themeModule.monacoThemeId}
        defaultLanguage={language}
        defaultValue=""
        keepCurrentModel
        beforeMount={handleMonacoBeforeMount}
        onMount={handleMount}
        options={{
          fontFamily: settings.fontFamily,
          fontSize: isMobile
            ? Math.max(16, settings.fontSize + settings.zoomLevel)
            : settings.fontSize + settings.zoomLevel,
          lineHeight: Math.max(
            22,
            (isMobile
              ? Math.max(16, settings.fontSize + settings.zoomLevel)
              : settings.fontSize + settings.zoomLevel) + 7,
          ),
          letterSpacing: 0.1,
          fontLigatures: true,
          tabSize: settings.tabWidth,
          insertSpaces: settings.insertSpaces,
          wordWrap: settings.wordWrap || isMobile ? "on" : "off",
          wrappingIndent: "same",
          minimap: { enabled: settings.showMinimap && !isMobile },
          lineNumbers:
            isMobile && (language === "plaintext" || language === "markdown")
              ? "off"
              : settings.showLineNumbers
                ? "on"
                : "off",
          renderWhitespace: settings.renderWhitespace ? "all" : "none",
          cursorStyle: settings.cursorStyle,
          cursorBlinking: "smooth",
          cursorSmoothCaretAnimation: "on",
          roundedSelection: true,
          renderLineHighlight: "all",
          padding: { top: 14, bottom: isMobile ? 88 : 18 },
          bracketPairColorization: { enabled: true },
          guides: { indentation: true, bracketPairs: true },
          autoClosingBrackets: settings.autoClosingBrackets
            ? "always"
            : "never",
          readOnly,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          glyphMargin: !isMobile,
          folding: !isMobile,
          contextmenu: !isMobile,
          overviewRulerLanes: isMobile ? 0 : 3,
          hideCursorInOverviewRuler: isMobile,
          scrollbar: {
            verticalScrollbarSize: isMobile ? 4 : 10,
            horizontalScrollbarSize: isMobile ? 4 : 10,
          },
          lineNumbersMinChars: isMobile ? 2 : 3,
          lineDecorationsWidth: isMobile ? 10 : 8,
        }}
      />
    </div>
  );
}
