import { useAuthStore } from "@/store/authStore";
import { useMultiWorkspaceStore } from "@/store/multiWorkspaceStore";

/** The open workspace's name. Until it is known this says so, because a made-up name looks like another workspace. */
export function useWorkspaceName(): string {
  const guest = useAuthStore((s) => s.status === "guest");
  const settled = useAuthStore((s) => s.workspaceReady);
  const name = useMultiWorkspaceStore((s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId)?.name);
  const failed = useMultiWorkspaceStore((s) => Boolean(s.loadError));
  if (guest) return "Guest workspace";
  return name ?? (settled || failed ? "Workspace" : "Loading…");
}
