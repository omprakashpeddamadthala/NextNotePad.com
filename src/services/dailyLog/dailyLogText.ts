import { findOpenTasks } from "@/services/tasks/taskLines";

type Section = "Done" | "Next" | "Blocked";

export interface DailyNoteName {
  /** YYYY-MM-DD */
  date: string;
  extension: "md" | "txt";
}

export function parseDailyNoteName(fileName: string): DailyNoteName | null {
  const match = /^(\d{4}-\d{2}-\d{2})\.(md|txt)$/i.exec(fileName);
  return match ? { date: match[1], extension: match[2].toLowerCase() as "md" | "txt" } : null;
}

/** 1-based first and last line of a section's text, or null when the note doesn't have it. */
function sectionRange(lines: string[], section: Section): [number, number] | null {
  const start = lines.findIndex((line) => new RegExp(`^##\\s+${section}\\s*$`, "i").test(line));
  if (start === -1) return null;
  const length = lines.slice(start + 1).findIndex((line) => /^#{1,2}\s/.test(line));
  return [start + 2, length === -1 ? lines.length : start + 1 + length];
}

/** A new log. Open tasks from the previous one move into Next, or Blocked if they were blocked. */
export function createDailyLog(date: string, previous: string | null): string {
  const next: string[] = [];
  const blocked: string[] = [];
  if (previous !== null) {
    const range = sectionRange(previous.split("\n"), "Blocked");
    for (const { line, text } of findOpenTasks(previous)) {
      const wasBlocked = range !== null && line >= range[0] && line <= range[1];
      (wasBlocked ? blocked : next).push(`- [ ] ${text}`);
    }
  }
  return [
    `# ${date}`,
    "",
    "## Done",
    "",
    "",
    "## Next",
    "",
    ...next,
    "- [ ] ",
    "",
    "## Blocked",
    "",
    ...blocked,
    "",
  ].join("\n");
}

/** Where typing starts in a new log: the empty task under Next. */
export function firstEmptyTaskLine(content: string): number {
  return content.split("\n").indexOf("- [ ] ") + 1;
}

interface Item {
  text: string;
  done: boolean;
}

function sectionItems(content: string, section: Section): Item[] {
  const lines = content.split(/\r?\n/);
  const range = sectionRange(lines, section);
  if (!range) return [];
  return lines.slice(range[0] - 1, range[1]).flatMap((line) => {
    const [, box, text] = /^\s*(?:[-*+]\s+)?(?:\[([ xX])\]\s*)?(.*?)\s*$/.exec(line) ?? [];
    return text ? [{ text, done: box?.toLowerCase() === "x" }] : [];
  });
}

/** Done comes from the previous log, or from today when there is none. Null when today has no sections. */
export function standupSummary(today: string, previous: string | null): string | null {
  if (!sectionRange(today.split(/\r?\n/), "Next") && !sectionRange(today.split(/\r?\n/), "Done")) return null;
  const source = previous ?? today;
  const ticked = [...sectionItems(source, "Next"), ...sectionItems(source, "Blocked")].filter((item) => item.done);
  const open = (section: Section) => sectionItems(today, section).filter((item) => !item.done);

  const block = (title: string, items: Item[]) =>
    [title, ...(items.length > 0 ? items.map((item) => `- ${item.text}`) : ["- None"])].join("\n");
  return [
    block("Done", [...sectionItems(source, "Done"), ...ticked]),
    block("Next", open("Next")),
    block("Blocked", open("Blocked")),
  ].join("\n\n");
}

/**
 * Daily notes whose open tasks were already copied into a later log, so
 * listing them again would show every task twice.
 */
export function carriedForward(names: string[], today: string): Set<string> {
  const notes = names
    .flatMap((name) => {
      const parsed = parseDailyNoteName(name);
      return parsed && parsed.date <= today ? [{ name, ...parsed }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const carried = new Set<string>();
  // Creating a Markdown log copies tasks from the note just before it. Old .txt notes were never copied on.
  notes.forEach((note, i) => {
    if (note.extension === "md" && i > 0) carried.add(notes[i - 1].name);
  });
  return carried;
}
