"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ClipboardPaste,
  Code2,
  LayoutTemplate,
  Mic,
  Search,
  TextCursorInput,
} from "lucide-react";
import { toast } from "sonner";
import { SkeletonText } from "@/components/ui/skeleton";
import { LoadFailure } from "@/components/ui/load-failure";
import { LockedFileOverlay } from "./LockedFileOverlay";
import { MobileSelectionBar } from "./MobileSelectionBar";
import { MobileEditorToolbar } from "./MobileEditorToolbar";
import { MobileFindBar } from "./MobileFindBar";
import { MobilePasteFallbackDialog } from "./MobilePasteFallbackDialog";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { getActiveRepository } from "@/services/storage/activeRepository";
import { copyText, readClipboardText } from "@/services/copyNote";
import { duplicateNode } from "@/services/fileOperations";
import { toggleDictation } from "@/services/dictation/dictationController";
import { AUTO_SAVE_INTERVALS_MS } from "@/lib/constants/defaultSettings";
import { countWords } from "@/services/textTools/textTools";
import { DiskConflictError } from "@/services/disk/diskFiles";
import { isDiskFile } from "@/services/disk/diskText";
import { useNode } from "@/store/diskFilesStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useEditorStatusStore } from "@/store/editorStatusStore";
import { useUIStore } from "@/store/uiStore";
import { useDialogStore } from "@/store/dialogStore";
import { usePendingGotoStore } from "@/store/pendingGotoStore";
import { useMarkdownPreviewContentStore } from "@/store/markdownPreviewContentStore";
import { useExplorerSelectionStore } from "@/store/explorerSelectionStore";
import { useEditorInsertStore, type LiveInsert } from "@/store/editorInsertStore";
import { useRegisterAction } from "@/hooks/useRegisterAction";
import {
  UndoHistoryStack,
  findAllMatches,
  getLineAndColumn,
  getOffsetForLine,
  indentLines,
  replaceSelectionRange,
  toggleLinePrefix,
  wrapSelection,
} from "@/lib/mobileEditor/textBufferUtils";

const CODE_LANGUAGES = new Set([
  "json",
  "javascript",
  "typescript",
  "html",
  "css",
  "xml",
  "yaml",
  "sql",
  "python",
  "shell",
  "dockerfile",
  "ini",
]);

