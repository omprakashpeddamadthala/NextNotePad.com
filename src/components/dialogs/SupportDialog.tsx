"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Heart,
  Copy,
  Check,
  ExternalLink,
  Send,
  Wallet,
  IndianRupee,
  RefreshCw,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SkeletonText } from "@/components/ui/skeleton";
import { useDialogStore } from "@/store/dialogStore";
import { fetchJson } from "@/lib/api/fetchJson";
import type { SupportConfigDto } from "@/lib/support/supportConfig";
import {
  buildTelegramUrl,
  buildUpiPaymentUrl,
  normalizeUpiAmount,
} from "@/lib/support/upiLink";
import { cn } from "@/lib/utils";

const PRESET_AMOUNTS = ["50", "100", "200", "500"] as const;

export function SupportDialog() {
  const open = useDialogStore((s) => s.open.support);
  const setDialogOpen = useDialogStore((s) => s.setDialogOpen);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [config, setConfig] = useState<SupportConfigDto | null>(null);
  const [selectedUpiId, setSelectedUpiId] = useState<string>("");
  const [amount, setAmount] = useState<string>("100");
  const [qrState, setQrState] = useState<{ url: string; dataUrl: string } | null>(null);
  const [copiedField, setCopiedField] = useState<"upi" | "telegram" | null>(null);

  async function loadConfig() {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchJson<SupportConfigDto>("/api/support", {
        action: "Load support details",
        background: true,
      });
      setConfig(data);
      setSelectedUpiId((prev) => {
        if (prev && data.upis.some((u) => u.upiId === prev)) return prev;
        return data.upis[0]?.upiId ?? "";
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetchJson<SupportConfigDto>("/api/support", {
      action: "Load support details",
      background: true,
    })
      .then((data) => {
        if (!active) return;
        setConfig(data);
        setError(false);
        setSelectedUpiId((prev) => {
          if (prev && data.upis.some((u) => u.upiId === prev)) return prev;
          return data.upis[0]?.upiId ?? "";
        });
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const activeUpi = useMemo(() => {
    if (!config || config.upis.length === 0) return null;
    return config.upis.find((u) => u.upiId === selectedUpiId) ?? config.upis[0];
  }, [config, selectedUpiId]);

  const normalizedAmount = useMemo(() => normalizeUpiAmount(amount), [amount]);
  const amountError =
    amount.trim() !== "" && normalizedAmount === null
      ? "Enter a valid amount between ₹1 and ₹1,00,000"
      : null;

  const upiUrl = useMemo(() => {
    if (!activeUpi) return null;
    return buildUpiPaymentUrl({
      upiId: activeUpi.upiId,
      payeeName: activeUpi.label,
      amount: normalizedAmount,
    });
  }, [activeUpi, normalizedAmount]);

  useEffect(() => {
    if (!open || !upiUrl) return;
    let cancelled = false;
    QRCode.toDataURL(upiUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrState({ url: upiUrl, dataUrl });
      })
      .catch(() => {
        if (!cancelled) setQrState(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, upiUrl]);

  const qrDataUrl = upiUrl && qrState?.url === upiUrl ? qrState.dataUrl : null;

  async function copyText(value: string, field: "upi" | "telegram", label: string) {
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
      <DialogContent className="sm:max-w-md gap-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500">
              <Heart className="size-4" />
            </span>
            Support NextNotePad Developer
          </DialogTitle>
          <DialogDescription>
            NextNotePad.com is free to use. You can support development via UPI or reach out on Telegram.
          </DialogDescription>
        </DialogHeader>

        {(loading || (!config && !error)) ? (
          <div className="py-4">
            <SkeletonText lines={5} />
          </div>
        ) : error && !config ? (
          <div className="rounded-lg border border-border/70 bg-muted/30 p-4 text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              Couldn&apos;t load payment details right now.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadConfig()}
              className="gap-1.5 text-xs cursor-pointer"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {activeUpi && upiUrl ? (
              <div className="rounded-xl border border-border/80 bg-muted/25 p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Wallet className="size-3.5 text-primary" />
                    Pay via UPI
                  </span>
                  {activeUpi.label && (
                    <span className="text-[11px] text-muted-foreground truncate max-w-44">
                      {activeUpi.label}
                    </span>
                  )}
                </div>

                {config && config.upis.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {config.upis.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedUpiId(u.upiId)}
                        className={cn(
                          "rounded-md border px-2 py-1 text-[11px] font-mono transition-colors cursor-pointer",
                          u.upiId === activeUpi.upiId
                            ? "border-primary bg-primary/10 text-primary font-semibold"
                            : "border-border/70 bg-background text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {u.upiId}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="support-upi-amount" className="text-xs font-medium">
                      Amount (INR)
                    </Label>
                    <button
                      type="button"
                      onClick={() => setAmount("")}
                      className={cn(
                        "text-[11px] underline-offset-2 cursor-pointer",
                        amount === ""
                          ? "text-primary font-medium underline"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Open amount
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {PRESET_AMOUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(preset)}
                        className={cn(
                          "rounded-md border py-1.5 text-xs font-medium transition-colors cursor-pointer",
                          amount === preset
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border/70 bg-background hover:bg-accent text-foreground",
                        )}
                      >
                        ₹{preset}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <IndianRupee className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      id="support-upi-amount"
                      type="text"
                      inputMode="decimal"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Enter custom amount (optional)"
                      className="pl-7 text-xs bg-background font-mono"
                    />
                  </div>
                  {amountError && (
                    <p className="text-destructive text-[11px]">{amountError}</p>
                  )}
                </div>

                <div className="flex flex-col items-center gap-2.5 pt-1">
                  {qrDataUrl && (
                    <div className="rounded-xl border border-border/70 bg-white p-2.5 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrDataUrl}
                        alt={`UPI QR code for ${activeUpi.upiId}`}
                        width={176}
                        height={176}
                        className="size-44 block"
                      />
                    </div>
                  )}
                  <p className="text-[11px] text-muted-foreground text-center">
                    Scan with GPay, PhonePe, Paytm, BHIM, or any UPI app
                    {normalizedAmount ? ` to pay ₹${normalizedAmount}` : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2">
                  <span className="font-mono text-xs font-semibold truncate">
                    {activeUpi.upiId}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void copyText(activeUpi.upiId, "upi", "UPI ID")}
                    className="h-7 gap-1 px-2 text-xs shrink-0 cursor-pointer"
                  >
                    {copiedField === "upi" ? (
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

                <Button asChild className="w-full gap-2 text-xs font-semibold">
                  <a href={upiUrl}>
                    <IndianRupee className="size-3.5" />
                    {normalizedAmount
                      ? `Pay ₹${normalizedAmount} via UPI App`
                      : "Open UPI App"}
                  </a>
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                No UPI ID is currently configured. You can still contact the developer below.
              </div>
            )}

            {config?.telegram && (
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
                        void copyText(config.telegram!, "telegram", "Telegram handle")
                      }
                      className="font-mono font-medium text-foreground hover:text-primary cursor-pointer"
                      title="Copy Telegram handle"
                    >
                      {config.telegram}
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
                    href={buildTelegramUrl(config.telegram)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Message
                    <ExternalLink className="size-3" />
                  </a>
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
