import type { Environment } from "@/services/runbooks/environments";
import type { TicketRule } from "@/services/tickets/ticketLinks";

export type CursorStyle =
  | "line"
  | "block"
  | "underline"
  | "line-thin"
  | "block-outline"
  | "underline-thin";

export type AutoSaveMode = "off" | "2s" | "5s" | "10s" | "manual";

export type EncodingName =
  | "UTF-8"
  | "UTF-8 BOM"
  | "UTF-16 LE"
  | "UTF-16 BE"
  | "ASCII"
  | "ISO-8859-1";

export interface UserTemplate {
  id: string;
  name: string;
  /** File extension for notes made from it, e.g. "md" or "txt". */
  extension: string;
  content: string;
}

export interface EditorSettings {
  fontFamily: string;
  fontSize: number;
  tabWidth: number;
  insertSpaces: boolean;
  wordWrap: boolean;
  autoSave: AutoSaveMode;
  showLineNumbers: boolean;
  showMinimap: boolean;
  cursorStyle: CursorStyle;
  defaultEncoding: EncodingName;
  defaultLanguage: string;
  restoreSession: boolean;
  renderWhitespace: boolean;
  autoClosingBrackets: boolean;
  zoomLevel: number;
  /** Auto-correct voice typing (grammar, fillers, spoken punctuation). */
  dictationAutoCorrect: boolean;
  /** The user agreed that AI actions send text to Google Gemini. */
  aiAllowed: boolean;
  /** Offer matching actions after a paste. */
  smartPaste: boolean;
  /** Ctrl+D and Ctrl+L select, as in VS Code, instead of duplicating and deleting a line. */
  vsCodeKeys: boolean;
  /** Underline misspelled words in plain-text and Markdown notes. */
  spellCheck: boolean;
  /** Words added to the personal spell-check dictionary. */
  spellCheckWords: string[];
  userTemplates: UserTemplate[];
  /** Turn names such as ABC-123 into links. */
  ticketRules: TicketRule[];
  /** "host = web1" lines for each environment, used to fill {{host}} in runbooks and snippets. */
  runbookValues: Record<Environment, string>;
}
