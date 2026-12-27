type Rgb = [number, number, number];

/** WCAG AA for normal-size text. */
export const MIN_TEXT_CONTRAST = 4.5;

const MIX_STEP = 0.02;

function parseHex(hex: string): Rgb {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Expected a #rrggbb colour, got "${hex}"`);
  return [match[1], match[2], match[3]].map((part) => parseInt(part, 16)) as Rgb;
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const channel = v / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Blends `amount` (0–1) of `color` into `base`. */
export function mixHex(base: string, color: string, amount: number): string {
  const from = parseHex(base);
  const to = parseHex(color);
  return toHex(from.map((v, i) => v + (to[i] - v) * amount) as Rgb);
}

export function contrastRatio(a: string, b: string): number {
  const [low, high] = [luminance(parseHex(a)), luminance(parseHex(b))].sort(
    (x, y) => x - y,
  );
  return (high + 0.05) / (low + 0.05);
}

/**
 * Returns `color` unchanged when it is readable against every surface.
 * Otherwise moves it towards white or black, just far enough to be readable.
 */
export function ensureContrast(color: string, surfaces: string[]): string {
  const isReadable = (candidate: string) =>
    surfaces.every((s) => contrastRatio(candidate, s) >= MIN_TEXT_CONTRAST);
  const worstCase = (candidate: string) =>
    Math.min(...surfaces.map((s) => contrastRatio(candidate, s)));
  const target =
    worstCase("#ffffff") >= worstCase("#000000") ? "#ffffff" : "#000000";

  for (let amount = 0; amount < 1; amount += MIX_STEP) {
    const candidate = mixHex(color, target, amount);
    if (isReadable(candidate)) return candidate;
  }
  return target;
}
