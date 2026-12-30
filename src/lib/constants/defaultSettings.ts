import type { EditorSettings } from "@/types/settings";

export const DEFAULT_SETTINGS: EditorSettings = {
  fontFamily:
    "'JetBrains Mono', var(--font-mono), 'Fira Code', 'Cascadia Code', Consolas, monospace",
  fontSize: 15,
  tabWidth: 4,
  insertSpaces: true,
  wordWrap: false,
  autoSave: "5s",
  showLineNumbers: true,
  showMinimap: false,
  cursorStyle: "line",
  defaultEncoding: "UTF-8",
  defaultLanguage: "plaintext",
  restoreSession: true,
  renderWhitespace: false,
  autoClosingBrackets: true,
  zoomLevel: 0,
  dictationAutoCorrect: true,
  aiAllowed: false,
  smartPaste: true,
  vsCodeKeys: false,
  spellCheck: false,
  spellCheckWords: [],
  userTemplates: [],
  ticketRules: [],
  runbookValues: { dev: "", staging: "", production: "" },
};

export const AUTO_SAVE_INTERVALS_MS: Record<string, number> = {
  "2s": 2000,
  "5s": 5000,
  "10s": 10000,
};
