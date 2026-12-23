/** Pure text, cursor, selection, search, and undo helpers for the mobile touch editor. */

export interface CursorLineInfo {
  line: number;
  column: number;
  totalLines: number;
}

export interface TextEditResult {
  nextText: string;
  nextStart: number;
  nextEnd: number;
}

export interface TextMatchRange {
  start: number;
  end: number;
}

export interface HistorySnapshot {
  value: string;
  selectionStart: number;
  selectionEnd: number;
  timestamp: number;
}

/** Computes 1-based line, column, and total lines from a character offset. */
export function getLineAndColumn(text: string, offset: number): CursorLineInfo {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewlineIndex = -1;
  let totalLines = 1;

  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      totalLines++;
      if (i < clamped) {
        line++;
        lastNewlineIndex = i;
      }
    }
  }

  return {
    line,
    column: clamped - lastNewlineIndex,
    totalLines,
  };
}

/** Converts a 1-based line number into its starting character offset. */
export function getOffsetForLine(text: string, targetLine: number): number {
  if (targetLine <= 1) return 0;
  let currentLine = 1;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      currentLine++;
      if (currentLine === targetLine) return i + 1;
    }
  }
  return text.length;
}

/** Replaces [start, end) with `replacement` and places the caret right after it. */
export function replaceSelectionRange(
  text: string,
  start: number,
  end: number,
  replacement: string,
): TextEditResult {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const nextText = text.slice(0, s) + replacement + text.slice(e);
  const caret = s + replacement.length;
  return { nextText, nextStart: caret, nextEnd: caret };
}

/** Wraps the selected text with `before` and `after` (or inserts them around the caret). */
export function wrapSelection(
  text: string,
  start: number,
  end: number,
  before: string,
  after = before,
): TextEditResult {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const selected = text.slice(s, e);
  const nextText = text.slice(0, s) + before + selected + after + text.slice(e);
  if (s === e) {
    const caret = s + before.length;
    return { nextText, nextStart: caret, nextEnd: caret };
  }
  return {
    nextText,
    nextStart: s + before.length,
    nextEnd: e + before.length,
  };
}

/**
 * Toggles a line prefix (like "- [ ] ", "- ", "# ") across all lines touched by
 * [start, end). If every touched line already has the prefix, removes it; otherwise adds it.
 */
export function toggleLinePrefix(
  text: string,
  start: number,
  end: number,
  prefix: string,
): TextEditResult {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));

  const blockStart = text.lastIndexOf("\n", Math.max(0, s - 1)) + 1;
  const rawEndNewline = text.indexOf("\n", e > s && text[e - 1] === "\n" ? e - 1 : e);
  const blockEnd = rawEndNewline === -1 ? text.length : rawEndNewline;

  const block = text.slice(blockStart, blockEnd);
  const lines = block.split("\n");
  const allHavePrefix = lines.every((line) => line.startsWith(prefix));

  let startDelta = 0;
  let endDelta = 0;
  let runningOffset = blockStart;

  const nextLines = lines.map((line, index) => {
    const lineStart = runningOffset;
    runningOffset += line.length + 1;
    if (allHavePrefix) {
      if (index === 0) {
        startDelta = -Math.min(prefix.length, Math.max(0, s - lineStart));
      }
      endDelta -= prefix.length;
      return line.slice(prefix.length);
    } else {
      if (index === 0) startDelta = prefix.length;
      endDelta += prefix.length;
      return prefix + line;
    }
  });

  const nextBlock = nextLines.join("\n");
  const nextText = text.slice(0, blockStart) + nextBlock + text.slice(blockEnd);

  return {
    nextText,
    nextStart: Math.max(blockStart, s + startDelta),
    nextEnd: Math.max(blockStart, e + endDelta),
  };
}

/** Indents every line touched by [start, end). */
export function indentLines(
  text: string,
  start: number,
  end: number,
  indentStr: string,
): TextEditResult {
  if (start === end) {
    return replaceSelectionRange(text, start, end, indentStr);
  }
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const blockStart = text.lastIndexOf("\n", Math.max(0, s - 1)) + 1;
  const rawEndNewline = text.indexOf("\n", e > s && text[e - 1] === "\n" ? e - 1 : e);
  const blockEnd = rawEndNewline === -1 ? text.length : rawEndNewline;

  const lines = text.slice(blockStart, blockEnd).split("\n");
  const nextBlock = lines.map((line) => indentStr + line).join("\n");
  const nextText = text.slice(0, blockStart) + nextBlock + text.slice(blockEnd);

  return {
    nextText,
    nextStart: s + indentStr.length,
    nextEnd: e + indentStr.length * lines.length,
  };
}

/** Finds all non-overlapping match ranges for `query` in `text`. */
export function findAllMatches(
  text: string,
  query: string,
  caseSensitive = false,
): TextMatchRange[] {
  if (!query) return [];
  const haystack = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const matches: TextMatchRange[] = [];
  let from = 0;
  while (from <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, from);
    if (idx === -1) break;
    matches.push({ start: idx, end: idx + needle.length });
    from = idx + Math.max(1, needle.length);
  }
  return matches;
}

const MAX_UNDO_ENTRIES = 120;
const COALESCE_WINDOW_MS = 500;

/**
 * Lightweight undo/redo stack for `<textarea>` edits that preserves caret and
 * selection offsets across programmatic paste, cut, and formatting actions.
 */
export class UndoHistoryStack {
  private undoStack: HistorySnapshot[] = [];
  private redoStack: HistorySnapshot[] = [];
  private current: HistorySnapshot;

  constructor(initialValue: string) {
    this.current = {
      value: initialValue,
      selectionStart: 0,
      selectionEnd: 0,
      timestamp: 0,
    };
  }

  reset(value: string): void {
    this.undoStack = [];
    this.redoStack = [];
    this.current = {
      value,
      selectionStart: 0,
      selectionEnd: 0,
      timestamp: 0,
    };
  }

  record(
    value: string,
    selectionStart: number,
    selectionEnd: number,
    options?: { forceBoundary?: boolean; now?: number },
  ): void {
    if (value === this.current.value) {
      this.current = {
        ...this.current,
        selectionStart,
        selectionEnd,
      };
      return;
    }

    const now = options?.now ?? Date.now();
    const force = options?.forceBoundary ?? false;
    const withinWindow =
      !force &&
      this.undoStack.length > 0 &&
      now - this.current.timestamp < COALESCE_WINDOW_MS &&
      Math.abs(value.length - this.current.value.length) <= 2;

    if (!withinWindow) {
      this.undoStack.push(this.current);
      if (this.undoStack.length > MAX_UNDO_ENTRIES) {
        this.undoStack.shift();
      }
    }

    this.current = { value, selectionStart, selectionEnd, timestamp: now };
    this.redoStack = [];
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): HistorySnapshot | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(this.current);
    this.current = prev;
    return prev;
  }

  redo(): HistorySnapshot | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(this.current);
    this.current = next;
    return next;
  }
}
