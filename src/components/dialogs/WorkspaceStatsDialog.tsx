"use client";

import { useEffect, useState } from "react";
import { FileText, Folder, HardDrive, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDialogStore } from "@/store/dialogStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { useTrashStore } from "@/store/trashStore";
import { countNodes, isInternalGoalsNode } from "@/lib/utils/treeUtils";
import { formatBytes } from "@/lib/utils/formatBytes";
import { estimateStorageUsage, type StorageEstimate } from "@/services/storage/workspaceRepository";

export function WorkspaceStatsDialog() {
  const open = useDialogStore((s) => s.open.workspaceStats);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);
  const nodes = useWorkspaceStore((s) => s.nodes);
  const trashCount = useTrashStore((s) => s.entries.length);
  const [estimate, setEstimate] = useState<StorageEstimate | null>(null);

  useEffect(() => {
    if (open) void estimateStorageUsage().then(setEstimate);
  }, [open]);

  const stats = countNodes(nodes);
  const totalBytes = Object.values(nodes).reduce(
    (sum, n) =>
      sum + (n.type === "file" && !n.deleted && !isInternalGoalsNode(nodes, n) ? n.size : 0),
    0,
  );
  const usagePct =
    estimate && estimate.quota > 0
      ? Math.min(100, Math.max(1, (estimate.usage / estimate.quota) * 100))
      : null;

  return (
    <Dialog open={open} onOpenChange={(v) => setDialogOpen("workspaceStats", v)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Workspace Statistics</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="border-border/70 bg-muted/35 shadow-raised rounded-xl border p-3">
            <div className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-medium">
              <FileText className="size-3.5 text-primary" />
              Files
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
              {stats.files}
            </div>
          </div>
          <div className="border-border/70 bg-muted/35 shadow-raised rounded-xl border p-3">
            <div className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-medium">
              <Folder className="size-3.5 text-amber-500" />
              Folders
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
              {stats.folders}
            </div>
          </div>
          <div className="border-border/70 bg-muted/35 shadow-raised rounded-xl border p-3">
            <div className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-medium">
              <HardDrive className="size-3.5 text-emerald-500" />
              Content size
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
              {formatBytes(totalBytes)}
            </div>
          </div>
          <div className="border-border/70 bg-muted/35 shadow-raised rounded-xl border p-3">
            <div className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-medium">
              <Trash2 className="size-3.5 text-muted-foreground" />
              Recycle Bin
            </div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
              {trashCount}
            </div>
          </div>
        </div>

        {estimate && (
          <div className="border-border/70 bg-muted/25 space-y-2 rounded-xl border p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground font-medium">Browser storage</span>
              <span className="font-mono tabular-nums">
                {formatBytes(estimate.usage)} / {formatBytes(estimate.quota)}
              </span>
            </div>
            {usagePct !== null && (
              <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full rounded-full transition-all"
                  style={{ width: `${usagePct}%` }}
                />
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
