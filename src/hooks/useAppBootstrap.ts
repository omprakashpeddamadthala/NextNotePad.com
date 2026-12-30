import { useEffect, useRef } from "react";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTabsStore } from "@/store/tabsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useAuthStore } from "@/store/authStore";
import { shortcutKeys } from "@/lib/constants/shortcuts";
import { reopenLastNote } from "@/services/lastNote";
import { createFile } from "@/services/fileOperations";
import { SAMPLE_NOTE_NAME, sampleNote, takeFirstVisit } from "@/services/onboarding/firstVisit";
import { useDialogStore } from "@/store/dialogStore";

export function useAppBootstrap(): void {
  const status = useAuthStore((s) => s.status);
  const workspaceReady = useAuthStore((s) => s.workspaceReady);
  const ranRef = useRef(false);

  useEffect(() => {
    if (status !== "guest" || ranRef.current) return;
    ranRef.current = true;

    const nodes = useWorkspaceStore.getState().nodes;
    if (Object.keys(nodes).length === 0) {
      if (takeFirstVisit()) useDialogStore.getState().openDialog("firstVisit");
      void createFile(null, SAMPLE_NOTE_NAME, sampleNote(shortcutKeys("file.new"))).then((id) => {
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
