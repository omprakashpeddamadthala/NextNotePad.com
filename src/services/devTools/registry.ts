import {
  base64Decode,
  base64Encode,
  caseConverters,
  collapseBlankLines,
  computeHash,
  htmlDecode,
  htmlEncode,
  removeDuplicateLines,
  slugify,
  sortLinesAscending,
  sortLinesDescending,
  spacesToTabs,
  tabsToSpaces,
  trimTrailingWhitespace,
  urlDecode,
  urlEncode,
} from "@/services/textTools/textTools";
import {
  csvToSqlInserts,
  formatSqlText,
  formatXmlText,
  formatYamlText,
  inferJsonSchema,
  jsonToSqlInserts,
  jsonToTypeScript,
  jsonToYamlText,
  listToSqlInClause,
  minifySqlText,
  minifyXmlText,
  validateXmlText,
  yamlToJsonText,
} from "./jsonTools";
import { JSON_FORMATTER_TOOL } from "./jsonFormatterTool";
import {
  base32Decode,
  base32Encode,
  codePointsToText,
  dotCase,
  hexDecode,
  hexEncode,
  pathCase,
  textToCodePoints,
  unicodeEscape,
  unicodeUnescape,
  visualizeWhitespace,
} from "./regexTextTools";
import { formatCssText, formatHtmlText, minifyCssText, minifyHtmlText } from "./designTools";

export type DevToolCategory =
  | "json-data"
  | "regex-text"
  | "encoders"
  | "crypto-auth"
  | "network-api"
  | "git-dev"
  | "css-design"
  | "references";

