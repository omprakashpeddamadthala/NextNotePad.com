/**
 * Shown in menus without loading the whole tool registry with the editor.
 * devTools.test.ts fails when it differs from the real tool list.
 */
export const DEV_TOOL_COUNT = 35;

/** Tools that became part of another one, so saved stars and recent tools still open the right tool. */
export const MERGED_TOOLS: Record<string, string> = {
  "json-flatten": "json-formatter",
  "json-escape": "json-formatter",
  "json-path": "json-formatter",
  "json-to-typescript": "json-codegen",
  "json-schema": "json-codegen",
  "regex-escape": "regex-tester",
  "slug-generator": "case-converter",
  "line-tools": "whitespace-visualizer",
  "base64-tool": "encode-decode",
  "base32-tool": "encode-decode",
  "url-encoder": "encode-decode",
  "html-entities": "encode-decode",
  "hex-converter": "encode-decode",
  "unicode-converter": "encode-decode",
  "http-status-codes": "http-reference",
  "http-headers-ref": "http-reference",
  "mime-types-lookup": "http-reference",
};
