export interface TaskLine {
  /** 1-based line in the note. */
  line: number;
  text: string;
  /** The whole line as read, to notice when the note changed meanwhile. */
  raw: string;
}

const TASK = /^(\s*[-*+]\s+\[)([ xX])(\]\s+)(\S.*?)\s*$/;
const FENCE = /^\s*(```|~~~)/;

/** Unfinished "- [ ] text" lines. Code blocks are skipped, and so are empty checkboxes. */
export function findOpenTasks(content: string): TaskLine[] {
  const tasks: TaskLine[] = [];
  let inCode = false;
  content.split("\n").forEach((rawLine, i) => {
    const raw = rawLine.replace(/\r$/, "");
    if (FENCE.test(raw)) inCode = !inCode;
    const match = inCode ? null : TASK.exec(raw);
    if (match && match[2] === " ") tasks.push({ line: i + 1, text: match[4], raw });
  });
  return tasks;
}

/** Ticks or unticks one line. Returns null when that line is no longer what was read. */
export function setTaskDone(content: string, task: TaskLine, done: boolean): { content: string; raw: string } | null {
  const lines = content.split("\n");
  const current = lines[task.line - 1];
  if (current === undefined || current.replace(/\r$/, "") !== task.raw || !TASK.test(task.raw)) return null;
  const raw = task.raw.replace(/\[[ xX]\]/, done ? "[x]" : "[ ]");
  lines[task.line - 1] = raw + (current.endsWith("\r") ? "\r" : "");
  return { content: lines.join("\n"), raw };
}
