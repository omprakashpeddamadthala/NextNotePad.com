import { SECRET_PATTERNS } from "@/services/smartPaste/detect";

export const LOG_LEVELS = ["error", "warn", "info", "debug", "other"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface LogLine {
  /** 1-based position in the pasted log. */
  number: number;
  raw: string;
  level: LogLevel;
  /** Set when the whole line is a JSON object. */
  json: Record<string, unknown> | null;
}

const LEVEL_NAMES: [LogLevel, RegExp][] = [
  ["error", /^(fatal|critical|crit|panic|emerg(ency)?|alert|error|err|severe)$/i],
  ["warn", /^warn(ing)?$/i],
  ["info", /^(info|information|notice)$/i],
  ["debug", /^(debug|trace|verbose|fine)$/i],
];
const LEVEL_WORD =
  /\b(FATAL|CRITICAL|PANIC|ERROR|ERR|SEVERE|WARN(?:ING)?|INFO|NOTICE|DEBUG|TRACE|VERBOSE)\b|\b(?:level|severity|lvl)=["']?(\w+)/;

function namedLevel(value: unknown): LogLevel | null {
  // Pino and Bunyan use numbers: 30 is info, 50 is error.
  if (typeof value === "number") return value >= 50 ? "error" : value >= 40 ? "warn" : value >= 30 ? "info" : "debug";
  return LEVEL_NAMES.find(([, pattern]) => pattern.test(String(value)))?.[0] ?? null;
}

function parseJsonLine(line: string): Record<string, unknown> | null {
  if (!line.startsWith("{")) return null;
  try {
    return JSON.parse(line) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function parseLog(text: string): LogLine[] {
  const lines: LogLine[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const json = parseJsonLine(raw.trim());
    let level: LogLevel | null = null;
    if (json) level = namedLevel(json.level ?? json.severity ?? json.lvl ?? json.levelname);
    else if (/^\s|^Caused by:|^\.\.\. \d+ more/.test(raw)) level = lines.at(-1)?.level ?? null; // Part of the stack trace above.
    else {
      // The level is near the start; later words belong to the message.
      const match = LEVEL_WORD.exec(raw.slice(0, 120));
      if (match) level = namedLevel(match[1] ?? match[2]);
    }
    lines.push({ number: i + 1, raw, level: level ?? "other", json });
  });
  return lines;
}

/** Lines with one of the levels that also contain every word. */
export function filterLog(lines: LogLine[], levels: ReadonlySet<LogLevel>, query: string): LogLine[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return lines.filter((line) => {
    if (!levels.has(line.level)) return false;
    const text = line.raw.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

const HIDDEN = "[hidden]";

/** Hides emails, known key formats, and values after names such as password= or Authorization. */
export function maskLog(text: string): string {
  let masked = text;
  for (const [, pattern] of SECRET_PATTERNS) masked = masked.replace(new RegExp(pattern.source, "g"), HIDDEN);
  return masked
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, HIDDEN)
    .replace(/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/gi, `$1 ${HIDDEN}`)
    .replace(
      /((?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|session[_-]?id)["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;&"'}]+)/gi,
      (_, name: string, value: string) => `${name}${/^["']/.test(value) ? value[0] + HIDDEN + value[0] : HIDDEN}`,
    )
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, HIDDEN);
}

const FIRST_COLUMNS = ["time", "timestamp", "ts", "@timestamp", "level", "severity", "msg", "message"];
const MAX_COLUMNS = 8;

/** The fields to show as columns: time, level and message first, then the most common ones. */
export function logColumns(lines: LogLine[]): string[] {
  const counts = new Map<string, number>();
  for (const { json } of lines) for (const key of Object.keys(json ?? {})) counts.set(key, (counts.get(key) ?? 0) + 1);
  const first = FIRST_COLUMNS.filter((name) => counts.has(name));
  const rest = [...counts].filter(([name]) => !first.includes(name)).sort((a, b) => b[1] - a[1]).map(([name]) => name);
  return [...first, ...rest].slice(0, MAX_COLUMNS);
}

export function logCell(value: unknown): string {
  if (value === undefined || value === null) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
