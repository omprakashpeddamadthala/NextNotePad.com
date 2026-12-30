import {
  Braces,
  CalendarDays,
  ClipboardCopy,
  FolderCog,
  Laptop,
  Mic,
  ListTodo,
  Palette,
  Trash2,
  Download,
  Upload,
  Info,
  Binary,
  Link2,
  CaseSensitive,
  Hash,
  FileDiff,
  Sparkles,
  FileJson,
  ArrowDownAZ,
  ArrowUpZA,
  ListMinus,
  Eraser,
  Rows3,
  IndentIncrease,
  IndentDecrease,
  BarChart3,
  Fingerprint,
  Clock,
  KeyRound,
  Code2,
  Quote,
  Calculator,
  SquareSlash,
  FileCode,
  Wand2,
  Shuffle,
  ListOrdered,
  WrapText,
  RotateCcw,
  Shield,
  Lock,
  FileDown,
  Printer,
  LayoutTemplate,
  FileClock,
  Coffee,
  Heart,
  Send,
  Target,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { rank, type Ranked } from "@/services/search/rank";
import { toast } from "sonner";
import { useDialogStore } from "@/store/dialogStore";
import { useDevToolsStore } from "@/store/devToolsStore";
import { keepState } from "@/components/devTools/useKeptState";
import { DEV_TOOLS } from "@/services/devTools/registry";
import { useSettingsStore } from "@/store/settingsStore";
import { useLockStore } from "@/store/lockStore";
import { SHORTCUTS, shortcutKeys } from "@/lib/constants/shortcuts";
import { SUPPORT_LINKS } from "@/lib/constants/branding";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { THEME_ORDER } from "@/lib/constants/themes";
import { THEME_MODULES } from "@/lib/monaco/themes";
import { canEditDiskFiles, pickDiskFiles, pickDiskFolder } from "@/services/disk/diskFiles";
import { emptyTrash } from "@/services/fileOperations";
import { copyStandupSummary, openTodayDailyNote } from "@/services/dailyNotes";
import { toggleDictation } from "@/services/dictation/dictationController";
import { openGoalsCalendarView } from "@/services/goals/goalNotesService";
import {
  CASE_CONVERTER_OPTIONS,
  HASH_ALGORITHMS,
} from "@/services/textTools/textTools";

export interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  icon?: LucideIcon;
  /** Extra words that find this command, such as "epoch" for the timestamp tool. */
  keywords?: string[];
  run: () => void;
}

const CATEGORY_ORDER = ["File", "Edit", "Search", "View", "Window", "Tools", "Theme", "Settings", "Help", "Developer"];

