"use client";

import { SUPPORT_LINKS } from "@/lib/constants/branding";
import { cn } from "@/lib/utils";

interface BuyMeACoffeeButtonProps {
  size?: "sm" | "md";
  className?: string;
}

export function BuyMeACoffeeButton({
  size = "md",
  className,
}: BuyMeACoffeeButtonProps) {
  return (
    <a
      href={SUPPORT_LINKS.buyMeACoffeeUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Buy me a coffee"
      title="Buy me a coffee"
      className={cn(
        "inline-flex shrink-0 items-center transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/40 rounded-md",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SUPPORT_LINKS.buyMeACoffeeButtonImageUrl}
        alt="Buy me a coffee"
        className={cn(
          "block w-auto select-none",
          size === "sm" ? "h-7" : "h-10",
        )}
      />
    </a>
  );
}
