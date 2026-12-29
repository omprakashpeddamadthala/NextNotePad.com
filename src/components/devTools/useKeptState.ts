import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

// Memory only, on purpose: people paste tokens and secrets into these tools.
const kept = new Map<string, unknown>();

/** useState that remembers its value when a tool is closed, until the page reloads. */
export function useKeptState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(kept.has(key) ? (kept.get(key) as T) : initial);
  useEffect(() => {
    kept.set(key, value);
  }, [key, value]);
  return [value, setValue];
}
