"use client";

import * as React from "react";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const MAX_TILT_DEG = 4;

function tiltTowardsPointer(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const card = event.currentTarget;
  const { left, top, width, height } = card.getBoundingClientRect();
  const x = (event.clientX - left) / width - 0.5;
  const y = (event.clientY - top) / height - 0.5;
  card.style.setProperty("--tilt-x", `${(-y * 2 * MAX_TILT_DEG).toFixed(2)}deg`);
  card.style.setProperty("--tilt-y", `${(x * 2 * MAX_TILT_DEG).toFixed(2)}deg`);
}

function resetTilt(event: React.PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--tilt-x");
  event.currentTarget.style.removeProperty("--tilt-y");
}

/**
 * A large card that leans a few degrees towards the mouse. The movement itself
 * lives in globals.css (.np-tilt), which turns it off for touch screens and
 * "reduce motion". Pass `asChild` to tilt an existing button or link.
 */
export function TiltCard({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div";

  return (
    <Comp
      {...props}
      className={cn("np-tilt", className)}
      onPointerMove={tiltTowardsPointer}
      onPointerLeave={resetTilt}
    />
  );
}
