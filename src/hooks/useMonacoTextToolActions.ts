import type { RefObject } from "react";
import { toast } from "sonner";
import type { editor as MonacoEditorNS } from "monaco-editor";
import { useRegisterAction } from "@/hooks/useRegisterAction";
import { extensionOf } from "@/services/templates/templateText";
import { useSnippetsStore } from "@/store/snippetsStore";
import { useTabsStore } from "@/store/tabsStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import {
  base64Encode,
  base64Decode,
  urlEncode,
  urlDecode,
  caseConverters,
  computeHash,
  type HashAlgorithm,
  formatJson,
  minifyJson,
  sortLinesAscending,
  sortLinesDescending,
  removeDuplicateLines,
  reverseLines,
  shuffleLines,
  addLineNumbers,
  removeLineNumbers,
  joinLines,
  trimTrailingWhitespace,
  collapseBlankLines,
  tabsToSpaces,
  spacesToTabs,
  computeTextStats,
  generateUuid,
  unixToIsoDate,
  isoDateToUnix,
  decodeJwt,
  htmlEncode,
  htmlDecode,
  escapeJsonString,
  unescapeJsonString,
  decimalToHex,
  hexToDecimal,
  decimalToBinary,
  binaryToDecimal,
  hexToRgb,
  rgbToHex,
  hexToHsl,
  hslToHex,
  slugify,
  rot13,
} from "@/services/textTools/textTools";

interface UseMonacoTextToolActionsParams {
  registerGlobalActions: boolean | undefined;
  editorRef: RefObject<MonacoEditorNS.IStandaloneCodeEditor | null>;
}

function transformActiveEditor(
  editor: MonacoEditorNS.IStandaloneCodeEditor,
  transform: (text: string) => string,
  successMessage: string,
  errorMessage: string,
  options: { expandSelectionToFullLines?: boolean } = {},
): void {
  const model = editor.getModel();
  if (!model) return;

  const selection = editor.getSelection();
  const hasSelection = Boolean(selection && !selection.isEmpty());
  let range = hasSelection && selection ? selection : model.getFullModelRange();
  if (hasSelection && selection && options.expandSelectionToFullLines) {
    const start = selection.getStartPosition();
    const end = selection.getEndPosition();
    const endLineNumber =
      end.column === 1 && end.lineNumber > start.lineNumber
        ? end.lineNumber - 1
        : end.lineNumber;
    range = model
      .getFullModelRange()
      .setStartPosition(start.lineNumber, 1)
      .setEndPosition(endLineNumber, model.getLineMaxColumn(endLineNumber));
  }
  const original = model.getValueInRange(range);
  try {
    const transformed = transform(original);
    editor.pushUndoStop();
    const applied = editor.executeEdits("tools", [
      { range, text: transformed },
    ]);
    if (!applied) {
      toast.error("This file is read-only.");
      return;
    }
    editor.pushUndoStop();
    toast.success(successMessage);
  } catch {
    toast.error(errorMessage);
  }
}

function getActiveEditorSelectionOrDocument(
  editor: MonacoEditorNS.IStandaloneCodeEditor,
): string | null {
  const model = editor.getModel();
  if (!model) return null;
  const selection = editor.getSelection();
  const hasSelection = Boolean(selection && !selection.isEmpty());
  return hasSelection && selection
    ? model.getValueInRange(selection)
    : model.getValue();
}

async function hashActiveEditor(
  editor: MonacoEditorNS.IStandaloneCodeEditor,
  algorithm: HashAlgorithm,
): Promise<void> {
  const text = getActiveEditorSelectionOrDocument(editor);
  if (text === null) {
    toast.error("Open a file first to hash its content.");
    return;
  }
  const hex = await computeHash(algorithm, text);
  await navigator.clipboard.writeText(hex);
  toast.success(`${algorithm} copied to clipboard: ${hex}`);
}

