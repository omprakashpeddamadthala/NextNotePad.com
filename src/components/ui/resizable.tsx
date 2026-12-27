"use client";

import * as ResizablePrimitive from "react-resizable-panels";

import { cn } from "@/lib/utils";

function ResizablePanelGroup({
  className,
  ...props
}: ResizablePrimitive.GroupProps) {
  return (
    <ResizablePrimitive.Group
      data-slot="resizable-panel-group"
      className={cn(
        "flex h-full w-full aria-[orientation=vertical]:flex-col",
        className,
      )}
      {...props}
    />
  );
}

function ResizablePanel({ ...props }: ResizablePrimitive.PanelProps) {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

function ResizableHandle({
  withHandle,
  gutter,
  className,
  ...props
}: ResizablePrimitive.SeparatorProps & {
  withHandle?: boolean;
  /** Leaves a visible gap between two raised panels instead of a 1px line. */
  gutter?: boolean;
}) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        "bg-border/70 focus-visible:ring-ring/30 group relative z-10 flex items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none",
        "after:absolute after:content-['']",
        "aria-[orientation=vertical]:hover:bg-primary/60 aria-[orientation=vertical]:active:bg-primary aria-[orientation=vertical]:h-full aria-[orientation=vertical]:w-px aria-[orientation=vertical]:cursor-col-resize aria-[orientation=vertical]:after:inset-y-0 aria-[orientation=vertical]:after:-inset-x-1",
        "aria-[orientation=horizontal]:hover:bg-primary/60 aria-[orientation=horizontal]:active:bg-primary aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:cursor-row-resize aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:-inset-y-1",
        gutter &&
          "bg-transparent aria-[orientation=horizontal]:h-2 aria-[orientation=horizontal]:hover:bg-transparent aria-[orientation=horizontal]:active:bg-transparent aria-[orientation=vertical]:w-2 aria-[orientation=vertical]:hover:bg-transparent aria-[orientation=vertical]:active:bg-transparent",
        className,
      )}
      {...props}
    >
      {withHandle && (
        <div className="bg-primary/70 z-10 flex h-7 w-1 shrink-0 rounded-full opacity-0 shadow-raised transition-opacity duration-150 group-hover:opacity-100 group-aria-[orientation=horizontal]:h-1 group-aria-[orientation=horizontal]:w-7" />
      )}
    </ResizablePrimitive.Separator>
  );
}

export { ResizableHandle, ResizablePanel, ResizablePanelGroup };
