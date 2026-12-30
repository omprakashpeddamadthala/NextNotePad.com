import { fillPlaceholders } from "@/services/templates/templateText";

const TAGS_LINE = /^tags:[ \t]*([\w][\w ,.#+-]*?)[ \t]*(?:\r?\n|$)/i;
const FIELD = /\{\{\s*([A-Za-z][\w -]*?)\s*\}\}/g;

/** Splits an optional first line like "tags: deploy, ssh" from the snippet itself. */
export function parseSnippet(content: string): { tags: string[]; body: string } {
  const match = TAGS_LINE.exec(content);
  if (!match) return { tags: [], body: content };
  const tags = match[1].split(",").map((tag) => tag.trim()).filter(Boolean);
  return { tags, body: content.slice(match[0].length) };
}

export function formatSnippet(body: string, tags: string): string {
  const list = tags
    .split(",")
    .map((tag) => tag.replace(/[^\w .#+-]/g, "").trim())
    .filter(Boolean);
  return list.length > 0 ? `tags: ${list.join(", ")}\n${body}` : body;
}

/** Names to ask for, such as "host" in {{host}}. Date and time fill in by themselves. */
export function snippetFields(body: string): string[] {
  const names = [...body.matchAll(FIELD)].map((match) => match[1]);
  return [...new Set(names)].filter((name) => !/^(date|time)$/i.test(name));
}

/** Fields left empty stay as they are, so code that really uses {{ }} is not damaged. */
export function fillSnippet(body: string, values: Record<string, string>, now: Date): string {
  return fillFields(fillPlaceholders(body, now), values);
}

/** Replaces {{host}} with its value. Fields without one stay visible. */
export function fillFields(text: string, values: Record<string, string>): string {
  return text.replace(FIELD, (whole, name: string) => values[name] || whole);
}

export interface Snippet {
  id: string;
  name: string;
  tags: string[];
  body: string;
}

/** Every word must appear in the name, the tags or the text. */
export function matchesSnippet(snippet: Snippet, query: string): boolean {
  const text = `${snippet.name} ${snippet.tags.join(" ")} ${snippet.body}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}