function reportTextStats(editor: MonacoEditorNS.IStandaloneCodeEditor): void {
  const text = getActiveEditorSelectionOrDocument(editor);
  if (text === null) {
    toast.error("Open a file first to count its content.");
    return;
  }
  const { characters, charactersNoSpaces, words, lines, readingTimeSecs } =
    computeTextStats(text);
  const mins = Math.floor(readingTimeSecs / 60);
  const secs = readingTimeSecs % 60;
  const readTime =
    mins > 0 ? `~${mins}m ${secs}s read` : `~${secs}s read`;
  toast.success(
    `${words} words, ${characters} chars (${charactersNoSpaces} w/o spaces), ${lines} lines. ${readTime}`,
  );
}

function saveSelectionAsSnippet(editor: MonacoEditorNS.IStandaloneCodeEditor): void {
  const selection = editor.getSelection();
  const text = selection && editor.getModel()?.getValueInRange(selection);
  if (!text?.trim()) {
    toast.info("Select the text you want to save as a snippet first.");
    return;
  }
  const { tabs, activeTabId } = useTabsStore.getState();
  const fileId = tabs.find((t) => t.id === activeTabId)?.fileId;
  const name = (fileId && useWorkspaceStore.getState().nodes[fileId]?.name) || "";
  useSnippetsStore.getState().openSave(text, extensionOf(name));
}

function insertAtCursorOrSelection(
  editor: MonacoEditorNS.IStandaloneCodeEditor,
  text: string,
  successMessage: string,
): void {
  const selection = editor.getSelection();
  if (!selection) return;
  editor.pushUndoStop();
  const applied = editor.executeEdits("tools", [{ range: selection, text }]);
  if (!applied) {
    toast.error("This file is read-only.");
    return;
  }
  editor.pushUndoStop();
  toast.success(successMessage);
}

