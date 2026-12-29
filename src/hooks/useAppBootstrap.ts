import { useEffect, useRef } from "react";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useAuthStore } from "@/store/authStore";
import { shortcutKeys } from "@/lib/constants/shortcuts";
import { reopenLastNote } from "@/services/lastNote";
import { createFile } from "@/services/fileOperations";

const welcomeContent = () => `Welcome to NextNotePad.com
===========================

This is a modern browser-based text editor. Everything you do
here is stored locally in this browser (Guest Mode) — no account required.

Try it out:
  - ${(shortcutKeys("file.new") || "File menu").padEnd(18)}New file
  - Ctrl+P            Quick Open
  - Ctrl+Shift+P       Command Palette
  - Ctrl+F / Ctrl+H    Find / Replace
  - Right-click        Explorer context menu

Delete this file whenever you like — it won't come back.
`;

export function useAppBootstrap(): void {
  const status = useAuthStore((s) => s.status);
  const workspaceReady = useAuthStore((s) => s.workspaceReady);
  const ranRef = useRef(false);

  useEffect(() => {
    if (status !== "guest" || ranRef.current) return;
    ranRef.current = true;

    const nodes = useWorkspaceStore.getState().nodes;
    if (Object.keys(nodes).length === 0) {
      void createFile(null, "Welcome.txt", welcomeContent()).then((id) => {
        useTabsStore.getState().openTab(id);
      });
      return;
    }

    if (!useSettingsStore.getState().settings.restoreSession) {
      useTabsStore.getState().resetSession();
    }
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated" || !workspaceReady || ranRef.current) return;
    ranRef.current = true;
    if (useSettingsStore.getState().settings.restoreSession) reopenLastNote();
  }, [status, workspaceReady]);
}
