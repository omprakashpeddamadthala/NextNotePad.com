"use client";

import { useState } from "react";
import { FileText, Link2 } from "lucide-react";
import { findBacklinks } from "@/services/noteLinks/noteLinks";
import { openFileForUser } from "@/services/openFile";
import type { FileNode } from "@/types/file";

/** Notes that link to this one. Read on request, because it looks through every note. */
export function Backlinks({ fileId }: { fileId: string }) {
  const [found, setFound] = useState<{ notes: FileNode[]; failed: number } | "loading" | null>(null);

  if (found === null || found === "loading") {
    return (
      <button
        type="button"
        disabled={found === "loading"}
        onClick={() => {
          setFound("loading");
          void findBacklinks(fileId).then(setFound);
        }}
        className="mt-8 flex cursor-pointer items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default"
      >
        <Link2 className="size-3.5" />
        {found === "loading" ? "Looking through your notes…" : "Show notes that link here"}
      </button>
    );
  }

  return (
    <section className="mt-8 border-t border-border/60 pt-3 text-xs">
      <h2 className="mb-1.5 flex items-center gap-1.5 font-semibold text-muted-foreground">
        <Link2 className="size-3.5" /> Linked from
      </h2>
      {found.notes.length === 0 && (
        <p className="text-muted-foreground">
          No note links here yet. Write <code className="font-mono">[[note name]]</code> in another note.
        </p>
      )}
      <ul>
        {found.notes.map((note) => (
          <li key={note.id}>
            <button
              type="button"
              onClick={() => openFileForUser(note.id)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-accent"
            >
              <FileText className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate font-medium">{note.name}</span>
              <span className="ml-auto truncate text-muted-foreground">{note.path}</span>
            </button>
          </li>
        ))}
      </ul>
      {found.failed > 0 && (
        <p className="mt-1 text-amber-700 dark:text-amber-400">
          {found.failed} note{found.failed === 1 ? "" : "s"} couldn&apos;t be read.
        </p>
      )}
    </section>
  );
}
