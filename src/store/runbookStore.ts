import { create } from "zustand";
import type { Environment } from "@/services/runbooks/environments";

interface RunbookState {
  /** Not saved on purpose: nobody should come back the next day to a runbook that is still set to production. */
  environment: Environment | null;
  setEnvironment: (environment: Environment | null) => void;
}

export const useRunbookStore = create<RunbookState>()((set) => ({
  environment: null,
  setEnvironment: (environment) => set({ environment }),
}));
