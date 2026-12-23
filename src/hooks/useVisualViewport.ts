"use client";

import { useEffect, useRef, useState } from "react";

interface VisualViewportState {
  /** Exact height of the visual viewport in px, or null before hydration / on desktop. */
  height: number | null;
  /** True when the on-screen virtual keyboard appears to be open. */
  keyboardOpen: boolean;
}

const KEYBOARD_THRESHOLD_PX = 110;

/**
 * Tracks `window.visualViewport` on mobile devices so the editor shell and
 * accessory bar stay cleanly framed above the on-screen keyboard on both iOS
 * Safari (which keeps `100dvh` full-height) and Android Chrome.
 */
export function useVisualViewport(enabled: boolean): VisualViewportState {
  const [state, setState] = useState<VisualViewportState>({
    height: null,
    keyboardOpen: false,
  });
  const maxHeightRef = useRef<{ width: number; height: number } | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const vv = window.visualViewport;

    const update = () => {
      const currentWidth = Math.round(vv?.width ?? window.innerWidth);
      const currentHeight = Math.round(vv?.height ?? window.innerHeight);

      if (
        !maxHeightRef.current ||
        Math.abs(maxHeightRef.current.width - currentWidth) > 40 ||
        currentHeight > maxHeightRef.current.height
      ) {
        maxHeightRef.current = { width: currentWidth, height: currentHeight };
      }

      const baseline = Math.max(window.innerHeight, maxHeightRef.current.height);
      const keyboardOpen = baseline - currentHeight > KEYBOARD_THRESHOLD_PX;

      setState((prev) =>
        prev.height === currentHeight && prev.keyboardOpen === keyboardOpen
          ? prev
          : { height: currentHeight, keyboardOpen },
      );

      // Prevent iOS Safari from scrolling the outer body when keyboard opens.
      if (keyboardOpen && window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);

    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [enabled]);

  if (!enabled) return { height: null, keyboardOpen: false };
  return state;
}
