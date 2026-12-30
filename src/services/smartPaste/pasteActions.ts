import { shortLinkLabel } from "@/services/tickets/ticketLinks";
import type { PasteKind } from "./detect";

export const PASTE_LABELS: Record<PasteKind, string> = {
  link: "a ticket or pull request",
  json: "JSON",
  jwt: "a JWT",
  curl: "a cURL command",
  timestamp: "a Unix timestamp",
  base64: "Base64 text",
  cron: "a cron schedule",
  sql: "SQL",
};

export interface PasteAction {
  label: string;
  /** Returns new text for the paste, or nothing when it only opens a tool. */
  run: (text: string) => Promise<string | void>;
}

async function openTool(toolId: string, inputs: Record<string, string>): Promise<void> {
  const [{ keepState }, { useDevToolsStore }] = await Promise.all([
    import("@/components/devTools/useKeptState"),
    import("@/store/devToolsStore"),
  ]);
  for (const [key, value] of Object.entries(inputs)) keepState(key, value);
  useDevToolsStore.getState().openHub(toolId);
}

interface PasteContext {
  indent: number | "\t";
  /** The paste is the whole note, and the note can show a tree. */
  canShowTree: boolean;
}

/** What can be done with a paste. Converters load on first use, not with the editor. */
export function pasteActionsFor(kind: PasteKind, { indent, canShowTree }: PasteContext): PasteAction[] {
  switch (kind) {
    case "link":
      return [
        {
          label: "Shorten link",
          run: async (text) => {
            const url = text.trim();
            return `[${shortLinkLabel(url)}](${url})`;
          },
        },
      ];
    case "json":
      return [
        {
          label: "Format",
          run: async (text) => (await import("@/services/devTools/jsonTools")).formatJsonWithIndent(text, indent),
        },
        { label: "To TypeScript", run: (text) => openTool("json-codegen", { "json-codegen.input": text, "json-codegen.action": "TypeScript Interfaces" }) },
        canShowTree
          ? {
              label: "Tree view",
              run: async () => (await import("@/store/uiStore")).useUIStore.getState().setTreeViewVisible(true),
            }
          : {
              label: "Minify",
              run: async (text) => (await import("@/services/devTools/jsonTools")).minifyJsonText(text),
            },
      ];
    case "jwt":
      return [{ label: "Decode", run: (text) => openTool("jwt-decoder", { "jwt.token": text, "jwt.mode": "decode" }) }];
    case "curl":
      return [
        {
          label: "Convert to code",
          run: (text) => openTool("curl-converter", { "curl.curlInput": text.replace(/^\$\s+/, "") }),
        },
      ];
    case "timestamp":
      return [
        {
          label: "To date",
          run: async (text) => (await import("@/services/textTools/textTools")).unixToIsoDate(text),
        },
        { label: "Show all formats", run: (text) => openTool("timestamp-converter", { "timestamp.input": text }) },
      ];
    case "base64":
      return [
        {
          label: "Decode",
          run: async (text) => (await import("@/services/textTools/textTools")).base64Decode(text),
        },
      ];
    case "cron":
      return [{ label: "Explain", run: (text) => openTool("cron-helper", { "cron.expr": text }) }];
    case "sql":
      return [
        {
          label: "Format",
          run: async (text) => (await import("@/services/devTools/jsonTools")).formatSqlText(text),
        },
      ];
  }
}

/** File ending for a note made from a paste. */
export const PASTE_EXTENSIONS: Partial<Record<PasteKind, string>> = { json: "json", sql: "sql", curl: "sh" };
