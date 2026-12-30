import type { Monaco } from "@monaco-editor/react";
import type { editor as MonacoEditorNS, Uri } from "monaco-editor";
import { findNoteLinks, findTags } from "@/services/noteLinks/noteLinkText";
import { openNoteLink, showTag } from "@/services/noteLinks/noteLinks";
import { findTickets } from "@/services/tickets/ticketLinks";
import { useSettingsStore } from "@/store/settingsStore";
import { useTabsStore } from "@/store/tabsStore";
import { registerMonacoThemes } from "./themes";

let linksRegistered = false;

const NOTE_SCHEME = "nextnotepad-note";
const TAG_SCHEME = "nextnotepad-tag";

/** Ctrl+click opens tickets, [[notes]] and #tags, the way it already does for web addresses. */
function registerNoteLinks(monaco: Monaco): void {
  if (linksRegistered) return;
  linksRegistered = true;
  // Only Markdown: "[[" and "#" mean something else in code.
  monaco.languages.registerLinkProvider("markdown", {
    provideLinks: (model: MonacoEditorNS.ITextModel) => ({
      links: model.getLinesContent().flatMap((line, i) =>
        [
          ...findNoteLinks(line).map((match) => ({ ...match, scheme: NOTE_SCHEME })),
          ...findTags(line).map((match) => ({ ...match, scheme: TAG_SCHEME })),
        ].map(({ start, end, target, scheme }) => ({
          range: { startLineNumber: i + 1, endLineNumber: i + 1, startColumn: start + 1, endColumn: end + 1 },
          url: monaco.Uri.from({ scheme, path: `/${target}` }),
        })),
      ),
    }),
  });
  monaco.editor.registerLinkOpener({
    open: (uri: Uri) => {
      const target = uri.path.replace(/^\//, "");
      if (uri.scheme === TAG_SCHEME) showTag(target);
      else if (uri.scheme === NOTE_SCHEME) {
        const { tabs, activeTabId } = useTabsStore.getState();
        void openNoteLink(target, tabs.find((tab) => tab.id === activeTabId)?.fileId ?? null);
      } else return false;
      return true;
    },
  });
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
  registerNoteLinks(monaco);
}
