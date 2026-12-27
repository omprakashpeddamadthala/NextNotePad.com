"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDialogStore } from "@/store/dialogStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { exportWorkspaceZip, importWorkspaceZip } from "@/services/exportImport/zipService";

export function ExportImportDialog() {
  const open = useDialogStore((s) => s.open.exportImport);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  const setOpen = (v: boolean) => setDialogOpen("exportImport", v);
  const nodes = useWorkspaceStore((s) => s.nodes);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    setBusy(true);
    try {
      const count = await exportWorkspaceZip(nodes);
      toast.success(`Exported ${count} file${count === 1 ? "" : "s"} to a .zip download.`);
    } catch {
      toast.error("Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleImportFile(file: File) {
    setBusy(true);
    try {
      const { filesImported } = await importWorkspaceZip(file);
      toast.success(`Imported ${filesImported} file${filesImported === 1 ? "" : "s"}.`);
      setOpen(false);
    } catch {
      toast.error("Import failed — is this a valid .zip file?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export / Import Workspace</DialogTitle>
          <DialogDescription>
            Export your entire workspace as a .zip, or import files from one — folder structure is
            preserved.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="border-border/70 bg-muted/30 shadow-raised flex items-center justify-between gap-4 rounded-xl border p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                <Download className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">Export Workspace</p>
                <p className="text-muted-foreground text-xs">
                  Download every file as a .zip archive.
                </p>
              </div>
            </div>
            <Button size="sm" className="shrink-0" disabled={busy} onClick={() => void handleExport()}>
              <Download className="size-4" /> Export
            </Button>
          </div>
          <div className="border-border/70 bg-muted/30 shadow-raised flex items-center justify-between gap-4 rounded-xl border p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="bg-muted text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                <Upload className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">Import Workspace</p>
                <p className="text-muted-foreground text-xs">
                  Merge files from a .zip into this workspace.
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" className="shrink-0" disabled={busy} onClick={() => fileInputRef.current?.click()}>
              <Upload className="size-4" /> Import…
            </Button>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImportFile(file);
            e.target.value = "";
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