function groupByCategory(commands: PaletteCommand[]): [string, PaletteCommand[]][] {
  const groups = new Map<string, PaletteCommand[]>();
  for (const cmd of commands) {
    const bucket = groups.get(cmd.category);
    if (bucket) bucket.push(cmd);
    else groups.set(cmd.category, [cmd]);
  }
  return [...groups.entries()].sort(([a], [b]) => {
    const ai = CATEGORY_ORDER.indexOf(a);
    const bi = CATEGORY_ORDER.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

function buildCommands(): PaletteCommand[] {
  const shortcutCommands: PaletteCommand[] = SHORTCUTS.map((s) => ({
    id: s.action,
    label: s.label,
    category: s.category,
    shortcut: shortcutKeys(s.action),
    run: () => runAction(s.action),
  }));

  const extraCommands: PaletteCommand[] = [
    {
      id: "support-developer",
      label: "Support Developer (Buy Me a Coffee)",
      category: "Help",
      icon: Heart,
      run: () => useDialogStore.getState().openDialog("support"),
    },
    {
      id: "buy-me-a-coffee",
      label: "Buy Me a Coffee",
      category: "Help",
      icon: Coffee,
      run: () =>
        window.open(
          SUPPORT_LINKS.buyMeACoffeeUrl,
          "_blank",
          "noopener,noreferrer",
        ),
    },
    {
      id: "contact-developer-telegram",
      label: `Contact Developer (${SUPPORT_LINKS.telegramHandle} on Telegram)`,
      category: "Help",
      icon: Send,
      run: () => window.open(SUPPORT_LINKS.telegramUrl, "_blank", "noopener,noreferrer"),
    },
    {
      id: "lock-application",
      label: "Lock Application",
      category: "Settings",
      icon: Lock,
      shortcut: "Ctrl+Alt+L",
      run: () => {
        const lockStore = useLockStore.getState();
        if (lockStore.enabled) {
          void lockStore.lock();
        } else {
          useDialogStore.getState().openDialog("settings");
        }
      },
    },
    {
      id: "file.goalsCalendar",
      label: "Calendar & Goal Notes…",
      category: "File",
      icon: Target,
      run: () => openGoalsCalendarView(),
    },
    {
      id: "file.newFromTemplate",
      label: "New from Template…",
      category: "File",
      icon: LayoutTemplate,
      run: () => useDialogStore.getState().openDialog("templates"),
    },
    {
      id: "open-tasks",
      label: "Open Tasks from All Notes",
      category: "File",
      icon: ListTodo,
      run: () => openGoalsCalendarView({ tasks: true }),
    },
    ...(canEditDiskFiles()
      ? [
          {
            id: "disk-file",
            label: "Edit File on This Computer…",
            keywords: ["open local file", "disk"],
            category: "File",
            icon: Laptop,
            run: () => void pickDiskFiles(),
          },
          {
            id: "disk-folder",
            label: "Edit Folder on This Computer…",
            keywords: ["open local folder", "disk", "project"],
            category: "File",
            icon: FolderCog,
            run: () => void pickDiskFolder(),
          },
        ]
      : []),
    {
      id: "daily-note",
      label: "Today's Daily Note",
      keywords: ["daily log", "journal"],
      category: "File",
      icon: CalendarDays,
      run: () => void openTodayDailyNote().catch(() => toast.error("Couldn't open today's daily note.")),
    },
    {
      id: "workspace-stats",
      label: "Workspace Statistics",
      category: "View",
      icon: BarChart3,
      run: () => useDialogStore.getState().openDialog("workspaceStats"),
    },
    {
      id: "runbook-values",
      label: "Runbook Values (dev, staging, production)",
      keywords: ["environment", "variables"],
      category: "Tools",
      icon: Braces,
      run: () => useDialogStore.getState().openDialog("runbookValues"),
    },
    {
      id: "voice-typing",
      label: "Voice Typing",
      keywords: ["dictation", "microphone"],
      category: "Tools",
      icon: Mic,
      run: () => toggleDictation(),
    },
    {
      id: "copy-standup",
      label: "Copy Standup Summary",
      category: "File",
      icon: ClipboardCopy,
      run: () => void copyStandupSummary(),
    },
    {
      id: "file.versionHistory",
      label: "Version History…",
      category: "File",
      icon: FileClock,
      run: () => runAction("file.versionHistory"),
    },
    {
      id: "file.download",
      label: "Download Note",
      category: "File",
      icon: FileDown,
      run: () => runAction("file.download"),
    },
    {
      id: "file.print",
      label: "Print Note…",
      category: "File",
      icon: Printer,
      run: () => runAction("file.print"),
    },
    {
      id: "empty-trash",
      label: "Empty Recycle Bin",
      category: "File",
      icon: Trash2,
      run: () => void emptyTrash(),
    },
    {
      id: "export-workspace",
      label: "Export Workspace (.zip)",
      category: "File",
      icon: Download,
      run: () => useDialogStore.getState().openDialog("exportImport"),
    },
    {
      id: "import-workspace",
      label: "Import Workspace…",
      category: "File",
      icon: Upload,
      run: () => useDialogStore.getState().openDialog("exportImport"),
    },
    {
      id: "about",
      label: "About NextNotePad.com",
      category: "Help",
      icon: Info,
      run: () => useDialogStore.getState().openDialog("about"),
    },
    {
      id: "tools-base64-encode",
      label: "Tools: Base64 Encode",
      category: "Tools",
      icon: Binary,
      run: () => runAction("tools.base64Encode"),
    },
    {
      id: "tools-base64-decode",
      label: "Tools: Base64 Decode",
      category: "Tools",
      icon: Binary,
      run: () => runAction("tools.base64Decode"),
    },
    {
      id: "tools-url-encode",
      label: "Tools: URL Encode",
      category: "Tools",
      icon: Link2,
      run: () => runAction("tools.urlEncode"),
    },
    {
      id: "tools-url-decode",
      label: "Tools: URL Decode",
      category: "Tools",
      icon: Link2,
      run: () => runAction("tools.urlDecode"),
    },
    ...CASE_CONVERTER_OPTIONS.map((c) => ({
      id: `tools-case-${c.id}`,
      label: `Tools: Case — ${c.label}`,
      category: "Tools",
      icon: CaseSensitive,
      run: () => runAction(`tools.case.${c.id}`),
    })),
    ...HASH_ALGORITHMS.map((algo) => ({
      id: `tools-hash-${algo}`,
      label: `Tools: Hash — ${algo}`,
      category: "Tools",
      icon: Hash,
      run: () => runAction(`tools.hash.${algo}`),
    })),
    {
      id: "tools-diff-checker",
      label: "Tools: Diff Checker",
      category: "Tools",
      icon: FileDiff,
      run: () => runAction("tools.diffChecker"),
    },
    {
      id: "tools-ai-fix-grammar",
      label: "Tools: Fix Grammar & Spelling (AI)",
      category: "Tools",
      icon: Sparkles,
      run: () => runAction("tools.ai.fixGrammar"),
    },
    {
      id: "tools-ai-generate-md-syntax",
      label: "Tools: Generate MD Syntax (AI)",
      category: "Tools",
      icon: FileCode,
      run: () => runAction("tools.ai.generateMdSyntax"),
    },
    {
      id: "tools-ai-generate-prompt",
      label: "Tools: Generate Prompt (AI)",
      category: "Tools",
      icon: Wand2,
      run: () => runAction("tools.ai.generatePrompt"),
    },
    {
      id: "tools-json-format",
      label: "Tools: Format JSON",
      category: "Tools",
      icon: FileJson,
      run: () => runAction("tools.json.format"),
    },
    {
      id: "tools-json-minify",
      label: "Tools: Minify JSON",
      category: "Tools",
      icon: FileJson,
      run: () => runAction("tools.json.minify"),
    },
    {
      id: "tools-lines-sort-asc",
      label: "Tools: Sort Lines Ascending (A-Z)",
      category: "Tools",
      icon: ArrowDownAZ,
      run: () => runAction("tools.lines.sortAsc"),
    },
    {
      id: "tools-lines-sort-desc",
      label: "Tools: Sort Lines Descending (Z-A)",
      category: "Tools",
      icon: ArrowUpZA,
      run: () => runAction("tools.lines.sortDesc"),
    },
    {
      id: "tools-lines-dedupe",
      label: "Tools: Remove Duplicate Lines",
      category: "Tools",
      icon: ListMinus,
      run: () => runAction("tools.lines.dedupe"),
    },
    {
      id: "tools-whitespace-trim-trailing",
      label: "Tools: Trim Trailing Whitespace",
      category: "Tools",
      icon: Eraser,
      run: () => runAction("tools.whitespace.trimTrailing"),
    },
    {
      id: "tools-whitespace-collapse-blank-lines",
      label: "Tools: Collapse Blank Lines",
      category: "Tools",
      icon: Rows3,
      run: () => runAction("tools.whitespace.collapseBlankLines"),
    },
    {
      id: "tools-whitespace-tabs-to-spaces",
      label: "Tools: Tabs to Spaces",
      category: "Tools",
      icon: IndentIncrease,
      run: () => runAction("tools.whitespace.tabsToSpaces"),
    },
    {
      id: "tools-whitespace-spaces-to-tabs",
      label: "Tools: Spaces to Tabs",
      category: "Tools",
      icon: IndentDecrease,
      run: () => runAction("tools.whitespace.spacesToTabs"),
    },
    {
      id: "tools-insert-snippet",
      label: "Insert Snippet…",
      category: "Tools",
      icon: Braces,
      run: () => runAction("tools.snippets.insert"),
    },
    {
      id: "tools-save-snippet",
      label: "Save Selection as Snippet…",
      category: "Tools",
      icon: Braces,
      run: () => runAction("tools.snippets.save"),
    },
    {
      id: "tools-text-stats",
      label: "Tools: Word / Character Count",
      category: "Tools",
      icon: BarChart3,
      run: () => runAction("tools.textStats"),
    },
    {
      id: "tools-generate-uuid",
      label: "Tools: Generate UUID",
      category: "Tools",
      icon: Fingerprint,
      run: () => runAction("tools.generateUuid"),
    },
    {
      id: "tools-timestamp-unix-to-iso",
      label: "Tools: Unix Timestamp to ISO Date",
      category: "Tools",
      icon: Clock,
      run: () => runAction("tools.timestamp.unixToIso"),
    },
    {
      id: "tools-timestamp-iso-to-unix",
      label: "Tools: ISO Date to Unix Timestamp",
      category: "Tools",
      icon: Clock,
      run: () => runAction("tools.timestamp.isoToUnix"),
    },
    {
      id: "tools-jwt-decode",
      label: "Tools: Decode JWT",
      category: "Tools",
      icon: KeyRound,
      run: () => runAction("tools.jwtDecode"),
    },
    {
      id: "tools-html-encode",
      label: "Tools: HTML Encode",
      category: "Tools",
      icon: Code2,
      run: () => runAction("tools.html.encode"),
    },
    {
      id: "tools-html-decode",
      label: "Tools: HTML Decode",
      category: "Tools",
      icon: Code2,
      run: () => runAction("tools.html.decode"),
    },
    {
      id: "tools-escape-string",
      label: "Tools: Escape String (for JSON)",
      category: "Tools",
      icon: Quote,
      run: () => runAction("tools.escapeString.escape"),
    },
    {
      id: "tools-unescape-string",
      label: "Tools: Unescape String (from JSON)",
      category: "Tools",
      icon: Quote,
      run: () => runAction("tools.escapeString.unescape"),
    },
    {
      id: "tools-base-dec-to-hex",
      label: "Tools: Decimal to Hex",
      category: "Tools",
      icon: Calculator,
      run: () => runAction("tools.base.decToHex"),
    },
    {
      id: "tools-base-hex-to-dec",
      label: "Tools: Hex to Decimal",
      category: "Tools",
      icon: Calculator,
      run: () => runAction("tools.base.hexToDec"),
    },
    {
      id: "tools-base-dec-to-bin",
      label: "Tools: Decimal to Binary",
      category: "Tools",
      icon: Calculator,
      run: () => runAction("tools.base.decToBin"),
    },
    {
      id: "tools-base-bin-to-dec",
      label: "Tools: Binary to Decimal",
      category: "Tools",
      icon: Calculator,
      run: () => runAction("tools.base.binToDec"),
    },
    {
      id: "tools-color-hex-to-rgb",
      label: "Tools: Hex to RGB",
      category: "Tools",
      icon: Palette,
      run: () => runAction("tools.color.hexToRgb"),
    },
    {
      id: "tools-color-rgb-to-hex",
      label: "Tools: RGB to Hex",
      category: "Tools",
      icon: Palette,
      run: () => runAction("tools.color.rgbToHex"),
    },
    {
      id: "tools-slugify",
      label: "Tools: Slugify",
      category: "Tools",
      icon: SquareSlash,
      run: () => runAction("tools.slugify"),
    },
    {
      id: "tools-lines-reverse",
      label: "Tools: Reverse Lines",
      category: "Tools",
      icon: RotateCcw,
      run: () => runAction("tools.lines.reverse"),
    },
    {
      id: "tools-lines-shuffle",
      label: "Tools: Shuffle Lines",
      category: "Tools",
      icon: Shuffle,
      run: () => runAction("tools.lines.shuffle"),
    },
    {
      id: "tools-lines-add-numbers",
      label: "Tools: Add Line Numbers",
      category: "Tools",
      icon: ListOrdered,
      run: () => runAction("tools.lines.addNumbers"),
    },
    {
      id: "tools-lines-remove-numbers",
      label: "Tools: Remove Line Numbers",
      category: "Tools",
      icon: ListOrdered,
      run: () => runAction("tools.lines.removeNumbers"),
    },
    {
      id: "tools-lines-join",
      label: "Tools: Join Lines",
      category: "Tools",
      icon: WrapText,
      run: () => runAction("tools.lines.join"),
    },
    {
      id: "tools-rot13",
      label: "Tools: ROT13",
      category: "Tools",
      icon: Shield,
      run: () => runAction("tools.rot13"),
    },
    {
      id: "tools-color-hex-to-hsl",
      label: "Tools: Hex to HSL",
      category: "Tools",
      icon: Palette,
      run: () => runAction("tools.color.hexToHsl"),
    },
    {
      id: "tools-color-hsl-to-hex",
      label: "Tools: HSL to Hex",
      category: "Tools",
      icon: Palette,
      run: () => runAction("tools.color.hslToHex"),
    },
    ...THEME_ORDER.map((id) => ({
      id: `theme-${id}`,
      label: `Theme: ${THEME_MODULES[id].label}`,
      category: "Theme",
      icon: Palette,
      run: () => useSettingsStore.getState().setTheme(id),
    })),
    {
      id: "devtools-hub",
      label: `Open Developer Tools Hub (${DEV_TOOLS.length} Tools)`,
      category: "Developer",
      icon: Wrench,
      run: () => useDevToolsStore.getState().openHub(null),
    },
    ...DEV_TOOLS.flatMap((tool): PaletteCommand[] => {
      const command = { category: "Developer", icon: Wrench };
      const open = () => useDevToolsStore.getState().openHub(tool.id);
      if (!tool.modes) {
        return [{ ...command, id: `devtool-${tool.id}`, label: `Dev Tool: ${tool.title}`, keywords: tool.keywords, run: open }];
      }
      return tool.modes.map((mode) => ({
        ...command,
        id: `devtool-${tool.id}-${mode.label}`,
        label: `Dev Tool: ${tool.title} — ${mode.label}`,
        keywords: mode.keywords,
        run: () => {
          keepState(`${tool.id}.action`, mode.transforms[0].label);
          open();
        },
      }));
    }),
  ];

  return [...shortcutCommands, ...extraCommands];
}

export const PALETTE_COMMAND_GROUPS: [string, PaletteCommand[]][] = groupByCategory(buildCommands());

const ALL_COMMANDS = PALETTE_COMMAND_GROUPS.flatMap(([, commands]) => commands);

/** Matching commands, best first. */
export function searchCommands(query: string): Ranked<PaletteCommand>[] {
  return rank(ALL_COMMANDS, query, (cmd) => [cmd.label, [cmd.category, ...(cmd.keywords ?? [])]]);
}
