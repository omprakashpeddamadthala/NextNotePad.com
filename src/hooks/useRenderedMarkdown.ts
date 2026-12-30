import { useMemo } from "react";
import { renderMarkdown } from "@/lib/markdown/renderMarkdown";
import { parseValues } from "@/services/runbooks/environments";
import { fillFields, snippetFields } from "@/services/snippets/snippetText";
import { useRunbookStore } from "@/store/runbookStore";
import { useSettingsStore } from "@/store/settingsStore";

/** The HTML of a note, with tickets linked and {{fields}} filled for the chosen environment. */
export function useRenderedMarkdown(content: string | null) {
  const ticketRules = useSettingsStore((s) => s.settings.ticketRules);
  const runbookValues = useSettingsStore((s) => s.settings.runbookValues);
  const environment = useRunbookStore((s) => s.environment);

  return useMemo(() => {
    const source = content ?? "";
    const fields = snippetFields(source);
    const values = environment ? parseValues(runbookValues[environment]) : {};
    return {
      html: renderMarkdown(fillFields(source, values), { ticketRules, copyButtons: true, noteLinks: true }),
      fields,
      missing: environment ? fields.filter((field) => !values[field]) : [],
    };
  }, [content, ticketRules, runbookValues, environment]);
}