interface MobileNoteEditorProps {
  fileId: string;
  tabId: string;
  keyboardOpen: boolean;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Native touch-first mobile note editor. Uses a real `<textarea>` backed by
 * `modelRegistry` so iOS/Android text selection handles, magnifying loupe,
 * autocorrect, and Cut/Copy/Paste work natively while syncing seamlessly with
 * tabs, auto-save, live Markdown preview, Tree View, search, and version history.
 */
export function MobileNoteEditor({
  fileId,
  tabId,
  keyboardOpen,
}: MobileNoteEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const historyRef = useRef<UndoHistoryStack>(new UndoHistoryStack(""));
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [value, setValue] = useState("");
  const [selection, setSelection] = useState<{ start: number; end: number }>({
    start: 0,
    end: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [focused, setFocused] = useState(false);
  const [historyState, setHistoryState] = useState({
    canUndo: false,
    canRedo: false,
  });

  // Find & Replace state
  const [findOpen, setFindOpen] = useState(false);
  const [findShowReplace, setFindShowReplace] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [findFocusTrigger, setFindFocusTrigger] = useState(0);

  // Paste fallback sheet state when navigator.clipboard.readText is blocked
  const [pasteFallbackOpen, setPasteFallbackOpen] = useState(false);

  const file = useNode(fileId);
  const updateNode = useWorkspaceStore((s) => s.updateNode);
  const setDirty = useTabsStore((s) => s.setDirty);
  const updateViewState = useTabsStore((s) => s.updateViewState);
  const readOnly = useTabsStore(
    (s) => s.tabs.find((t) => t.id === tabId)?.readOnly ?? false,
  );
  const settings = useSettingsStore((s) => s.settings);
  const setStatus = useEditorStatusStore((s) => s.setStatus);
  const setMobileEditorFocused = useUIStore((s) => s.setMobileEditorFocused);
  const setMobileCodeEditor = useUIStore((s) => s.setMobileCodeEditor);
  const openDialog = useDialogStore((s) => s.openDialog);
  const setSelectedNodeId = useExplorerSelectionStore(
    (s) => s.setSelectedNodeId,
  );
  const setRenamingNodeId = useExplorerSelectionStore(
    (s) => s.setRenamingNodeId,
  );

  const language = file?.type === "file" ? file.language : "plaintext";
  const isLocked = file?.type === "file" && file.locked;
  const isMarkdown =
    file?.type === "file" &&
    (file.language === "markdown" ||
      file.name.toLowerCase().endsWith(".md") ||
      file.name.toLowerCase().endsWith(".markdown"));
  const isCode = CODE_LANGUAGES.has(language);

  const syncHistoryFlags = useCallback(() => {
    setHistoryState({
      canUndo: historyRef.current.canUndo(),
      canRedo: historyRef.current.canRedo(),
    });
  }, []);

  const pushMarkdownPreview = useCallback(
    (text: string) => {
      if (isMarkdown) {
        useMarkdownPreviewContentStore.getState().setContent(fileId, text);
      }
    },
    [fileId, isMarkdown],
  );

  const updateStatusBar = useCallback(
    (text: string, start: number, end: number) => {
      const info = getLineAndColumn(text, end);
      const selLen = Math.max(0, end - start);
      setStatus({
        line: info.line,
        column: info.column,
        totalLines: info.totalLines,
        selectionLength: selLen,
        eol: text.includes("\r\n") ? "CRLF" : "LF",
      });

      if (countTimerRef.current) clearTimeout(countTimerRef.current);
      countTimerRef.current = setTimeout(() => {
        const selectionWords =
          selLen > 0 ? countWords(text.slice(start, end)) : 0;
        setStatus({
          words: countWords(text),
          characters: text.length,
          selectionWords,
        });
      }, 150);
    },
    [setStatus],
  );

  const persistFile = useCallback(
    async (opts?: { silent?: boolean }) => {
      const model = modelRegistry.getModel(fileId);
      if (!model) return;
      const content = model.getValue();
      try {
        await getActiveRepository().writeFileContent(fileId, content);
        modelRegistry.markSaved(fileId, content);
        setDirty(tabId, false);
        updateNode(fileId, { size: content.length });
        if (!opts?.silent) {
          toast.success("Saved");
        }
      } catch (err) {
        if (err instanceof DiskConflictError) return;
        const detail = err instanceof Error ? err.message : "Unknown error.";
        toast.error(`Couldn't save "${file?.name ?? "note"}".`, {
          id: `save-failed-${fileId}`,
          description: detail,
        });
      }
    },
    [file?.name, fileId, setDirty, tabId, updateNode],
  );

  const scheduleAutoSave = useCallback(() => {
    if (isDiskFile(fileId)) return;
    const autoSave = useSettingsStore.getState().settings.autoSave;
    if (autoSave === "off" || autoSave === "manual") return;
    const delay = AUTO_SAVE_INTERVALS_MS[autoSave] ?? 5000;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      void persistFile({ silent: true });
    }, delay);
  }, [fileId, persistFile]);

  // Load initial content & attach shared model
  useEffect(() => {
    let cancelled = false;
    let subscription: { dispose: () => void } | null = null;

    async function load() {
      if (isLocked) {
        setLoading(false);
        return;
      }

      let model = modelRegistry.getModel(fileId);
      if (!model) {
        setLoading(true);
        setLoadError(null);
        try {
          const content = await getActiveRepository().readFileContent(fileId);
          if (cancelled) return;
          model = modelRegistry.getOrCreatePlainModel(fileId, content);
        } catch (err) {
          if (!cancelled) {
            setLoadError(err);
            setLoading(false);
          }
          return;
        }
      }

      if (cancelled || !model) return;

      const initial = model.getValue();
      setValue(initial);
      historyRef.current.reset(initial);
      syncHistoryFlags();
      setLoading(false);
      setDirty(tabId, modelRegistry.isDirty(fileId));
      pushMarkdownPreview(initial);

      const savedView = useTabsStore
        .getState()
        .tabs.find((t) => t.id === tabId)?.viewState;
      const initialOffset = savedView?.cursor
        ? Math.min(
            initial.length,
            getOffsetForLine(initial, savedView.cursor.lineNumber) +
              Math.max(0, savedView.cursor.column - 1),
          )
        : 0;
      setSelection({ start: initialOffset, end: initialOffset });
      updateStatusBar(initial, initialOffset, initialOffset);

      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        if (savedView?.scrollTop) el.scrollTop = savedView.scrollTop;
        el.setSelectionRange(initialOffset, initialOffset);
      });

      subscription = model.onDidChangeContent(() => {
        const nextVal = model!.getValue();
        setValue((prev) => (prev === nextVal ? prev : nextVal));
        setDirty(tabId, modelRegistry.isDirty(fileId));
        pushMarkdownPreview(nextVal);
      });
    }

    void load();

    return () => {
      cancelled = true;
      subscription?.dispose();
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      if (countTimerRef.current) clearTimeout(countTimerRef.current);
      if (scrollSaveTimerRef.current) clearTimeout(scrollSaveTimerRef.current);
      setMobileEditorFocused(false);
    };
  }, [
    fileId,
    tabId,
    isLocked,
    reloadNonce,
    setDirty,
    pushMarkdownPreview,
    syncHistoryFlags,
    updateStatusBar,
    setMobileEditorFocused,
  ]);

  // Clear mobileEditorFocused when blurring or unmounting
  useEffect(() => {
    setMobileEditorFocused(focused || keyboardOpen);
  }, [focused, keyboardOpen, setMobileEditorFocused]);

  // Apply text edit programmatically while keeping modelRegistry, undo stack, selection & scroll in sync
  const applyEdit = useCallback(
    (
      nextText: string,
      nextStart: number,
      nextEnd: number,
      options?: { forceUndoBoundary?: boolean; skipHistory?: boolean },
    ) => {
      if (readOnly || isLocked) {
        toast.error("This note is read-only.");
        return;
      }

      if (!options?.skipHistory) {
        historyRef.current.record(nextText, nextStart, nextEnd, {
          forceBoundary: options?.forceUndoBoundary,
        });
        syncHistoryFlags();
      }

      setValue(nextText);
      setSelection({ start: nextStart, end: nextEnd });

      const model = modelRegistry.getModel(fileId);
      if (model) {
        model.setValue(nextText);
      }
      const dirty = modelRegistry.isDirty(fileId);
      setDirty(tabId, dirty);
      if (dirty) scheduleAutoSave();
      pushMarkdownPreview(nextText);
      updateStatusBar(nextText, nextStart, nextEnd);

      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.setSelectionRange(nextStart, nextEnd);
      });
    },
    [
      fileId,
      isLocked,
      pushMarkdownPreview,
      readOnly,
      scheduleAutoSave,
      setDirty,
      syncHistoryFlags,
      tabId,
      updateStatusBar,
    ],
  );

  // Sync native OS selection drag handles with React state via document selectionchange
  const readDomSelection = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    setSelection((prev) =>
      prev.start === start && prev.end === end ? prev : { start, end },
    );
    updateStatusBar(el.value, start, end);
  }, [updateStatusBar]);

  useEffect(() => {
    function onSelectionChange() {
      if (document.activeElement === textareaRef.current) {
        readDomSelection();
      }
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () =>
      document.removeEventListener("selectionchange", onSelectionChange);
  }, [readDomSelection]);

  // Handle pending Go-To-Line (e.g. from Tree View or Search in Files)
  const pendingGoto = usePendingGotoStore((s) => s.pending);
  useEffect(() => {
    if (!pendingGoto || pendingGoto.fileId !== fileId || loading) return;
    const el = textareaRef.current;
    if (!el) return;
    const offset = Math.min(
      value.length,
      getOffsetForLine(value, pendingGoto.line) +
        Math.max(0, pendingGoto.column - 1),
    );
    el.focus();
    el.setSelectionRange(offset, offset);
    // Estimate scroll position cleanly by line ratio
    const totalLines = Math.max(1, value.split("\n").length);
    const ratio = (pendingGoto.line - 1) / totalLines;
    el.scrollTop = Math.max(0, ratio * el.scrollHeight - el.clientHeight * 0.35);
    setSelection({ start: offset, end: offset });
    updateStatusBar(value, offset, offset);
    usePendingGotoStore.getState().clear();
  }, [pendingGoto, fileId, loading, value, updateStatusBar]);

  // Selection actions
  const selectRange = useCallback(
    (start: number, end: number, focusEditor = false) => {
      const el = textareaRef.current;
      if (!el) return;
      if (focusEditor) el.focus({ preventScroll: true });
      el.setSelectionRange(start, end);
      setSelection({ start, end });
      updateStatusBar(el.value, start, end);
    },
    [updateStatusBar],
  );

  const handleSelectAll = useCallback(() => {
    const el = textareaRef.current;
    const text = el ? el.value : value;
    if (!text) {
      toast.info("Note is empty");
      return;
    }
    navigator.vibrate?.(6);
    selectRange(0, text.length, true);
  }, [selectRange, value]);

  const handleClearSelection = useCallback(() => {
    const el = textareaRef.current;
    const caret = el ? el.selectionEnd : selection.end;
    selectRange(caret, caret);
  }, [selectRange, selection.end]);

  const handleCopySelection = useCallback(async () => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : selection.start;
    const end = el ? el.selectionEnd : selection.end;
    const text = (el ? el.value : value).slice(start, end);
    if (!text) return false;
    return await copyText(text, "Selection copied");
  }, [selection.end, selection.start, value]);

  const handleCutSelection = useCallback(async () => {
    if (readOnly || isLocked) {
      toast.error("This note is read-only.");
      return;
    }
    const el = textareaRef.current;
    const currentText = el ? el.value : value;
    const start = el ? el.selectionStart : selection.start;
    const end = el ? el.selectionEnd : selection.end;
    const selected = currentText.slice(start, end);
    if (!selected) return;

    const ok = await copyText(selected, "Cut to clipboard");
    if (!ok) return;
    const { nextText, nextStart, nextEnd } = replaceSelectionRange(
      currentText,
      start,
      end,
      "",
    );
    applyEdit(nextText, nextStart, nextEnd, { forceUndoBoundary: true });
  }, [applyEdit, isLocked, readOnly, selection.end, selection.start, value]);

  const insertPastedText = useCallback(
    (pasted: string) => {
      const el = textareaRef.current;
      const currentText = el ? el.value : value;
      const start = el ? el.selectionStart : selection.start;
      const end = el ? el.selectionEnd : selection.end;
      const { nextText, nextStart, nextEnd } = replaceSelectionRange(
        currentText,
        start,
        end,
        pasted,
      );
      applyEdit(nextText, nextStart, nextEnd, { forceUndoBoundary: true });
      navigator.vibrate?.(8);
      toast.success(
        end > start
          ? "Replaced selection"
          : `Pasted ${pasted.length.toLocaleString()} char${pasted.length === 1 ? "" : "s"}`,
      );
      requestAnimationFrame(() => {
        textareaRef.current?.focus({ preventScroll: true });
      });
    },
    [applyEdit, selection.end, selection.start, value],
  );

  const handlePaste = useCallback(async () => {
    if (readOnly || isLocked) {
      toast.error("This note is read-only.");
      return;
    }
    const res = await readClipboardText();
    if (res.ok) {
      insertPastedText(res.text);
      return;
    }
    if (res.reason === "empty") {
      toast.info("Clipboard is empty.");
      return;
    }
    // Browser denied programmatic read (common on Firefox mobile or non-HTTPS LAN)
    setPasteFallbackOpen(true);
  }, [insertPastedText, isLocked, readOnly]);

  const handleUndo = useCallback(() => {
    const snap = historyRef.current.undo();
    if (!snap) return;
    syncHistoryFlags();
    navigator.vibrate?.(5);
    applyEdit(snap.value, snap.selectionStart, snap.selectionEnd, {
      skipHistory: true,
    });
  }, [applyEdit, syncHistoryFlags]);

  const handleRedo = useCallback(() => {
    const snap = historyRef.current.redo();
    if (!snap) return;
    syncHistoryFlags();
    navigator.vibrate?.(5);
    applyEdit(snap.value, snap.selectionStart, snap.selectionEnd, {
      skipHistory: true,
    });
  }, [applyEdit, syncHistoryFlags]);

  // Voice dictation support in MobileNoteEditor
  useEffect(() => {
    const begin = (): LiveInsert | null => {
      const el = textareaRef.current;
      if (!el || readOnly || isLocked) return null;
      const start = el.selectionStart ?? value.length;
      let end = el.selectionEnd ?? value.length;
      const beforeChar = start > 0 ? el.value[start - 1] : "";
      const lead = beforeChar !== "" && !/\s/.test(beforeChar) ? " " : "";
      let currentEnd = start;
      let written = "";

      const write = (nextWritten: string) => {
        const cur = textareaRef.current?.value ?? value;
        const nextText = cur.slice(0, start) + nextWritten + cur.slice(currentEnd);
        currentEnd = start + nextWritten.length;
        written = nextWritten;
        end = currentEnd;
        applyEdit(nextText, currentEnd, currentEnd, { forceUndoBoundary: true });
      };

      return {
        update: (text) => write(text ? lead + text + " " : ""),
        commit: (text) => write(lead + text + " "),
        replace: (text) => {
          const cur = textareaRef.current?.value ?? "";
          if (cur.slice(start, end) !== written) return false;
          write(lead + text + " ");
          return true;
        },
        remove: () => write(""),
        setPending: () => {},
        dispose: () => {},
      };
    };

    const insertText = (text: string) => {
      const el = textareaRef.current;
      if (!el || readOnly || isLocked) return false;
      const { nextText, nextStart, nextEnd } = replaceSelectionRange(el.value, el.selectionStart, el.selectionEnd, text);
      applyEdit(nextText, nextStart, nextEnd, { forceUndoBoundary: true });
      return true;
    };
    const getSelection = () => {
      const el = textareaRef.current;
      return el ? el.value.slice(el.selectionStart, el.selectionEnd) : "";
    };
    useEditorInsertStore.getState().register(begin, insertText, getSelection);
    return () => useEditorInsertStore.getState().unregister(begin);
  }, [applyEdit, isLocked, readOnly, value]);

  // Find & Replace helpers
  const matches = useMemo(
    () => findAllMatches(value, findQuery, false),
    [value, findQuery],
  );
  const clampedMatchIndex =
    matches.length > 0
      ? ((activeMatchIdx % matches.length) + matches.length) % matches.length
      : 0;

  const jumpToMatch = useCallback(
    (index: number) => {
      const match = matches[index];
      if (!match || !textareaRef.current) return;
      const el = textareaRef.current;
      el.focus({ preventScroll: true });
      el.setSelectionRange(match.start, match.end);
      setSelection({ start: match.start, end: match.end });
      const info = getLineAndColumn(value, match.start);
      const ratio = (info.line - 1) / Math.max(1, info.totalLines);
      el.scrollTop = Math.max(0, ratio * el.scrollHeight - el.clientHeight * 0.35);
    },
    [matches, value],
  );

  const handleStepMatch = useCallback(
    (delta: -1 | 1) => {
      if (matches.length === 0) return;
      const next =
        ((clampedMatchIndex + delta) % matches.length + matches.length) %
        matches.length;
      setActiveMatchIdx(next);
      jumpToMatch(next);
    },
    [clampedMatchIndex, jumpToMatch, matches.length],
  );

  const handleReplaceCurrent = useCallback(() => {
    const match = matches[clampedMatchIndex];
    if (!match) return;
    const { nextText, nextStart, nextEnd } = replaceSelectionRange(
      value,
      match.start,
      match.end,
      replaceQuery,
    );
    applyEdit(nextText, nextStart, nextEnd, { forceUndoBoundary: true });
    toast.success("Replaced match");
  }, [applyEdit, clampedMatchIndex, matches, replaceQuery, value]);

  const handleReplaceAll = useCallback(() => {
    if (!findQuery || matches.length === 0) return;
    const nextText = value.split(findQuery).join(replaceQuery);
    if (nextText === value) {
      // Case-insensitive replace
      const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const replaced = value.replace(new RegExp(escaped, "gi"), () => replaceQuery);
      applyEdit(replaced, 0, 0, { forceUndoBoundary: true });
    } else {
      applyEdit(nextText, 0, 0, { forceUndoBoundary: true });
    }
    toast.success(
      `Replaced ${matches.length} occurrence${matches.length === 1 ? "" : "s"}`,
    );
  }, [applyEdit, findQuery, matches.length, replaceQuery, value]);

  // Register global shortcuts/menu actions so MobileMenuSheet & QuickTile work seamlessly
  useRegisterAction("file.save", () => {
    void persistFile();
  }, [persistFile]);

  useRegisterAction(
    "file.saveAs",
    () => {
      void persistFile({ silent: true }).then(() =>
        duplicateNode(fileId).then((newId) => {
          if (!newId) return;
          setSelectedNodeId(newId);
          setRenamingNodeId(newId);
          useTabsStore.getState().openTab(newId);
        }),
      );
    },
    [fileId, persistFile, setRenamingNodeId, setSelectedNodeId],
  );

  useRegisterAction("edit.undo", handleUndo, [handleUndo]);
  useRegisterAction("edit.redo", handleRedo, [handleRedo]);
  useRegisterAction("edit.cut", () => void handleCutSelection(), [handleCutSelection]);
  useRegisterAction("edit.copy", () => void handleCopySelection(), [handleCopySelection]);
  useRegisterAction("edit.copySelection", () => void handleCopySelection(), [handleCopySelection]);
  useRegisterAction("edit.paste", () => void handlePaste(), [handlePaste]);
  useRegisterAction("edit.selectAll", handleSelectAll, [handleSelectAll]);

  useRegisterAction("search.find", () => {
    setFindOpen(true);
    setFindShowReplace(false);
    setFindFocusTrigger((n) => n + 1);
  }, []);

  useRegisterAction("search.replace", () => {
    setFindOpen(true);
    setFindShowReplace(true);
    setFindFocusTrigger((n) => n + 1);
  }, []);

  // Derived metrics
  const selectionLength = Math.max(0, selection.end - selection.start);
  const selectionWords = useMemo(
    () =>
      selectionLength > 0
        ? countWords(value.slice(selection.start, selection.end))
        : 0,
    [selection.end, selection.start, selectionLength, value],
  );
  const wordCount = useMemo(() => countWords(value), [value]);
  const cursorInfo = useMemo(
    () => getLineAndColumn(value, selection.end),
    [selection.end, value],
  );

  const fontSizePx = Math.max(16, settings.fontSize + settings.zoomLevel);

  return (
    <div className="bg-background relative flex h-full min-h-0 flex-col overflow-hidden">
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
        <div className="animate-in fade-in bg-background absolute inset-0 z-10 px-5 py-5 duration-150">
          <SkeletonText lines={9} />
        </div>
      )}

      {findOpen ? (
        <MobileFindBar
          query={findQuery}
          replaceQuery={replaceQuery}
          showReplace={findShowReplace}
          matchCount={matches.length}
          activeIndex={clampedMatchIndex}
          focusTrigger={findFocusTrigger}
          onQueryChange={(q) => {
            setFindQuery(q);
            setActiveMatchIdx(0);
          }}
          onReplaceQueryChange={setReplaceQuery}
          onToggleReplace={() => setFindShowReplace((v) => !v)}
          onStepMatch={handleStepMatch}
          onReplaceCurrent={handleReplaceCurrent}
          onReplaceAll={handleReplaceAll}
          onClose={() => {
            setFindOpen(false);
            textareaRef.current?.focus({ preventScroll: true });
          }}
        />
      ) : (
        <div className="border-border/50 bg-background/90 flex h-9 shrink-0 items-center justify-between gap-2 border-b px-4 text-[11px]">
          <span className="text-muted-foreground truncate font-medium tabular-nums">
            {wordCount.toLocaleString()} word{wordCount === 1 ? "" : "s"} · Ln{" "}
            {cursorInfo.line}
          </span>

          <div className="flex shrink-0 items-center gap-1">
            {!readOnly && !isLocked && (
              <button
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => void handlePaste()}
                className="text-primary active:bg-primary/10 flex h-7 touch-manipulation items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium transition-colors"
              >
                <ClipboardPaste className="size-3.5" />
                Paste
              </button>
            )}
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={handleSelectAll}
              className="text-muted-foreground active:bg-accent active:text-foreground flex h-7 touch-manipulation items-center gap-1 rounded-full px-2 text-[11.5px] font-medium transition-colors"
            >
              <TextCursorInput className="size-3.5" />
              All
            </button>
            <button
              type="button"
              aria-label="Find in note"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                setFindOpen(true);
                setFindShowReplace(false);
                setFindFocusTrigger((n) => n + 1);
              }}
              className="text-muted-foreground active:bg-accent active:text-foreground flex size-7 touch-manipulation items-center justify-center rounded-full transition-colors"
            >
              <Search className="size-3.5" />
            </button>
            <button
              type="button"
              title="Switch to syntax-highlighted code editor"
              aria-label="Switch to code editor"
              onClick={() => setMobileCodeEditor(true)}
              className="text-muted-foreground active:bg-accent active:text-foreground flex size-7 touch-manipulation items-center justify-center rounded-full transition-colors"
            >
              <Code2 className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <textarea
          ref={textareaRef}
          aria-label={file?.name ?? "Note editor"}
          value={value}
          readOnly={readOnly || Boolean(isLocked)}
          placeholder="Start writing…"
          spellCheck={settings.spellCheck || !isCode}
          autoCapitalize={isCode ? "off" : "sentences"}
          autoCorrect={isCode ? "off" : "on"}
          autoComplete="off"
          wrap={settings.wordWrap || !isCode ? "soft" : "off"}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            // Defer slightly so tapping accessory buttons doesn't flicker toolbar state
            window.setTimeout(() => {
              if (document.activeElement !== textareaRef.current) {
                setFocused(false);
              }
            }, 80);
          }}
          onSelect={readDomSelection}
          onKeyUp={readDomSelection}
          onTouchEnd={() => requestAnimationFrame(readDomSelection)}
          onChange={(e) => {
            const nextVal = e.target.value;
            const start = e.target.selectionStart ?? nextVal.length;
            const end = e.target.selectionEnd ?? nextVal.length;
            applyEdit(nextVal, start, end);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
              e.preventDefault();
              if (e.shiftKey) handleRedo();
              else handleUndo();
            } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
              e.preventDefault();
              handleRedo();
            } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
              e.preventDefault();
              void persistFile();
            } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
              e.preventDefault();
              setFindOpen(true);
              setFindFocusTrigger((n) => n + 1);
            }
          }}
          onPaste={(e) => {
            if (!isMarkdown) return;
            const imgItem = Array.from(e.clipboardData?.items ?? []).find(
              (item) => item.kind === "file" && item.type.startsWith("image/"),
            );
            const imgFile = imgItem?.getAsFile();
            if (!imgFile) return;
            e.preventDefault();
            void fileToDataUrl(imgFile)
              .then((dataUrl) => {
                const altText = imgFile.name.replace(/\.[^.]+$/, "");
                insertPastedText(`![${altText}](${dataUrl})`);
              })
              .catch(() => toast.error("Couldn't read the image file."));
          }}
          onScroll={(e) => {
            const scrollTop = e.currentTarget.scrollTop;
            if (scrollSaveTimerRef.current) {
              clearTimeout(scrollSaveTimerRef.current);
            }
            scrollSaveTimerRef.current = setTimeout(() => {
              const info = getLineAndColumn(
                value,
                textareaRef.current?.selectionEnd ?? 0,
              );
              updateViewState(tabId, {
                scrollTop,
                cursor: { lineNumber: info.line, column: info.column },
              });
            }, 250);
          }}
          style={{
            fontSize: `${fontSizePx}px`,
            lineHeight: isCode ? 1.6 : 1.72,
            fontFamily: isCode ? settings.fontFamily : "var(--font-sans)",
          }}
          className="np-scrollbar text-foreground placeholder:text-muted-foreground/55 selection:bg-primary/25 mx-auto block h-full w-full max-w-2xl resize-none overflow-y-auto overscroll-contain bg-transparent px-5 pt-4 pb-28 caret-[var(--primary)] outline-none"
        />

        {/* Quick-start chips for brand-new empty notes */}
        {!loading && !isLocked && !readOnly && value === "" && !focused && (
          <div className="pointer-events-none absolute inset-x-0 top-16 mx-auto flex max-w-2xl flex-wrap gap-2 px-5">
            <button
              type="button"
              onClick={() => void handlePaste()}
              className="border-border/80 bg-card/90 text-foreground active:bg-accent pointer-events-auto flex h-9 touch-manipulation items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-raised transition-transform active:scale-95"
            >
              <ClipboardPaste className="text-primary size-3.5" />
              Paste from clipboard
            </button>
            <button
              type="button"
              onClick={() => openDialog("templates")}
              className="border-border/80 bg-card/90 text-foreground active:bg-accent pointer-events-auto flex h-9 touch-manipulation items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-raised transition-transform active:scale-95"
            >
              <LayoutTemplate className="text-primary size-3.5" />
              Template
            </button>
            <button
              type="button"
              onClick={() => {
                textareaRef.current?.focus();
                toggleDictation();
              }}
              className="border-border/80 bg-card/90 text-foreground active:bg-accent pointer-events-auto flex h-9 touch-manipulation items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-raised transition-transform active:scale-95"
            >
              <Mic className="text-primary size-3.5" />
              Voice type
            </button>
          </div>
        )}

        <MobileSelectionBar
          selectionLength={selectionLength}
          selectionWords={selectionWords}
          totalLength={value.length}
          canEdit={!readOnly && !isLocked}
          onCut={() => void handleCutSelection()}
          onCopy={handleCopySelection}
          onPaste={() => void handlePaste()}
          onSelectAll={handleSelectAll}
          onClearSelection={handleClearSelection}
        />
      </div>

      {(focused || keyboardOpen) && !readOnly && !isLocked && (
        <MobileEditorToolbar
          canUndo={historyState.canUndo}
          canRedo={historyState.canRedo}
          isCode={isCode}
          findOpen={findOpen}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onPaste={() => void handlePaste()}
          onSelectAll={handleSelectAll}
          onToggleFind={() => {
            setFindOpen((prev) => {
              const next = !prev;
              if (next) setFindFocusTrigger((n) => n + 1);
              return next;
            });
          }}
          onTogglePrefix={(prefix) => {
            const el = textareaRef.current;
            const text = el ? el.value : value;
            const s = el ? el.selectionStart : selection.start;
            const e = el ? el.selectionEnd : selection.end;
            const res = toggleLinePrefix(text, s, e, prefix);
            applyEdit(res.nextText, res.nextStart, res.nextEnd, {
              forceUndoBoundary: true,
            });
          }}
          onWrap={(before, after) => {
            const el = textareaRef.current;
            const text = el ? el.value : value;
            const s = el ? el.selectionStart : selection.start;
            const e = el ? el.selectionEnd : selection.end;
            const res = wrapSelection(text, s, e, before, after);
            applyEdit(res.nextText, res.nextStart, res.nextEnd, {
              forceUndoBoundary: true,
            });
          }}
          onIndent={() => {
            const el = textareaRef.current;
            const text = el ? el.value : value;
            const s = el ? el.selectionStart : selection.start;
            const e = el ? el.selectionEnd : selection.end;
            const indentStr = settings.insertSpaces
              ? " ".repeat(Math.min(4, settings.tabWidth))
              : "\t";
            const res = indentLines(text, s, e, indentStr);
            applyEdit(res.nextText, res.nextStart, res.nextEnd, {
              forceUndoBoundary: true,
            });
          }}
          onDone={() => {
            textareaRef.current?.blur();
            setFocused(false);
          }}
        />
      )}

      <MobilePasteFallbackDialog
        open={pasteFallbackOpen}
        onOpenChange={setPasteFallbackOpen}
        onInsert={insertPastedText}
      />
    </div>
  );
}
