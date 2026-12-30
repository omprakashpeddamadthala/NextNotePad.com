/** Next.js runs this once when the server starts, and not while building. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    (await import("@/lib/startup/stopWithoutSettings")).stopWithoutSettings();
  }
}
