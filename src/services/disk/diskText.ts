const DISK_PREFIX = "disk:";

/** Files on the user's computer have their own IDs, so they can never be mistaken for a saved note. */
export function isDiskFile(fileId: string): boolean {
  return fileId.startsWith(DISK_PREFIX);
}

export function newDiskFileId(): string {
  return DISK_PREFIX + crypto.randomUUID();
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;

export interface DiskText {
  text: string;
  /** Written back on saving, because some Windows programs need it. */
  bom: boolean;
}

/** Reads UTF-8 text. Anything else is refused, because saving it again would damage the file. */
export function decodeDiskText(bytes: Uint8Array): DiskText {
  if (bytes.length > MAX_FILE_BYTES) throw new Error("This file is larger than 20 MB.");
  const bom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("This is not a UTF-8 text file. Import a copy instead.");
  }
  if (text.includes("\0")) throw new Error("This is not a text file.");
  return { text, bom };
}

export function encodeDiskText({ text, bom }: DiskText): string {
  return bom ? `\uFEFF${text}` : text;
}