interface DevToolCategoryMeta {
  id: DevToolCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const DEV_TOOL_CATEGORIES: DevToolCategoryMeta[] = [
  { id: "json-data", label: "JSON & Data", shortLabel: "JSON & Data", description: "Format, validate, transform and convert JSON, YAML, XML, SQL & CSV" },
  { id: "regex-text", label: "Regex & Text", shortLabel: "Regex & Text", description: "Test regex, compare diffs, convert cases and clean up text" },
  { id: "encoders", label: "Encoders & Base", shortLabel: "Encoders", description: "Base64, Base32, URL, HTML, Hex, Unicode, number bases & timestamps" },
  { id: "crypto-auth", label: "Crypto & Security", shortLabel: "Crypto", description: "JWT, Hashes, HMAC, UUID/NanoID, TOTP 2FA, Keys & chmod" },
  { id: "network-api", label: "Network & API", shortLabel: "Network & API", description: "cURL codegen, URL cleaner, IPv4 CIDR subnetting & cron" },
  { id: "git-dev", label: "Git & Dev", shortLabel: "Git & Dev", description: "Conventional commits, .gitignore, SemVer & GitHub URLs" },
  { id: "css-design", label: "CSS, Web & Design", shortLabel: "CSS & Design", description: "Colors, WCAG contrast, clamp(), rem/px, grid & live sandbox" },
  { id: "references", label: "References & Cheatsheets", shortLabel: "References", description: "HTTP status codes, headers, MIME types, ASCII, Git & Regex patterns" },
];

export type DevToolKind = "transform" | "panel" | "action";

export interface DevToolTransformAction {
  label: string;
  /** `query` is the mode's extra field, such as a JSONPath expression. */
  run: (input: string, query: string) => string | Promise<string>;
}

/** One side of a tool that does several related things, such as Base64 in Encode / Decode. */
export interface DevToolMode {
  label: string;
  keywords: string[];
  sampleInput: string;
  query?: { label: string; initial: string };
  /** Labels must be unique in the whole tool: the chosen one also tells which mode is open. */
  transforms: DevToolTransformAction[];
}

export interface DevToolDef {
  id: string;
  title: string;
  description: string;
  category: DevToolCategory;
  badge: string;
  keywords: string[];
  kind: DevToolKind;
  sampleInput?: string;
  /** For `kind === "transform"`: one or more primary buttons (e.g. Encode / Decode, Format / Minify). */
  transforms?: DevToolTransformAction[];
  /** Instead of `transforms` and `sampleInput`, for a tool with several modes. */
  modes?: DevToolMode[];
  /** The kept field that selected text goes into. Transform tools always use their input. */
  inputKey?: string;
  /** For `kind === "action"`: runs an existing editor action or opens an app dialog (e.g. diffChecker). */
  editorActionId?: string;
}

const SAMPLE_JSON = `{
  "app": "NextNotePad",
  "version": 2,
  "features": ["tabs", "drive-sync", "dev-tools"],
  "owner": {
    "name": "Developer",
    "active": true
  }
}`;

export const DEV_TOOLS: DevToolDef[] = [
  // ── JSON & Data ──────────────────────────────────────────────────────────
  JSON_FORMATTER_TOOL,
  {
    id: "json-codegen",
    title: "JSON Code Generator",
    description: "Generate TypeScript interfaces or a Draft 2020-12 JSON Schema from sample JSON.",
    category: "json-data",
    badge: "Code",
    keywords: ["json to typescript", "interface", "types", "json schema generator", "validation"],
    kind: "transform",
    sampleInput: SAMPLE_JSON,
    transforms: [
      { label: "TypeScript Interfaces", run: (s) => jsonToTypeScript(s, "Root") },
      { label: "JSON Schema", run: inferJsonSchema },
    ],
  },
  {
    id: "yaml-json",
    title: "YAML Formatter & YAML ⇄ JSON",
    description: "Format YAML and convert cleanly between YAML and JSON both ways.",
    category: "json-data",
    badge: "YAML",
    keywords: ["yaml", "json", "convert", "format"],
    kind: "transform",
    sampleInput: "name: NextNotePad\nport: 3000\nfeatures:\n  - editor\n  - dev-tools",
    transforms: [
      { label: "Format YAML", run: formatYamlText },
      { label: "YAML → JSON", run: yamlToJsonText },
      { label: "JSON → YAML", run: jsonToYamlText },
    ],
  },
  {
    id: "xml-formatter",
    title: "XML Formatter & Validator",
    description: "Pretty-print, minify, and validate XML well-formedness.",
    category: "json-data",
    badge: "XML",
    keywords: ["xml", "format", "minify", "validate"],
    kind: "transform",
    sampleInput: "<note><to>Dev</to><heading>Hello</heading><body>Fast browser editor</body></note>",
    transforms: [
      { label: "Format XML", run: formatXmlText },
      { label: "Minify XML", run: minifyXmlText },
      {
        label: "Validate XML",
        run: (s) => {
          const res = validateXmlText(s);
          return res.valid ? `✓ ${res.message}` : `✕ ${res.message}`;
        },
      },
    ],
  },
  {
    id: "sql-formatter",
    title: "SQL Formatter & Minifier",
    description: "Format SQL queries with clean clause indentation or collapse to one line.",
    category: "json-data",
    badge: "SQL",
    keywords: ["sql", "format", "minify", "query"],
    kind: "transform",
    sampleInput: "select id, name, email from users where active = true and role = 'admin' order by id desc limit 20;",
    transforms: [
      { label: "Format SQL", run: formatSqlText },
      { label: "Minify SQL", run: minifySqlText },
    ],
  },
  {
    id: "data-to-sql",
    title: "CSV / JSON to SQL INSERT",
    description: "Generate SQL INSERT statements from CSV, JSON arrays, or IN (...) lists.",
    category: "json-data",
    badge: "SQL",
    keywords: ["csv", "json", "sql", "insert", "in clause"],
    kind: "transform",
    sampleInput: "id,name,role\n1,Aarav,Developer\n2,Priya,Designer",
    transforms: [
      { label: "CSV → SQL INSERT", run: (s) => csvToSqlInserts(s, "records") },
      { label: "JSON → SQL INSERT", run: (s) => jsonToSqlInserts(s, "records") },
      { label: "List → SQL IN (...)", run: (s) => listToSqlInClause(s, "id") },
    ],
  },
  {
    id: "mock-data-generator",
    title: "Mock Data Generator",
    description: "Generate synthetic user datasets as JSON, CSV, SQL INSERT, or TypeScript.",
    category: "json-data",
    badge: "Generator",
    keywords: ["mock", "fake", "data", "json", "csv", "sql"],
    kind: "panel",
  },

  // ── Regex & Text ─────────────────────────────────────────────────────────
  {
    id: "regex-tester",
    title: "Regex Tester",
    description: "Live matching, capture groups, flags, replace preview & ready-made patterns.",
    category: "regex-text",
    badge: "Regex",
    keywords: ["regex", "regexp", "match", "groups", "replace", "test", "escape", "literal"],
    kind: "panel",
    inputKey: "regex.text",
  },
  {
    id: "diff-checker",
    title: "Diff Checker",
    description: "Compare two notes or tabs side-by-side in the visual diff viewer.",
    category: "regex-text",
    badge: "Diff",
    keywords: ["diff", "compare", "side by side"],
    kind: "action",
    editorActionId: "tools.diffChecker",
  },
  {
    id: "log-viewer",
    title: "Log Viewer",
    description: "Filter a log by level or text, show JSON lines as a table, and hide tokens and emails.",
    category: "regex-text",
    badge: "Logs",
    keywords: ["log", "logs", "stack trace", "error", "filter", "json lines", "ndjson", "mask", "redact"],
    kind: "panel",
    inputKey: "log.text",
  },
  {
    id: "case-converter",
    title: "Case Converter (11 Cases)",
    description: "Convert between camelCase, snake_case, kebab-case, path/case and more, or make a URL slug.",
    category: "regex-text",
    badge: "Text",
    keywords: ["case", "camel", "snake", "kebab", "pascal", "upper", "lower", "dot", "path", "slug generator", "url", "seo"],
    kind: "transform",
    sampleInput: "next notepad developer toolkit",
    transforms: [
      { label: "camelCase", run: caseConverters.camel },
      { label: "PascalCase", run: caseConverters.pascal },
      { label: "snake_case", run: caseConverters.snake },
      { label: "kebab-case", run: caseConverters.kebab },
      { label: "CONSTANT_CASE", run: caseConverters.constant },
      { label: "dot.case", run: dotCase },
      { label: "path/case", run: pathCase },
      { label: "Title Case", run: caseConverters.title },
      { label: "UPPERCASE", run: caseConverters.upper },
      { label: "lowercase", run: caseConverters.lower },
      { label: "url-slug", run: slugify },
    ],
  },
  {
    id: "whitespace-visualizer",
    title: "Whitespace & Line Cleanup",
    description: "Reveal and clean up spaces, tabs and line endings, or sort and deduplicate lines.",
    category: "regex-text",
    badge: "Text",
    keywords: ["cleanup"],
    kind: "transform",
    modes: [
      {
        label: "Whitespace",
        keywords: ["visualizer", "spaces", "tabs", "invisible", "trim"],
        sampleInput: "hello\tworld  \nline two\u00A0here\n\n\nline three",
        transforms: [
          { label: "Visualize Whitespace", run: visualizeWhitespace },
          { label: "Trim Trailing", run: trimTrailingWhitespace },
          { label: "Collapse Blank Lines", run: collapseBlankLines },
          { label: "Tabs → Spaces", run: tabsToSpaces },
          { label: "Spaces → Tabs", run: spacesToTabs },
        ],
      },
      {
        label: "Lines",
        keywords: ["sort", "dedupe", "unique", "duplicates"],
        sampleInput: "banana\napple\norange\napple\ncherry",
        transforms: [
          { label: "Sort A → Z", run: sortLinesAscending },
          { label: "Sort Z → A", run: sortLinesDescending },
          { label: "Dedupe Lines", run: removeDuplicateLines },
        ],
      },
    ],
  },

  // ── Encoders & Base ──────────────────────────────────────────────────────
  {
    id: "encode-decode",
    title: "Encode / Decode",
    description: "Convert text to and from Base64, Base32, URL encoding, HTML entities, hex and Unicode.",
    category: "encoders",
    badge: "Encode",
    keywords: ["encoder", "decoder"],
    kind: "transform",
    modes: [
      {
        label: "Base64",
        keywords: ["b64"],
        sampleInput: "NextNotePad.com — Developer Toolkit",
        transforms: [
          { label: "Encode Base64", run: base64Encode },
          { label: "Decode Base64", run: base64Decode },
        ],
      },
      {
        label: "Base32",
        keywords: ["totp"],
        sampleInput: "Hello NextNotePad",
        transforms: [
          { label: "Encode Base32", run: base32Encode },
          { label: "Decode Base32", run: base32Decode },
        ],
      },
      {
        label: "URL",
        keywords: ["percent"],
        sampleInput: "https://nextnotepad.com/search?q=hello world&lang=en",
        transforms: [
          { label: "URL Encode", run: urlEncode },
          { label: "URL Decode", run: urlDecode },
        ],
      },
      {
        label: "HTML",
        keywords: ["entities", "escape"],
        sampleInput: '<div class="card">Hello & "Welcome"</div>',
        transforms: [
          { label: "Encode Entities", run: htmlEncode },
          { label: "Decode Entities", run: htmlDecode },
        ],
      },
      {
        label: "Hex",
        keywords: ["hexadecimal", "bytes", "utf8"],
        sampleInput: "NextNotePad",
        transforms: [
          { label: "Text → Hex", run: hexEncode },
          { label: "Hex → Text", run: hexDecode },
        ],
      },
      {
        label: "Unicode",
        keywords: ["escapes", "code points"],
        sampleInput: "Hello 🚀 ₹100",
        transforms: [
          { label: "Text → \\u Escapes", run: unicodeEscape },
          { label: "\\u Escapes → Text", run: unicodeUnescape },
          { label: "Text → U+ Code Points", run: textToCodePoints },
          { label: "U+ Code Points → Text", run: codePointsToText },
        ],
      },
    ],
  },
  {
    id: "number-base-converter",
    title: "Number Base Converter",
    description: "Convert any integer between Binary, Octal, Decimal, Hex and any base 2–36.",
    category: "encoders",
    badge: "Base",
    keywords: ["number", "base", "binary", "hex", "octal", "decimal"],
    kind: "panel",
    inputKey: "base.raw",
  },
  {
    id: "timestamp-converter",
    title: "Timestamp Converter",
    description: "Live Unix epoch clock and instant conversions between Unix, ISO 8601 and local dates.",
    category: "encoders",
    badge: "Time",
    keywords: ["timestamp", "unix", "epoch", "iso", "date", "timezone"],
    kind: "panel",
    inputKey: "timestamp.input",
  },

  // ── Crypto & Security ────────────────────────────────────────────────────
  {
    id: "jwt-decoder",
    title: "JWT Decoder & Signer",
    description: "Inspect JWT header, payload & expiry, or sign new HS256/384/512 tokens.",
    category: "crypto-auth",
    badge: "JWT",
    keywords: ["jwt", "token", "decode", "sign", "hs256", "auth"],
    kind: "panel",
    inputKey: "jwt.token",
  },
  {
    id: "hash-hmac-generator",
    title: "Hash & HMAC Generator",
    description: "Compute SHA-1, SHA-256, SHA-384, SHA-512 digests and HMAC signatures.",
    category: "crypto-auth",
    badge: "Crypto",
    keywords: ["hash", "sha256", "sha512", "hmac", "checksum"],
    kind: "transform",
    sampleInput: "NextNotePad.com",
    transforms: [
      { label: "SHA-256", run: (s) => computeHash("SHA-256", s) },
      { label: "SHA-512", run: (s) => computeHash("SHA-512", s) },
      { label: "SHA-384", run: (s) => computeHash("SHA-384", s) },
      { label: "SHA-1", run: (s) => computeHash("SHA-1", s) },
    ],
  },
  {
    id: "uuid-nanoid-generator",
    title: "UUID (v4 / v7) & NanoID Generator",
    description: "Bulk-generate random UUID v4, time-ordered UUID v7, NanoIDs and secret keys.",
    category: "crypto-auth",
    badge: "IDs",
    keywords: ["uuid", "guid", "v4", "v7", "nanoid", "secret", "key", "random"],
    kind: "panel",
  },
  {
    id: "totp-generator",
    title: "2FA Code Generator (TOTP)",
    description: "Live 6-digit authenticator codes from any Base32 secret with countdown & QR.",
    category: "crypto-auth",
    badge: "2FA",
    keywords: ["totp", "2fa", "otp", "authenticator"],
    kind: "panel",
  },
  {
    id: "key-pair-generator",
    title: "Key Pair Generator (RSA / ECDSA)",
    description: "Generate RSA-2048 or ECDSA P-256 PEM & JWK key pairs locally via WebCrypto.",
    category: "crypto-auth",
    badge: "Keys",
    keywords: ["rsa", "ecdsa", "pem", "jwk", "keypair", "public key"],
    kind: "panel",
  },
  {
    id: "chmod-calculator",
    title: "chmod Calculator",
    description: "Interactive Unix file permissions checkboxes, octal (755), and symbolic (rwxr-xr-x).",
    category: "crypto-auth",
    badge: "Unix",
    keywords: ["chmod", "permissions", "unix", "linux", "octal"],
    kind: "panel",
  },

  // ── Network & API ────────────────────────────────────────────────────────
  {
    id: "curl-converter",
    title: "cURL Converter",
    description: "Turn any cURL command into fetch(), Axios, Python requests, Go, PHP or HTTPie.",
    category: "network-api",
    badge: "API",
    keywords: ["curl", "fetch", "axios", "python", "httpie", "api"],
    kind: "panel",
    inputKey: "curl.curlInput",
  },
  {
    id: "url-inspector",
    title: "URL Parser & UTM Cleaner",
    description: "Break URLs into protocol, host, path, query params and strip tracking params.",
    category: "network-api",
    badge: "URL",
    keywords: ["url", "parser", "query", "utm", "cleaner", "tracking"],
    kind: "panel",
    inputKey: "url.urlInput",
  },
  {
    id: "subnet-calculator",
    title: "IPv4 Subnet / CIDR Calculator",
    description: "Compute network, broadcast, netmask, wildcard, usable host range & binary IP.",
    category: "network-api",
    badge: "Network",
    keywords: ["subnet", "cidr", "ip", "ipv4", "netmask", "network"],
    kind: "panel",
    inputKey: "subnet.cidr",
  },
  {
    id: "cron-helper",
    title: "Cron Expression Helper",
    description: "Explain 5-field cron schedules and preview the next 5 upcoming execution times.",
    category: "network-api",
    badge: "Cron",
    keywords: ["cron", "schedule", "crontab", "next run"],
    kind: "panel",
    inputKey: "cron.expr",
  },

  // ── Git & Dev ────────────────────────────────────────────────────────────
  {
    id: "gitignore-builder",
    title: ".gitignore Generator",
    description: "Combine clean .gitignore templates for Node, Next.js, Python, Go, Rust & IDEs.",
    category: "git-dev",
    badge: "Git",
    keywords: ["gitignore", "git", "template"],
    kind: "panel",
  },
  {
    id: "conventional-commit",
    title: "Conventional Commit & Branch Builder",
    description: "Build well-formed feat/fix commits and clean kebab-case git branch names.",
    category: "git-dev",
    badge: "Git",
    keywords: ["commit", "conventional", "branch", "git"],
    kind: "panel",
  },
  {
    id: "semver-github-parser",
    title: "SemVer Calculator & GitHub URL Parser",
    description: "Parse & bump SemVer versions or extract clone/raw/ZIP links from GitHub URLs.",
    category: "git-dev",
    badge: "SemVer",
    keywords: ["semver", "version", "github", "url", "raw"],
    kind: "panel",
  },

  // ── CSS, Web & Design ────────────────────────────────────────────────────
  {
    id: "color-contrast-tool",
    title: "Color Converter & WCAG Contrast",
    description: "Convert HEX, RGB & HSL and check WCAG AA / AAA contrast ratios.",
    category: "css-design",
    badge: "Color",
    keywords: ["color", "hex", "rgb", "hsl", "contrast", "wcag", "a11y"],
    kind: "panel",
  },
  {
    id: "css-units-clamp",
    title: "px ⇄ rem & CSS clamp() Generator",
    description: "Convert px to rem/em, calculate vw/vh, 8px grid, or fluid clamp() typography.",
    category: "css-design",
    badge: "CSS",
    keywords: ["px", "rem", "em", "clamp", "vw", "grid", "css"],
    kind: "panel",
  },
  {
    id: "html-css-formatter",
    title: "HTML & CSS Formatter / Minifier",
    description: "Beautify or minify HTML markup and CSS stylesheets cleanly.",
    category: "css-design",
    badge: "HTML/CSS",
    keywords: ["html", "css", "format", "minify"],
    kind: "transform",
    sampleInput: '<div class="box"><h1>Hello</h1><p>World</p></div>',
    transforms: [
      { label: "Format HTML", run: formatHtmlText },
      { label: "Minify HTML", run: minifyHtmlText },
      { label: "Format CSS", run: formatCssText },
      { label: "Minify CSS", run: minifyCssText },
    ],
  },
  {
    id: "web-sandbox-playground",
    title: "HTML / CSS / JS Sandbox Playground",
    description: "Write HTML, CSS & JS and preview the live output in an isolated iframe.",
    category: "css-design",
    badge: "Sandbox",
    keywords: ["html", "css", "javascript", "playground", "sandbox", "preview"],
    kind: "panel",
  },

  // ── References ───────────────────────────────────────────────────────────
  {
    id: "http-reference",
    title: "HTTP Reference",
    description: "Search HTTP status codes, request and response headers, and MIME types in one list.",
    category: "references",
    badge: "HTTP",
    keywords: ["status codes directory", "404", "500", "200", "headers reference", "cors", "cache", "csp", "mime type lookup", "content-type", "extension"],
    kind: "panel",
  },
  {
    id: "git-commands-ref",
    title: "Git Command Reference",
    description: "Everyday git recipes and safe undo commands with one-click copy.",
    category: "references",
    badge: "Git",
    keywords: ["git", "commands", "undo", "rebase", "stash"],
    kind: "panel",
  },
  {
    id: "ascii-table",
    title: "ASCII Table (0–127)",
    description: "All 128 ASCII characters with decimal, hex, octal and binary values.",
    category: "references",
    badge: "ASCII",
    keywords: ["ascii", "table", "hex", "binary", "char"],
    kind: "panel",
  },
  {
    id: "keyboard-inspector",
    title: "Keyboard Event Inspector",
    description: "Press any key to inspect event.key, event.code, keyCode and modifier flags.",
    category: "references",
    badge: "Keys",
    keywords: ["keyboard", "key", "code", "keycode", "shortcuts"],
    kind: "panel",
  },
];

export function getDevToolById(id: string | null | undefined): DevToolDef | undefined {
  if (!id) return undefined;
  return DEV_TOOLS.find((t) => t.id === id);
}

/** Tools where every word of the search appears somewhere in the name, description or search words. */
export function searchTools(query: string): DevToolDef[] {
  const words = query.toLowerCase().split(/[\s/&⇄()]+/).filter(Boolean);
  return DEV_TOOLS.filter((tool) => {
    const modes = (tool.modes ?? []).flatMap((mode) => [mode.label, ...mode.keywords]);
    const text = [tool.title, tool.description, tool.badge, ...tool.keywords, ...modes].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
