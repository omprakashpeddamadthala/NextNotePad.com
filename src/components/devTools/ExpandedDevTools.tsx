"use client";

import { useDevToolsStore } from "@/store/devToolsStore";
import { useUIStore } from "@/store/uiStore";
import { DevToolsHubView } from "./DevToolsHubView";

/** The tools in the editor area, for text that is hard to read in the narrow side panel. */
export function ExpandedDevTools() {
  const setExpanded = useDevToolsStore((s) => s.setExpanded);
  const setToolsRailVisible = useUIStore((s) => s.setToolsRailVisible);

  return (
    // data-expanded hides Insert, because the note is not open behind this view.
    <div data-expanded className="h-full">
      <DevToolsHubView
        docked
        expanded
        onExpandedChange={setExpanded}
        onClose={() => {
          setExpanded(false);
          setToolsRailVisible(false);
        }}
      />
    </div>
  );
}
