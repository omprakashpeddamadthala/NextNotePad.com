import { toast } from "sonner";
import * as modelRegistry from "@/lib/monaco/modelRegistry";
import { getActiveRepository } from "@/services/storage/activeRepository";

export type ClipboardReadResult =
  | { ok: true; text: string }
  | { ok: false; reason: "empty" | "denied" | "unsupported" };

/** Latest text of a note: the open editor model if there is one, otherwise the saved copy. */
export async function readNoteContent(fileId: string): Promise<string> {
  const model = modelRegistry.getModel(fileId);
  if (model) return model.getValue();
  return getActiveRepository().readFileContent(fileId);
}

/** Fallback copy path for mobile webviews or non-HTTPS origins where navigator.clipboard is blocked. */
function copyViaTextareaFallback(text: string): boolean {
  if (typeof document === "undefined") return false;
  const active = document.activeElement as HTMLElement | null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.fontSize = "16px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  let ok = false;
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
    if (active && typeof active.focus === "function") {
      try {
        active.focus({ preventScroll: true });
      } catch {
        // Ignore focus restoration errors on detached nodes.
      }
    }
  }
  return ok;
}

export async function copyText(
  text: string,
  successMessage?: string,
): Promise<boolean> {
  let copied = false;
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = copyViaTextareaFallback(text);
    }
  } else {
    copied = copyViaTextareaFallback(text);
  }

  if (copied) {
    navigator.vibrate?.(8);
    if (successMessage) toast.success(successMessage);
    return true;
  }

  toast.error("Couldn't copy. Your browser blocked clipboard access.");
  return false;
}

export async function readClipboardText(): Promise<ClipboardReadResult> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
    return { ok: false, reason: "unsupported" };
  }
  try {
    const text = await navigator.clipboard.readText();
    if (!text) return { ok: false, reason: "empty" };
    return { ok: true, text };
  } catch {
    return { ok: false, reason: "denied" };
  }
}

export async function copyNote(fileId: string): Promise<boolean> {
  try {
    const content = await readNoteContent(fileId);
    return await copyText(content, "Note copied");
  } catch {
    toast.error("Couldn't read this note to copy it.");
    return false;
  }
}
