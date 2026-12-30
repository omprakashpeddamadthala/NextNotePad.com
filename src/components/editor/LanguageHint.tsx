"use client";

import { FileCode2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES } from "@/lib/constants/languages";
import { setFileLanguage } from "@/services/fileOperations";

interface LanguageHintProps {
  fileId: string;
  language: string;
  onDismiss: () => void;
}

/** Offers highlighting for a note whose name has no extension but whose text is clearly code. */
export function LanguageHint({ fileId, language, onDismiss }: LanguageHintProps) {
  const label = LANGUAGES.find((l) => l.id === language)?.label ?? language;
  return (
    <div
      role="status"
      className="animate-in fade-in slide-in-from-bottom-2 absolute inset-x-3 bottom-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-border/70 bg-popover px-3 py-2 text-xs text-popover-foreground shadow-floating duration-150"
    >
      <span className="flex items-center gap-1.5 font-medium">
        <FileCode2 className="size-3.5 text-primary" />
        This note looks like {label}
      </span>
      <span className="flex items-center gap-1.5">
        <Button type="button" size="sm" className="h-7 text-xs" onClick={() => setFileLanguage(fileId, language)}>
          Highlight as {label}
        </Button>
        <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Dismiss" onClick={onDismiss}>
          <X className="size-3.5" />
        </Button>
      </span>
    </div>
  );
}
