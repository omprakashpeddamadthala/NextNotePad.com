import { formatJsonWithIndent, minifyJsonText, sortJsonKeys, validateJson } from "./jsonTools";
import type { DevToolDef } from "./registry";

/** On its own so the JSON formatter page doesn't load the other tools. */
export const JSON_FORMATTER_TOOL: DevToolDef = {
  id: "json-formatter",
  title: "JSON Formatter & Validator",
  description: "Beautify, minify, validate syntax with line/column, or sort keys.",
  category: "json-data",
  badge: "JSON",
  keywords: ["json", "format", "beautify", "minify", "validate", "lint"],
  kind: "transform",
  featured: true,
  sampleInput: '{"z":1,"a":{"name":"NextNotePad","tags":["fast","local"]}}',
  transforms: [
    { label: "Format (2 spaces)", run: (s) => formatJsonWithIndent(s, 2) },
    { label: "Format (4 spaces)", run: (s) => formatJsonWithIndent(s, 4) },
    { label: "Minify", run: minifyJsonText },
    { label: "Sort Keys", run: sortJsonKeys },
    { label: "Validate", run: validateJson },
  ],
};
