"use client";

import { useEffect } from "react";
import type { RefObject } from "react";
import { ShieldAlert, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { PasteHint } from "@/lib/monaco/smartPaste";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { PASTE_LABELS, pasteActionsFor, type PasteAction } from "@/services/smartPaste/pasteActions";
import { isDiskFile } from "@/services/disk/diskText";
import { isCloudMode } from "@/services/storage/activeRepository";
import { useLockDialogStore } from "@/store/lockDialogStore";
import { useSettingsStore } from "@/store/settingsStore";

interface PasteBarProps {
  hint: PasteHint;
  fileId: string;
  canShowTree: boolean;
  /** Ctrl+Enter in the editor runs whatever is stored here. */
  runFirstRef: RefObject<(() => void) | null>;
  onHide: () => void;
}

/** Appears after a paste with actions that fit it, or a warning when it holds a secret. */
export function PasteBar({ hint, fileId, canShowTree, runFirstRef, onHide }: PasteBarProps) {
  const tabWidth = useSettingsStore((s) => s.settings.tabWidth);
  const insertSpaces = useSettingsStore((s) => s.settings.insertSpaces);

  const actions = hint.kind
    ? pasteActionsFor(hint.kind, {
        indent: insertSpaces ? tabWidth : "\t",
        canShowTree: canShowTree && hint.isWholeNote,
      })
    : [];

  async function run(action: PasteAction) {
    try {
      const result = await action.run(hint.text);
      if (typeof result === "string") hint.replace(result);
      onHide();
    } catch {
      toast.error(`Couldn't run "${action.label}" on this text.`);
    }
  }

  function lockNote() {
    if (isCloudMode() && !modelRegistry.isDirty(fileId)) {
      toast.info("This text was already saved to Google Drive. Older versions kept there are not encrypted.", {
        duration: 10_000,
      });
    }
    onHide();
    useLockDialogStore.getState().openLockDialog(fileId);
  }

  function undoPaste() {
    onHide();
    hint.undo();
  }

  useEffect(() => {
    runFirstRef.current = hint.secret ? undoPaste : () => actions[0] && void run(actions[0]);
    return () => {
      runFirstRef.current = null;
    };
  });

  return (
    <div
      role="status"
      className="animate-in fade-in slide-in-from-bottom-2 absolute inset-x-3 bottom-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-border/70 bg-popover px-3 py-2 text-xs text-popover-foreground shadow-floating duration-150"
    >
      <span className="flex items-center gap-1.5 font-medium">
        {hint.secret ? (
          <ShieldAlert className="size-3.5 text-amber-600 dark:text-amber-400" />
        ) : (
          <Sparkles className="size-3.5 text-primary" />
        )}
        This looks like {hint.secret ?? (hint.kind && PASTE_LABELS[hint.kind])}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        {hint.secret ? (
          <>
            <Button type="button" size="sm" className="h-7 text-xs" onClick={undoPaste}>
              Undo paste
            </Button>
            {!isDiskFile(fileId) && (
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={lockNote}>
                Lock this note
              </Button>
            )}
          </>
        ) : (
          actions.map((action, i) => (
            <Button
              key={action.label}
              type="button"
              size="sm"
              variant={i === 0 ? "default" : "outline"}
              className="h-7 text-xs"
              title={i === 0 ? "Ctrl+Enter" : undefined}
              onClick={() => void run(action)}
            >
              {action.label}
            </Button>
          ))
        )}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-7"
          aria-label="Dismiss"
          title="Dismiss (Esc)"
          onClick={onHide}
        >
          <X className="size-3.5" />
        </Button>
      </span>
    </div>
  );
}