export function useMonacoTextToolActions({
  registerGlobalActions,
  editorRef,
}: UseMonacoTextToolActionsParams): void {
  useRegisterAction(
    "tools.base64Encode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          base64Encode,
          "Base64-encoded.",
          "Couldn't Base64-encode this content.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.base64Decode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          base64Decode,
          "Base64-decoded.",
          "Couldn't Base64-decode — is this valid Base64?",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.urlEncode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          urlEncode,
          "URL-encoded.",
          "Couldn't URL-encode this content.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.urlDecode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          urlDecode,
          "URL-decoded.",
          "Couldn't URL-decode — is this a valid encoded string?",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.upper",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.upper,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.lower",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.lower,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.title",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.title,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.sentence",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.sentence,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.camel",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.camel,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.pascal",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.pascal,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.snake",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.snake,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.kebab",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.kebab,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.case.constant",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          caseConverters.constant,
          "Case converted.",
          "Couldn't convert case.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.hash.SHA-1",
    () => {
      if (registerGlobalActions && editorRef.current)
        void hashActiveEditor(editorRef.current, "SHA-1");
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.hash.SHA-256",
    () => {
      if (registerGlobalActions && editorRef.current)
        void hashActiveEditor(editorRef.current, "SHA-256");
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.hash.SHA-384",
    () => {
      if (registerGlobalActions && editorRef.current)
        void hashActiveEditor(editorRef.current, "SHA-384");
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.hash.SHA-512",
    () => {
      if (registerGlobalActions && editorRef.current)
        void hashActiveEditor(editorRef.current, "SHA-512");
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.json.format",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          formatJson,
          "JSON formatted.",
          "Invalid JSON — couldn't format.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.json.minify",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          minifyJson,
          "JSON minified.",
          "Invalid JSON — couldn't minify.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.lines.sortAsc",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          sortLinesAscending,
          "Lines sorted (A-Z).",
          "Couldn't sort lines.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.lines.sortDesc",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          sortLinesDescending,
          "Lines sorted (Z-A).",
          "Couldn't sort lines.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.lines.dedupe",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          removeDuplicateLines,
          "Duplicate lines removed.",
          "Couldn't de-duplicate lines.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.whitespace.trimTrailing",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          trimTrailingWhitespace,
          "Trailing whitespace trimmed.",
          "Couldn't trim whitespace.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.whitespace.collapseBlankLines",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          collapseBlankLines,
          "Blank lines collapsed.",
          "Couldn't collapse blank lines.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.whitespace.tabsToSpaces",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          tabsToSpaces,
          "Tabs converted to spaces.",
          "Couldn't convert tabs.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.whitespace.spacesToTabs",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          spacesToTabs,
          "Spaces converted to tabs.",
          "Couldn't convert spaces.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.snippets.save",
    () => {
      if (registerGlobalActions && editorRef.current)
        saveSelectionAsSnippet(editorRef.current);
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.textStats",
    () => {
      if (registerGlobalActions && editorRef.current)
        reportTextStats(editorRef.current);
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.generateUuid",
    () => {
      if (registerGlobalActions && editorRef.current)
        insertAtCursorOrSelection(
          editorRef.current,
          generateUuid(),
          "UUID inserted.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.timestamp.unixToIso",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          unixToIsoDate,
          "Converted to ISO date.",
          "Couldn't convert — select a valid Unix timestamp.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.timestamp.isoToUnix",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          isoDateToUnix,
          "Converted to Unix timestamp.",
          "Couldn't convert — select a valid date string.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.jwtDecode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          decodeJwt,
          "JWT decoded.",
          "Couldn't decode — select a valid JWT (header.payload.signature).",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.html.encode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          htmlEncode,
          "HTML-encoded.",
          "Couldn't HTML-encode this content.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.html.decode",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          htmlDecode,
          "HTML-decoded.",
          "Couldn't HTML-decode this content.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.escapeString.escape",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          escapeJsonString,
          "String escaped.",
          "Couldn't escape this content.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.escapeString.unescape",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          unescapeJsonString,
          "String unescaped.",
          "Couldn't unescape — is this validly-escaped text?",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.base.decToHex",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          decimalToHex,
          "Converted to hex.",
          "Couldn't convert — not a valid decimal number.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.base.hexToDec",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          hexToDecimal,
          "Converted to decimal.",
          "Couldn't convert — not a valid hex number.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.base.decToBin",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          decimalToBinary,
          "Converted to binary.",
          "Couldn't convert — not a valid decimal number.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.base.binToDec",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          binaryToDecimal,
          "Converted to decimal.",
          "Couldn't convert — not a valid binary number.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.color.hexToRgb",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          hexToRgb,
          "Converted to RGB.",
          "Couldn't convert — not a valid hex color.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.color.rgbToHex",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          rgbToHex,
          "Converted to hex.",
          "Couldn't convert — not a valid rgb() color.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.slugify",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          slugify,
          "Slugified.",
          "Couldn't slugify this content.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.lines.reverse",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          reverseLines,
          "Lines reversed.",
          "Couldn't reverse lines.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.lines.shuffle",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          shuffleLines,
          "Lines shuffled.",
          "Couldn't shuffle lines.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.lines.addNumbers",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          addLineNumbers,
          "Line numbers added.",
          "Couldn't add line numbers.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.lines.removeNumbers",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          removeLineNumbers,
          "Line numbers removed.",
          "Couldn't remove line numbers.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.lines.join",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          joinLines,
          "Lines joined.",
          "Couldn't join lines.",
          { expandSelectionToFullLines: true },
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.rot13",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          rot13,
          "ROT13 applied.",
          "Couldn't apply ROT13.",
        );
    },
    [registerGlobalActions],
  );

  useRegisterAction(
    "tools.color.hexToHsl",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          hexToHsl,
          "Converted to HSL.",
          "Couldn't convert — not a valid hex color.",
        );
    },
    [registerGlobalActions],
  );
  useRegisterAction(
    "tools.color.hslToHex",
    () => {
      if (registerGlobalActions && editorRef.current)
        transformActiveEditor(
          editorRef.current,
          hslToHex,
          "Converted to hex.",
          "Couldn't convert — not a valid hsl() color.",
        );
    },
    [registerGlobalActions],
  );
}
