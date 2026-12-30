"use client";

import { createElement, useEffect, useState } from "react";
import { ChevronRight, Folder, FolderOpen, Laptop, RefreshCw, X } from "lucide-react";
import { getFileIcon } from "@/lib/fileIcons";
import { cn } from "@/lib/utils";
import {
  closeDiskFolder,
  listDiskFolder,
  loadLastFolder,
  openDiskFile,
  reopenLastFolder,
} from "@/services/disk/diskFiles";
import { useDiskFilesStore } from "@/store/diskFilesStore";

const ROW =
  "flex h-7 w-full cursor-pointer items-center gap-1.5 rounded-md pr-2 text-left text-xs hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none";

/** What is inside one folder. Read when it is opened, so large projects stay fast. */
function DiskFolderEntries({
  folder,
  path,
  depth,
}: {
  folder: FileSystemDirectoryHandle;
  path: string;
  depth: number;
}) {
  const [entries, setEntries] = useState<Awaited<ReturnType<typeof listDiskFolder>> | "failed" | null>(null);
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    listDiskFolder(folder).then(
      (found) => !cancelled && setEntries(found),
      () => !cancelled && setEntries("failed"),
    );
    return () => {
      cancelled = true;
    };
  }, [folder]);

  const indent = { paddingLeft: 8 + depth * 14 };
  if (entries === null) return null;
  if (entries === "failed" || entries.length === 0) {
    return (
      <p className="py-1 text-[11px] text-muted-foreground" style={indent}>
        {entries === "failed" ? "This folder can't be read." : "Empty folder"}
      </p>
    );
  }

  return (
    <ul>
      {entries.map((entry) => {
        const open = openFolders.has(entry.name);
        if (entry.kind === "directory") {
          return (
            <li key={entry.name}>
              <button
                type="button"
                aria-expanded={open}
                style={indent}
                className={ROW}
                onClick={() =>
                  setOpenFolders((prev) => {
                    const next = new Set(prev);
                    if (!next.delete(entry.name)) next.add(entry.name);
                    return next;
                  })
                }
              >
                <ChevronRight className={cn("size-3 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} />
                {createElement(open ? FolderOpen : Folder, { className: "size-3.5 shrink-0 text-amber-500" })}
                <span className="truncate">{entry.name}</span>
              </button>
              {open && <DiskFolderEntries folder={entry} path={`${path}/${entry.name}`} depth={depth + 1} />}
            </li>
          );
        }
        return (
          <li key={entry.name}>
            <button
              type="button"
              style={indent}
              className={ROW}
              onClick={() => void openDiskFile(entry, `${path}/${entry.name}`)}
            >
              <span className="size-3 shrink-0" />
              {createElement(getFileIcon(entry.name), { className: "size-3.5 shrink-0 opacity-75" })}
              <span className="truncate">{entry.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A folder on the user's computer, below their notes. */
export function DiskFolderPanel() {
  const folder = useDiskFilesStore((s) => s.folder);
  const lastFolder = useDiskFilesStore((s) => s.lastFolder);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    void loadLastFolder();
  }, []);

  if (!folder && !lastFolder) return null;

  return (
    <section
      aria-label="Folder on this computer"
      className="flex max-h-[50%] min-h-0 shrink-0 flex-col border-t"
      style={{ borderTopColor: "var(--np-sidebar-border)" }}
    >
      <div className="flex h-8 shrink-0 items-center gap-1.5 pr-1.5 pl-2 text-xs">
        <Laptop className="size-3.5 shrink-0 text-muted-foreground" />
        {folder ? (
          <span className="min-w-0 flex-1 truncate font-semibold" title={`${folder.name} on this computer`}>
            {folder.name}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void reopenLastFolder()}
            className="min-w-0 flex-1 cursor-pointer truncate text-left font-medium text-primary hover:underline"
          >
            Reopen {lastFolder!.name}
          </button>
        )}
        {folder && (
          <button
            type="button"
            aria-label="Read the folder again"
            title="Read the folder again"
            onClick={() => setVersion((v) => v + 1)}
            className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <RefreshCw className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          aria-label="Close folder"
          title="Close folder"
          onClick={() => void closeDiskFolder()}
          className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {folder && (
        <div className="np-scrollbar min-h-0 overflow-y-auto px-1 pb-2">
          <DiskFolderEntries key={version} folder={folder} path={folder.name} depth={0} />
        </div>
      )}
    </section>
  );
}
