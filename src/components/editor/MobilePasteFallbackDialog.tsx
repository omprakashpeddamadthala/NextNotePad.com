"use client";

import { useState } from "react";
import { ClipboardPaste } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

interface MobilePasteFallbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (text: string) => void;
}

/**
 * Fallback paste sheet shown only when the mobile browser blocks
 * `navigator.clipboard.readText()`. Pasting into the box immediately inserts.
 */
export function MobilePasteFallbackDialog({
  open,
  onOpenChange,
  onInsert,
}: MobilePasteFallbackDialogProps) {
  const [draft, setDraft] = useState("");

  function submit(text: string) {
    if (!text) return;
    onInsert(text);
    setDraft("");
    onOpenChange(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setDraft("");
        onOpenChange(next);
      }}
    >
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="bg-popover gap-0 rounded-t-3xl p-0"
      >
        <div className="bg-muted-foreground/25 mx-auto mt-2.5 h-1 w-10 rounded-full" />
        <SheetHeader className="px-5 pt-3 pb-2">
          <SheetTitle className="flex items-center gap-2 text-base">
            <ClipboardPaste className="text-primary size-4" />
            Paste text
          </SheetTitle>
          <p className="text-muted-foreground text-xs">
            Your browser blocks one-tap clipboard reading. Tap the box below,
            choose Paste, and it inserts automatically.
          </p>
        </SheetHeader>

        <div className="space-y-3 px-5 pt-1 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={(e) => {
              const pasted = e.clipboardData?.getData("text/plain");
              if (pasted) {
                e.preventDefault();
                submit(pasted);
              }
            }}
            placeholder="Tap here, then tap Paste…"
            rows={3}
            className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary w-full resize-none rounded-2xl border p-3 text-base outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="h-10 rounded-xl px-4"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!draft}
              className="h-10 rounded-xl px-5"
              onClick={() => submit(draft)}
            >
              Insert text
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
