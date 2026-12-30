import { missingSettings } from "./requiredSettings";

/** Stops the live app at start, instead of running with unsafe sign-ins or failing on the first visitor. */
export function stopWithoutSettings(): void {
  const missing = missingSettings(process.env);
  if (missing.length === 0) return;
  console.error(["[startup] NextNotePad can't start:", ...missing.map((line) => `  - ${line}`)].join("\n"));
  process.exit(1);
}
