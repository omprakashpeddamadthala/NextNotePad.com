"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ThemeApplier } from "./ThemeApplier";
import { ServiceWorkerRegistration } from "./ServiceWorkerRegistration";
import { AppLockManager } from "@/components/lock/AppLockManager";
import { PwaWindowFit } from "@/components/pwa/PwaWindowFit";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={400}>
        <ThemeApplier />
        <ServiceWorkerRegistration />
        <PwaWindowFit />
        <AppLockManager />
        {children}
        <Toaster
          position="bottom-right"
          mobileOffset={{ bottom: 76, left: 12, right: 12 }}
          richColors
          closeButton
        />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
