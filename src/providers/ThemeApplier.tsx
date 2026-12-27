"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/store/settingsStore";
import { THEME_MODULES } from "@/lib/monaco/themes";
import { themeFrameColor, themeTextColors } from "@/lib/color/themeTextColors";

export function ThemeApplier() {
  const themeName = useSettingsStore((s) => s.theme);

  useEffect(() => {
    const theme = THEME_MODULES[themeName];
    if (!theme) return;
    const root = document.documentElement;
    const { chrome } = theme;

    root.classList.toggle("dark", chrome.isDark);
    root.setAttribute("data-np-theme", theme.id);

    const text = themeTextColors(chrome);

    const shadcnVars: Record<string, string> = {
      "--background": chrome.background,
      "--foreground": text.foreground,
      "--card": chrome.panel,
      "--card-foreground": text.foreground,
      "--popover": chrome.panel,
      "--popover-foreground": text.foreground,
      "--primary": chrome.accent,
      "--primary-foreground": chrome.accentForeground,
      "--secondary": chrome.tabInactiveBackground,
      "--secondary-foreground": text.foreground,
      "--muted": chrome.panel,
      "--muted-foreground": text.muted,
      "--accent": chrome.menuHover,
      "--accent-foreground": text.foreground,
      "--border": chrome.panelBorder,
      "--input": chrome.panelBorder,
      "--ring": chrome.accent,
      "--np-primary-text": text.accentText,
      "--np-primary-solid": text.accentSolid,
    };

    const railBg = chrome.isDark
      ? `color-mix(in srgb, ${chrome.panel} 94%, ${chrome.background} 6%)`
      : `color-mix(in srgb, ${chrome.panel} 96%, ${chrome.background} 4%)`;

    const statusBarBorder = chrome.isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(15, 23, 42, 0.1)";
    const statusBarHover = chrome.isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(15, 23, 42, 0.06)";

    const chromeVars: Record<string, string> = {
      "--np-frame-bg": themeFrameColor(chrome),
      "--np-toolbar-bg": chrome.toolbarBackground,
      "--np-statusbar-bg": chrome.statusBarBackground,
      "--np-statusbar-fg": chrome.statusBarForeground,
      "--np-statusbar-border": statusBarBorder,
      "--np-statusbar-hover": statusBarHover,
      "--np-tab-active-bg": chrome.tabActiveBackground,
      "--np-tab-inactive-bg": chrome.tabInactiveBackground,
      "--np-tab-border": chrome.tabBorder,
      "--np-scrollbar": chrome.scrollbar,
      "--np-menu-hover": chrome.menuHover,
      "--np-rail-bg": chrome.toolbarBackground,
      "--np-rail-border": chrome.tabBorder,
      "--np-sidebar-bg": railBg,
      "--np-sidebar-border": chrome.tabBorder,
    };

    for (const [key, value] of Object.entries({ ...shadcnVars, ...chromeVars })) {
      root.style.setProperty(key, value);
    }
  }, [themeName]);

  return null;
}
