"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSnippetsStore } from "@/store/snippetsStore";
import { InsertSnippet } from "./InsertSnippet";
import { SaveSnippet } from "./SaveSnippet";

export function SnippetsDialog() {
  const mode = useSnippetsStore((s) => s.mode);
  const close = useSnippetsStore((s) => s.close);

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="max-h-[85dvh] overflow-y-auto sm:max-w-xl"
        // The editor takes the focus back itself after inserting.
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{mode === "save" ? "Save as snippet" : "Insert snippet"}</DialogTitle>
          <DialogDescription>
            {mode === "save"
              ? "Saved as a normal note in your Snippets folder. Write {{host}} where you want to be asked for a value."
              : "Search your Snippets folder by name, tag or text."}
          </DialogDescription>
        </DialogHeader>
        {mode === "insert" && <InsertSnippet onDone={close} />}
        {mode === "save" && <SaveSnippet onDone={close} />}
      </DialogContent>
    </Dialog>
  );
}
