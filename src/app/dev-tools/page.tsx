import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DevToolsHubView } from "@/components/devTools/DevToolsHubView";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Developer Tools Hub — Free, Browser-Local",
  description:
    "All-in-one browser-local developer tools: JSON/YAML/XML/SQL formatters, Regex tester, JWT decoder & signer, cURL converter, Subnet calculator, Cron helper & more.",
};

export default function DevToolsPage() {
  return (
    // data-standalone hides the buttons that need an open editor.
    <div data-standalone className="flex h-full flex-col bg-background text-foreground">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-border/70 px-4 text-xs bg-card/60">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Editor
        </Link>
        <span className="font-semibold text-foreground">NextNotePad.com · Developer Tools</span>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <DevToolsHubView />
      </div>
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
