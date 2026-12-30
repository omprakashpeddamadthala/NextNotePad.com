export const ENVIRONMENTS = ["dev", "staging", "production"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

/** Reads "host = web1.example.com" lines. Empty lines and lines starting with # are skipped. */
export function parseValues(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const [, name, value] = /^\s*([A-Za-z][\w -]*?)\s*=\s*(.*?)\s*$/.exec(line) ?? [];
    if (name && value) values[name] = value;
  }
  return values;
}

/** Lines that are neither a value, a comment nor empty, so a typing mistake is not silently ignored. */
export function invalidValueLines(text: string): number[] {
  return text
    .split(/\r?\n/)
    .flatMap((line, i) => (/^\s*(#.*)?$/.test(line) || /^\s*[A-Za-z][\w -]*?\s*=/.test(line) ? [] : [i + 1]));
}
