"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useDevToolsStore } from "@/store/devToolsStore";
import { DevToolsHubView } from "./DevToolsHubView";

export function DevToolsDialog() {
  const isOpen = useDevToolsStore((s) => s.isOpen);
  const setOpen = useDevToolsStore((s) => s.setOpen);

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92dvh] h-[760px] max-w-[calc(100%-1.5rem)] sm:max-w-5xl lg:max-w-6xl gap-0 p-0 overflow-hidden rounded-2xl border-border/80 bg-card/95 shadow-2xl backdrop-blur-2xl"
      >
        <DialogTitle className="sr-only">Developer Tools Hub</DialogTitle>
        <DevToolsHubView onCloseModal={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
