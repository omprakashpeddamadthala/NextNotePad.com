"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useDevToolsStore } from "@/store/devToolsStore";
import { DevToolsHubView } from "./DevToolsHubView";

/** Phones only: wider screens show the same tools in the docked panel. */
export function DevToolsDialog() {
  const isOpen = useDevToolsStore((s) => s.isOpen);
  const setOpen = useDevToolsStore((s) => s.setOpen);

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="h-[min(760px,92dvh)] max-h-[92dvh] max-w-[calc(100%-1rem)] gap-0 overflow-hidden rounded-2xl border-border/80 bg-card/95 p-0 shadow-top backdrop-blur-2xl sm:max-w-5xl lg:max-w-6xl"
      >
        <DialogTitle className="sr-only">Developer Tools Hub</DialogTitle>
        <DevToolsHubView onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
