import { caseConverters } from "@/services/textTools/textTools";

export function dotCase(text: string): string {
  return caseConverters.kebab(text).replace(/-/g, ".");
}

export function pathCase(text: string): string {
  return caseConverters.kebab(text).replace(/-/g, "/");
}

export function hexEncode(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(" ");
}

export function hexDecode(input: string): string {
  const clean = input.replace(/[^0-9a-fA-F]/g, "");
  if (clean.length % 2 !== 0) throw new Error("Hex string must have an even number of digits.");
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function textToBinary(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(2).padStart(8, "0"))
    .join(" ");
}

export function binaryToText(input: string): string {
  const chunks = input.trim().split(/\s+/).filter(Boolean);
  const bytes = Uint8Array.from(chunks, (c) => {
    if (!/^[01]{1,8}$/.test(c)) throw new Error(`Invalid binary byte: ${c}`);
    return parseInt(c, 2);
  });
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function textToAsciiCodes(text: string): string {
  return Array.from(new TextEncoder().encode(text)).join(" ");
}

export function asciiCodesToText(input: string): string {
  const nums = input.trim().split(/[\s,]+/).filter(Boolean);
  const bytes = Uint8Array.from(nums, (n) => {
    const val = Number(n);
    if (!Number.isInteger(val) || val < 0 || val > 255) throw new Error(`Invalid byte: ${n}`);
    return val;
  });
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function textToOctal(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(8).padStart(3, "0"))
    .join(" ");
}

export function octalToText(input: string): string {
  const parts = input.trim().split(/\s+/).filter(Boolean);
  const bytes = Uint8Array.from(parts, (p) => {
    if (!/^[0-7]{1,3}$/.test(p)) throw new Error(`Invalid octal byte: ${p}`);
    return parseInt(p, 8);
  });
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function unicodeEscape(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const cp = ch.codePointAt(0)!;
      if (cp <= 0xffff) return `\\u${cp.toString(16).padStart(4, "0")}`;
      return `\\u{${cp.toString(16)}}`;
    })
    .join("");
}

export function unicodeUnescape(input: string): string {
  return input
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

export function textToCodePoints(text: string): string {
  return Array.from(text)
    .map((ch) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`)
    .join(" ");
}

export function codePointsToText(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const hex = tok.replace(/^U\+/i, "");
      const cp = parseInt(hex, 16);
      if (Number.isNaN(cp)) throw new Error(`Invalid code point: ${tok}`);
      return String.fromCodePoint(cp);
    })
    .join("");
}

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  while (output.length % 8 !== 0) output += "=";
  return output;
}

export function base32Decode(input: string): string {
  const clean = input.trim().toUpperCase().replace(/=+$/, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    if (/\s/.test(ch)) continue;
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid Base32 character: ${ch}`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(Uint8Array.from(bytes));
}

const MORSE_MAP: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....",
  I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.",
  Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "/": "-..-.", "-": "-....-",
};
const MORSE_REVERSE = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

export function textToMorse(text: string): string {
  return text
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      Array.from(word)
        .map((ch) => MORSE_MAP[ch] ?? ch)
        .join(" "),
    )
    .join(" / ");
}

export function morseToText(input: string): string {
  return input
    .trim()
    .split(/\s*\/\s*/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((code) => MORSE_REVERSE[code] ?? code)
        .join(""),
    )
    .join(" ");
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function visualizeWhitespace(text: string): string {
  return text
    .replace(/\t/g, "→   ")
    .replace(/\u00A0/g, "⍽")
    .replace(/ /g, "·")
    .replace(/\r/g, "␍")
    .replace(/\n/g, "↵\n");
}

export interface RegexMatchResult {
  index: number;
  match: string;
  groups: string[];
}

export function runRegexTest(
  pattern: string,
  flags: string,
  text: string,
  replaceWith?: string,
): {
  matches: RegexMatchResult[];
  replaced: string | null;
  error: string | null;
} {
  if (!pattern) return { matches: [], replaced: null, error: null };
  try {
    const safeFlags = Array.from(new Set(flags.replace(/[^gimsuy]/g, ""))).join("");
    const re = new RegExp(pattern, safeFlags.includes("g") ? safeFlags : `${safeFlags}g`);
    const matches: RegexMatchResult[] = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      matches.push({
        index: m.index,
        match: m[0],
        groups: m.slice(1).map((g) => g ?? ""),
      });
      if (m[0] === "") re.lastIndex++;
      if (matches.length >= 250) break;
    }
    const replaceRe = new RegExp(pattern, safeFlags);
    const replaced = replaceWith !== undefined ? text.replace(replaceRe, replaceWith) : null;
    return { matches, replaced, error: null };
  } catch (err) {
    return {
      matches: [],
      replaced: null,
      error: err instanceof Error ? err.message : "Invalid regular expression",
    };
  }
}

export function inspectUnicodeCharacters(text: string): Array<{
  char: string;
  codePoint: string;
  decimal: number;
  utf8Hex: string;
}> {
  const enc = new TextEncoder();
  return Array.from(text)
    .slice(0, 120)
    .map((ch) => ({
      char: ch === " " ? "SPACE" : ch === "\n" ? "\\n" : ch === "\t" ? "\\t" : ch,
      codePoint: `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`,
      decimal: ch.codePointAt(0)!,
      utf8Hex: Array.from(enc.encode(ch))
        .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
        .join(" "),
    }));
}
