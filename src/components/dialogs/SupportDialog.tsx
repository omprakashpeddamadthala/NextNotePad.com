"use client";

import { useState } from "react";
import {
  Heart,
  Coffee,
  Copy,
  Check,
  ExternalLink,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDialogStore } from "@/store/dialogStore";
import { SUPPORT_LINKS } from "@/lib/constants/branding";
import { BuyMeACoffeeButton } from "@/components/support/BuyMeACoffeeButton";

export function SupportDialog() {
  const open = useDialogStore((s) => s.open.support);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);

  const [copiedField, setCopiedField] = useState<"coffee" | "telegram" | null>(null);

  async function copyText(value: string, field: "coffee" | "telegram", label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(`${label} copied`);
      setTimeout(() => setCopiedField((c) => (c === field ? null : c)), 1500);
    } catch {
      toast.error(`Couldn't copy ${label.toLowerCase()}.`);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => setDialogOpen("support", v)}>
      <DialogContent className="gap-4 overflow-hidden sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500">
              <Heart className="size-4" />
            </span>
            Support NextNotePad Developer
          </DialogTitle>
          <DialogDescription>
            NextNotePad.com is free to use. You can support development with a coffee or reach out on Telegram.
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-3.5">
          <div className="min-w-0 space-y-3 rounded-xl border border-border/80 bg-muted/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Coffee className="size-3.5 shrink-0 text-amber-500" />
                Buy Me a Coffee
              </span>
              <span className="text-[11px] text-muted-foreground">
                One-time or monthly support
              </span>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Enjoying NextNotePad? Buying a coffee helps keep the app fast, free, and actively maintained.
            </p>

            <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-mono text-xs font-medium">
                {SUPPORT_LINKS.buyMeACoffeeUrl.replace(/^https?:\/\//, "")}
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  void copyText(
                    SUPPORT_LINKS.buyMeACoffeeUrl,
                    "coffee",
                    "Buy Me a Coffee link",
                  )
                }
                className="h-7 gap-1 px-2 text-xs shrink-0 cursor-pointer"
              >
                {copiedField === "coffee" ? (
                  <>
                    <Check className="size-3.5 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <div className="flex justify-center pt-1">
              <BuyMeACoffeeButton size="md" />
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                <Send className="size-3.5 text-sky-500 shrink-0" />
                Contact Developer
              </div>
              <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                <span>Telegram:</span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      SUPPORT_LINKS.telegramHandle,
                      "telegram",
                      "Telegram handle",
                    )
                  }
                  className="font-mono font-medium text-foreground hover:text-primary cursor-pointer"
                  title="Copy Telegram handle"
                >
                  {SUPPORT_LINKS.telegramHandle}
                </button>
              </div>
            </div>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs shrink-0"
            >
              <a
                href={SUPPORT_LINKS.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Message
                <ExternalLink className="size-3" />
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
