import {
  flattenJson,
  formatJsonWithIndent,
  minifyJsonText,
  queryJsonPath,
  sortJsonKeys,
  unflattenJson,
  validateJson,
} from "./jsonTools";
import type { DevToolDef } from "./registry";

/** On its own so the JSON formatter page doesn't load the other tools. */
export const JSON_FORMATTER_TOOL: DevToolDef = {
  id: "json-formatter",
  title: "JSON Workbench",
  description: "Format, validate, minify, flatten, escape and query one JSON document.",
  category: "json-data",
  badge: "JSON",
  keywords: ["json"],
  kind: "transform",
  modes: [
    {
      label: "Format",
      keywords: ["formatter", "beautify", "minify", "validator", "validate", "lint", "sort keys"],
      sampleInput: '{"z":1,"a":{"name":"NextNotePad","tags":["fast","local"]}}',
      transforms: [
        { label: "Format (2 spaces)", run: (s) => formatJsonWithIndent(s, 2) },
        { label: "Format (4 spaces)", run: (s) => formatJsonWithIndent(s, 4) },
        { label: "Minify", run: minifyJsonText },
        { label: "Sort Keys", run: sortJsonKeys },
        { label: "Validate", run: validateJson },
      ],
    },
    {
      label: "Flatten",
      keywords: ["unflatten", "dot path", "nested"],
      sampleInput: '{"app":"NextNotePad","owner":{"name":"Developer","active":true}}',
      transforms: [
        { label: "Flatten Keys", run: flattenJson },
        { label: "Unflatten Keys", run: unflattenJson },
      ],
    },
    {
      label: "Escape",
      keywords: ["unescape", "string"],
      sampleInput: 'Line 1 "quoted"\nLine 2 \\ backslash',
      transforms: [
        { label: "Escape String", run: (s) => JSON.stringify(s) },
        {
          label: "Unescape String",
          run: (s) => {
            const t = s.trim();
            const parsed: unknown = JSON.parse(t.startsWith('"') ? t : `"${t}"`);
            return typeof parsed === "string" ? parsed : JSON.stringify(parsed, null, 2);
          },
        },
      ],
    },
    {
      label: "JSONPath",
      keywords: ["query", "filter", "tester"],
      sampleInput:
        '{\n  "store": {\n    "books": [\n      { "title": "Clean Code", "price": 32 },\n      { "title": "Pragmatic Programmer", "price": 40 }\n    ]\n  }\n}',
      query: { label: "JSONPath expression", initial: "$.store.books[*].title" },
      transforms: [{ label: "Run Query", run: queryJsonPath }],
    },
  ],
};
