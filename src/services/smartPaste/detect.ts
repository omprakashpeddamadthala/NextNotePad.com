import { shortLinkLabel } from "@/services/tickets/ticketLinks";

export type PasteKind = "link" | "json" | "jwt" | "curl" | "timestamp" | "base64" | "cron" | "sql";

/** Larger pastes are skipped so typing never waits for detection. */
const MAX_LENGTH = 1_000_000;

function isJson(text: string): boolean {
  if (!/^[{[]/.test(text)) return false;
  try {
    const value: unknown = JSON.parse(text);
    // "[1]" is usually a footnote and "{}" has nothing to act on.
    if (Array.isArray(value)) return value.length > 1 || typeof value[0] === "object";
    return Object.keys(value as object).length > 0;
  } catch {
    return false;
  }
}

function isJwt(text: string): boolean {
  const match = /^(eyJ[\w-]+)\.eyJ[\w-]+\.[\w-]*$/.exec(text);
  if (!match) return false;
  try {
    const header: unknown = JSON.parse(atob(match[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof header === "object" && header !== null && "alg" in header;
  } catch {
    return false;
  }
}

/** Seconds or milliseconds between 2001 and 2035, so phone numbers and IDs rarely match. */
function isTimestamp(text: string): boolean {
  if (!/^(\d{10}|\d{13})$/.test(text)) return false;
  const seconds = text.length === 13 ? Number(text) / 1000 : Number(text);
  return seconds >= 1_000_000_000 && seconds < 2_051_222_400;
}

function isCron(text: string): boolean {
  const field = /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/;
  const fields = text.split(/[ \t]+/);
  return fields.length === 5 && text.includes("*") && fields.every((f) => field.test(f));
}

function isSql(text: string): boolean {
  if (/^(SELECT\s[\s\S]+\sFROM\s|DELETE\s+FROM\s|ALTER\s+TABLE\s|DROP\s+TABLE\s)/.test(text)) return true;
  // Lower-case SQL reads like English ("select a file from the list"), so it needs SQL punctuation too.
  if (/^(select\s[\s\S]+\sfrom|delete\s+from)\s+[\w."`[\]]+/i.test(text)) return /[*=;]/.test(text);
  return (
    /^insert\s+into\s+\S+[\s\S]*(\bvalues\s*\(|\bselect\s)/i.test(text) ||
    /^update\s+\S+\s+set\s+[\w."`]+\s*=/i.test(text) ||
    /^create\s+(or\s+replace\s+)?(unique\s+)?(table|index|view)\s[\s\S]*(\(|\bas\s)/i.test(text) ||
    /^with\s+\w+\s+as\s*\(\s*select\s/i.test(text)
  );
}

function isBase64(text: string): boolean {
  const compact = text.replace(/\r?\n/g, "");
  if (compact.length < 16 || compact.length % 4 !== 0) return false;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) return false;
  // Long plain words and hex hashes use the same letters.
  if (!/[A-Z]/.test(compact) || !/[a-z]/.test(compact)) return false;
  try {
    const bytes = Uint8Array.from(atob(compact), (c) => c.charCodeAt(0));
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return !/[\u0000-\u0008\u000e-\u001f\u007f]/.test(decoded);
  } catch {
    return false;
  }
}

/** What a paste looks like, or null when it isn't clear. */
export function detectPaste(raw: string): PasteKind | null {
  if (raw.length > MAX_LENGTH) return null;
  const text = raw.trim();
  if (!text) return null;
  if (shortLinkLabel(text)) return "link";
  if (isJwt(text)) return "jwt";
  if (isJson(text)) return "json";
  if (/^(\$\s+)?curl\s+[\s\S]*(https?:\/\/|\s-)/i.test(text)) return "curl";
  if (isTimestamp(text)) return "timestamp";
  if (isCron(text)) return "cron";
  if (isSql(text)) return "sql";
  if (isBase64(text)) return "base64";
  return null;
}

export const SECRET_PATTERNS: [label: string, pattern: RegExp][] = [
  ["a private key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/],
  ["an AWS access key", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["a GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/],
  ["a Google API key", /\bAIza[\w-]{35}(?![\w-])/],
  ["a Slack token", /\bxox[abeprs]-[A-Za-z0-9-]{10,}/],
  ["a Stripe key", /\b[rs]k_live_[A-Za-z0-9]{16,}/],
];

/** Names the first known secret format in the text. Runs only in the browser. */
export function detectSecret(text: string): string | null {
  return SECRET_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

/** Enough to recognize a language without slowing down a large note. */
const LANGUAGE_SAMPLE = 20_000;

function isYaml(lines: string[]): boolean {
  if (!lines.every((line) => /^\s*(---|\.\.\.|- .*|-|["']?[\w./-]+["']?:(\s.*)?)$/.test(line))) return false;
  const keys = lines.filter((line) => /^\s*(- )?["']?[\w./-]+["']?:(\s|$)/.test(line)).length;
  // "Note: call Sam" is also key and value, so it needs nesting or a document marker too.
  const nested = lines.some((line, i) => /:\s*$/.test(line) && /^(\s+\S|- )/.test(lines[i + 1] ?? ""));
  return keys >= 2 && (nested || lines[0] === "---");
}

const SHELL_COMMAND =
  /^\s*(\$ )?(sudo\s+)?(apt|apt-get|aws|brew|cat|cd|chmod|chown|cp|curl|docker|echo|export|find|git|grep|helm|kubectl|ls|make|mkdir|mv|node|npm|npx|pip3?|pnpm|python3?|rm|scp|sed|source|ssh|systemctl|tail|tar|terraform|wget|yarn)\s+\S/;

function isShell(lines: string[]): boolean {
  if (/^#!.*\b(ba|z|k)?sh\b/.test(lines[0] ?? "")) return true;
  const commands = lines.filter((line, i) => !/^\s*#/.test(line) && !/\\$/.test(lines[i - 1] ?? ""));
  // "make dinner" and "find keys" read like commands, so one line must have shell punctuation.
  return (
    commands.length > 0 &&
    commands.every((line) => SHELL_COMMAND.test(line)) &&
    commands.some((line) => /\s--?[a-zA-Z]|[|$~]|&&|\w\/\w|^\s*(sudo |git |docker |kubectl |npm )/.test(line))
  );
}

/** The language of a note whose name doesn't tell, or null when it isn't clear. */
export function detectLanguage(raw: string): "sql" | "yaml" | "shell" | null {
  // Cut at a line end, so the last line is never half a statement.
  const text = (raw.length > LANGUAGE_SAMPLE ? raw.slice(0, raw.lastIndexOf("\n", LANGUAGE_SAMPLE)) : raw).trim();
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) return null;
  if (isShell(lines)) return "shell";
  if (isSql(lines.filter((line) => !/^\s*--/.test(line)).join("\n"))) return "sql";
  if (isYaml(lines.filter((line) => !/^\s*#/.test(line)))) return "yaml";
  return null;
}
