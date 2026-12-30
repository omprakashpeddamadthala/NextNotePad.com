import type { Monaco } from "@monaco-editor/react";
import type { editor as MonacoEditorNS } from "monaco-editor";
import { findTickets } from "@/services/tickets/ticketLinks";
import { useSettingsStore } from "@/store/settingsStore";
import { registerMonacoThemes } from "./themes";

let linksRegistered = false;

/** Ctrl+click opens a ticket, the way it already does for web addresses. */
function registerTicketLinks(monaco: Monaco): void {
  if (linksRegistered) return;
  linksRegistered = true;
  monaco.languages.registerLinkProvider("*", {
    provideLinks: (model: MonacoEditorNS.ITextModel) => {
      const { ticketRules } = useSettingsStore.getState().settings;
      if (ticketRules.length === 0) return { links: [] };
      const links = model.getLinesContent().flatMap((line, i) =>
        findTickets(line, ticketRules).map(({ start, end, url }) => ({
          range: { startLineNumber: i + 1, endLineNumber: i + 1, startColumn: start + 1, endColumn: end + 1 },
          url,
        })),
      );
      return { links };
    },
  });
}

export function handleMonacoBeforeMount(monaco: Monaco): void {
  registerMonacoThemes(monaco);
  registerTicketLinks(monaco);
}
