"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Heart,
  Plus,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  Send,
  Save,
  Copy,
  Check,
  Wallet,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SkeletonText } from "@/components/ui/skeleton";
import { ApiError, fetchJson, jsonBody } from "@/lib/api/fetchJson";
import type { SupportConfigDto } from "@/lib/support/supportConfig";
import {
  addSupportUpiSchema,
  updateSupportContactSchema,
} from "@/lib/validation/supportSchemas";

type AddUpiFormValues = z.infer<typeof addSupportUpiSchema>;
type ContactFormValues = { telegram: string };

const contactSchema = z.object({
  telegram: updateSupportContactSchema.shape.telegram.unwrap(),
});

export function AdminSupportSection() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [config, setConfig] = useState<SupportConfigDto | null>(null);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingTelegram, setSavingTelegram] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const upiForm = useForm<AddUpiFormValues>({
    resolver: zodResolver(addSupportUpiSchema),
    mode: "onChange",
    defaultValues: { upiId: "", label: "" },
  });

  const contactForm = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: "onChange",
    defaultValues: { telegram: "" },
  });

  function applyConfig(next: SupportConfigDto) {
    setConfig(next);
    contactForm.reset({ telegram: next.telegram ?? "" });
  }

  useEffect(() => {
    let active = true;
    fetchJson<SupportConfigDto>("/api/admin/support", {
      action: "Load support configuration",
    })
      .then((data) => {
        if (!active) return;
        setConfig(data);
        contactForm.reset({ telegram: data.telegram ?? "" });
        setForbidden(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 403) setForbidden(true);
        else toast.error("Couldn't load support configuration.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contactForm]);

  async function handleAddUpi(values: AddUpiFormValues) {
    setAdding(true);
    try {
      const next = await fetchJson<SupportConfigDto>("/api/admin/support", {
        ...jsonBody("POST", {
          upiId: values.upiId,
          label: values.label?.trim() || null,
        }),
        action: "Add UPI ID",
      });
      applyConfig(next);
      upiForm.reset({ upiId: "", label: "" });
      toast.success(`Added UPI ID ${values.upiId}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        toast.error("That UPI ID is already listed or invalid.");
      } else {
        toast.error("Couldn't add UPI ID.");
      }
    } finally {
      setAdding(false);
    }
  }

  async function handleDeleteUpi(id: string, upiId: string) {
    setDeletingId(id);
    try {
      const next = await fetchJson<SupportConfigDto>(`/api/admin/support/${id}`, {
        method: "DELETE",
        action: "Delete UPI ID",
      });
      applyConfig(next);
      toast.success(`Removed ${upiId}`);
    } catch {
      toast.error("Couldn't delete UPI ID.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSaveTelegram(values: ContactFormValues) {
    setSavingTelegram(true);
    try {
      const next = await fetchJson<SupportConfigDto>("/api/admin/support", {
        ...jsonBody("PUT", {
          telegram: values.telegram.trim() || null,
        }),
        action: "Save Telegram contact",
      });
      applyConfig(next);
      toast.success("Developer Telegram contact updated.");
    } catch {
      toast.error("Couldn't update Telegram contact.");
    } finally {
      setSavingTelegram(false);
    }
  }

  async function copyUpi(id: string, upiId: string) {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      toast.error("Couldn't copy UPI ID.");
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 py-4 max-w-3xl">
        <div className="rounded-xl border border-border/80 bg-card/60 p-5">
          <SkeletonText lines={4} />
        </div>
        <div className="rounded-xl border border-border/80 bg-card/60 p-5">
          <SkeletonText lines={3} />
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-8 text-center max-w-2xl mx-auto my-8">
        <ShieldAlert className="size-10 text-rose-500 mx-auto mb-3 opacity-90" />
        <h4 className="text-base font-semibold text-foreground">Admin Access Required</h4>
        <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1.5 leading-relaxed">
          Support payment UPI IDs and developer contact details are managed by an administrator.
        </p>
      </div>
    );
  }

  if (!config) return null;

  return (
    <div className="space-y-6 max-w-3xl pb-8">
      <div className="rounded-xl border border-border/80 bg-card/60 p-4 sm:p-5 shadow-xs backdrop-blur-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/20 shadow-xs">
              <Heart className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Support Developer &amp; UPI Settings
              </h2>
              <p className="text-xs text-muted-foreground">
                Add or remove UPI IDs shown to visitors and configure your developer Telegram handle
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="size-3.5" /> Admin Authenticated
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border/80 bg-card/60 p-4 sm:p-5 shadow-xs backdrop-blur-xs space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Wallet className="size-4 text-primary" />
              Active UPI Payment IDs
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Users can pay any amount via QR code or UPI deep link using these IDs.
            </p>
          </div>
          <span className="text-[11px] font-mono bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
            {config.upis.length} active
          </span>
        </div>

        {config.upis.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border/80 bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
            No UPI IDs configured right now. Add one below (for example{" "}
            <code className="font-mono text-foreground">9848149507@upi</code>).
          </div>
        ) : (
          <ul className="divide-y divide-border/60 rounded-lg border border-border/80 bg-background/50">
            {config.upis.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-foreground break-all">
                      {item.upiId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyUpi(item.id, item.upiId)}
                      className="text-muted-foreground hover:text-foreground p-1 rounded cursor-pointer"
                      title="Copy UPI ID"
                    >
                      {copiedId === item.id ? (
                        <Check className="size-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                  {item.label && (
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                  )}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={deletingId === item.id}
                  onClick={() => void handleDeleteUpi(item.id, item.upiId)}
                  className="h-7 gap-1.5 text-xs cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  {deletingId === item.id ? "Deleting…" : "Delete"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={upiForm.handleSubmit(handleAddUpi)}
          className="pt-3 border-t border-border/50 space-y-3"
        >
          <p className="text-xs font-semibold text-foreground">Add a UPI ID</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="admin-upi-id" className="text-xs">
                UPI ID
              </Label>
              <Input
                id="admin-upi-id"
                placeholder="9848149507@upi"
                autoComplete="off"
                className="font-mono text-xs bg-background/60"
                {...upiForm.register("upiId")}
              />
              {upiForm.formState.errors.upiId && (
                <p className="text-destructive text-xs">
                  {upiForm.formState.errors.upiId.message}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="admin-upi-label" className="text-xs">
                Payee Name / Label (optional)
              </Label>
              <Input
                id="admin-upi-label"
                placeholder="NextNotePad Developer"
                autoComplete="off"
                className="text-xs bg-background/60"
                {...upiForm.register("label")}
              />
              {upiForm.formState.errors.label && (
                <p className="text-destructive text-xs">
                  {upiForm.formState.errors.label.message}
                </p>
              )}
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={adding}
              className="gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" />
              {adding ? "Adding…" : "Add UPI ID"}
            </Button>
          </div>
        </form>
      </div>

      <form
        onSubmit={contactForm.handleSubmit(handleSaveTelegram)}
        className="rounded-xl border border-border/80 bg-card/60 p-4 sm:p-5 shadow-xs backdrop-blur-xs space-y-4"
      >
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Send className="size-4 text-sky-500" />
            Contact Developer (Telegram)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Shown in the Support &amp; Help menus so users can reach you on Telegram.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admin-telegram" className="text-xs">
            Telegram Username
          </Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              id="admin-telegram"
              placeholder="@nextnotepad"
              autoComplete="off"
              className="font-mono text-xs bg-background/60"
              {...contactForm.register("telegram")}
            />
            <Button
              type="submit"
              size="sm"
              disabled={savingTelegram}
              className="gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
            >
              <Save className="size-3.5" />
              {savingTelegram ? "Saving…" : "Save Telegram"}
            </Button>
          </div>
          {contactForm.formState.errors.telegram && (
            <p className="text-destructive text-xs">
              {contactForm.formState.errors.telegram.message}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
