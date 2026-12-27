import type { ThemeModule } from "@/lib/monaco/themes/types";
import { ensureContrast, mixHex } from "./contrast";

const MUTED_TEXT = { dark: "#a0aaba", light: "#5c687a" };

/** The strongest accent tint used behind accent-coloured text (bg-primary/12). */
const ACCENT_TINT = 0.12;

/** The darker base layer that the raised panels rest on. */
export function themeFrameColor(chrome: ThemeModule["chrome"]): string {
  return mixHex(chrome.toolbarBackground, "#000000", chrome.isDark ? 0.26 : 0.06);
}

/** Text colours for the app frame, adjusted so every theme stays readable. */
export function themeTextColors(chrome: ThemeModule["chrome"]) {
  const surfaces = [
    chrome.background,
    chrome.panel,
    chrome.toolbarBackground,
    chrome.tabInactiveBackground,
    themeFrameColor(chrome),
  ];
  const tinted = surfaces.map((s) => mixHex(s, chrome.accent, ACCENT_TINT));

  return {
    foreground: ensureContrast(chrome.foreground, surfaces),
    muted: ensureContrast(
      chrome.isDark ? MUTED_TEXT.dark : MUTED_TEXT.light,
      surfaces,
    ),
    accentText: ensureContrast(chrome.accent, [...surfaces, ...tinted]),
    /** Accent as a solid fill behind accentForeground text. */
    accentSolid: ensureContrast(chrome.accent, [chrome.accentForeground]),
  };
}
