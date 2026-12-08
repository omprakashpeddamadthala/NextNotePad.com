"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/store/settingsStore";
import { THEME_MODULES } from "@/lib/monaco/themes";

export function ThemeApplier() {
  const themeName = useSettingsStore((s) => s.theme);

  useEffect(() => {
    const theme = THEME_MODULES[themeName];
    if (!theme) return;
    const root = document.documentElement;
    const { chrome } = theme;

    root.classList.toggle("dark", chrome.isDark);
    root.setAttribute("data-np-theme", theme.id);

    const mutedFg = chrome.isDark
      ? "rgba(160, 170, 186, 0.92)"
      : "rgba(92, 104, 122, 0.95)";

    const shadcnVars: Record<string, string> = {
      "--background": chrome.background,
      "--foreground": chrome.foreground,
      "--card": chrome.panel,
      "--card-foreground": chrome.foreground,
      "--popover": chrome.panel,
      "--popover-foreground": chrome.foreground,
      "--primary": chrome.accent,
      "--primary-foreground": chrome.accentForeground,
      "--secondary": chrome.tabInactiveBackground,
      "--secondary-foreground": chrome.foreground,
      "--muted": chrome.panel,
      "--muted-foreground": mutedFg,
      "--accent": chrome.menuHover,
      "--accent-foreground": chrome.foreground,
      "--border": chrome.panelBorder,
      "--input": chrome.panelBorder,
      "--ring": chrome.accent,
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
