"use client";

import { Trash2, RotateCcw, XCircle, Folder, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useTrashStore } from "@/store/trashStore";
import {
  restoreFromTrash,
  permanentlyDelete,
  emptyTrash,
} from "@/services/fileOperations";

function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function RecycleBinPanel() {
  const entries = useTrashStore((s) => s.entries);

  if (entries.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2.5 px-5 py-8 text-center">
        <div className="bg-muted/70 text-muted-foreground ring-border/60 flex size-10 items-center justify-center rounded-xl ring-1">
          <Trash2 className="size-4.5" />
        </div>
        <div>
          <p className="text-foreground text-xs font-semibold">Recycle bin is empty</p>
          <p className="text-muted-foreground mt-0.5 text-[11px] leading-relaxed">
            Deleted notes and folders appear here so you can restore them anytime.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-border/70 flex items-center justify-between border-b px-2.5 py-1.5">
        <span className="text-muted-foreground text-[11px] font-medium">
          {entries.length} deleted item{entries.length === 1 ? "" : "s"}
        </span>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 text-xs"
            >
              <Trash2 className="size-3.5" /> Empty Bin
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Empty Recycle Bin?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes all {entries.length} item
                {entries.length === 1 ? "" : "s"} in the recycle bin. This
                can&apos;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => void emptyTrash()}>
                Empty Recycle Bin
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <div className="np-scrollbar min-h-0 flex-1 overflow-y-auto divide-y divide-border/50">
        {entries.map((entry) => {
          const isFolder = entry.node.type === "folder";
          const Icon = isFolder ? Folder : FileText;
          return (
            <div
              key={entry.node.id}
              className="hover:bg-accent/45 flex items-center gap-2.5 px-2.5 py-2 text-xs transition-colors"
            >
              <Icon
                className={`size-4 shrink-0 ${
                  isFolder ? "text-amber-500/85" : "text-muted-foreground"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-foreground truncate font-medium">
                  {entry.node.name}
                </div>
                <div className="text-muted-foreground truncate text-[11px]">
                  {entry.node.path} · {formatRelativeTime(entry.deletedAt)}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Restore ${entry.node.name}`}
                title="Restore"
                onClick={() => restoreFromTrash(entry.node.id)}
              >
                <RotateCcw className="size-3.5" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Permanently delete ${entry.node.name}`}
                    title="Delete Permanently"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <XCircle className="size-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Permanently delete &quot;{entry.node.name}&quot;?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This can&apos;t be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => void permanentlyDelete(entry.node.id)}
                    >
                      Delete Permanently
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          );
        })}
      </div>
    </div>
  );
}
