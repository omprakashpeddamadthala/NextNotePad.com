import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

// Memory only, on purpose: people paste tokens and secrets into these tools.
const kept = new Map<string, unknown>();
const listeners = new Map<string, (value: unknown) => void>();

/** Fills a tool's field from outside, whether or not the tool is open. */
export function keepState(key: string, value: unknown): void {
  kept.set(key, value);
  listeners.get(key)?.(value);
}

/** useState that remembers its value when a tool is closed, until the page reloads. */
export function useKeptState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(kept.has(key) ? (kept.get(key) as T) : initial);
  useEffect(() => {
    kept.set(key, value);
  }, [key, value]);
  useEffect(() => {
    listeners.set(key, setValue as (value: unknown) => void);
    return () => {
      listeners.delete(key);
    };
  }, [key]);
  return [value, setValue];
}
