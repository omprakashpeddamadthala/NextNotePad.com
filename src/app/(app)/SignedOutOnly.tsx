"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { hasSignedInHint, useAuthStore } from "@/store/authStore";

const subscribeNever = () => () => {};

/** Rendered on the server for visitors and search engines, then removed for signed-in users. */
export function SignedOutOnly({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const hint = useSyncExternalStore(subscribeNever, hasSignedInHint, () => false);
  const signedIn = status === "authenticated" || (status === "loading" && hint);
  return signedIn ? null : children;
}
