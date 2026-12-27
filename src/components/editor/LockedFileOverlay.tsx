"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, Unlock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { unlockSingleFile } from "@/services/fileLock";
import { useWorkspaceStore } from "@/store/workspaceStore";

export function LockedFileOverlay({ fileId }: { fileId: string }) {
  const fileName = useWorkspaceStore((s) => s.nodes[fileId]?.name);
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!passphrase || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await unlockSingleFile(fileId, passphrase);
      if (result.status === "wrong-passphrase") setError("Incorrect passphrase.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-background/95 absolute inset-0 z-10 flex items-center justify-center p-4 sm:p-6">
      <div className="border-border/80 bg-card w-full max-w-xs rounded-2xl border p-6 text-center shadow-floating">
        <div className="bg-primary/10 text-primary ring-primary/20 mx-auto mb-3 flex size-11 items-center justify-center rounded-xl ring-1">
          <Lock className="size-5" />
        </div>
        <h2 className="font-heading text-foreground text-sm font-semibold">
          Note is locked
        </h2>
        <p className="text-muted-foreground mt-1 truncate text-xs">
          {fileName ? `Enter passphrase to unlock "${fileName}"` : "Enter passphrase to unlock this note."}
        </p>
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex flex-col gap-2.5">
          <div className="relative">
            <Input
              type={showPassphrase ? "text" : "password"}
              autoFocus
              placeholder="Passphrase"
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                if (error) setError(null);
              }}
              autoComplete="off"
              className="pr-9"
            />
            <button
              type="button"
              onClick={() => setShowPassphrase((v) => !v)}
              aria-label={showPassphrase ? "Hide passphrase" : "Show passphrase"}
              tabIndex={-1}
              className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex cursor-pointer items-center pr-2.5"
            >
              {showPassphrase ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-destructive text-xs font-medium">
              {error}
            </p>
          )}
          <Button type="submit" size="sm" className="h-9 w-full" disabled={!passphrase || busy}>
            <Unlock className="size-4" />
            {busy ? "Unlocking…" : "Unlock note"}
          </Button>
        </form>
      </div>
    </div>
  );
}
