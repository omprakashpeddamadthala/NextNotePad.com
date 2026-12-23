"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ThemeApplier } from "./ThemeApplier";
import { ServiceWorkerRegistration } from "./ServiceWorkerRegistration";
import { AppLockManager } from "@/components/lock/AppLockManager";
import { PwaWindowFit } from "@/components/pwa/PwaWindowFit";
import { useIsMobile } from "@/hooks/useMediaQuery";

export function AppProviders({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile();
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
          position={isMobile ? "top-center" : "bottom-right"}
          mobileOffset={{ top: 64, left: 16, right: 16 }}
          richColors
          closeButton
        />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
