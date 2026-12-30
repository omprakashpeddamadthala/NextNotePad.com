import * as diskFiles from "@/services/disk/diskFiles";
import { isDiskFile } from "@/services/disk/diskText";
import { useAuthStore } from "@/store/authStore";
import * as localRepo from "./workspaceRepository";
import * as cloudRepo from "./cloudWorkspaceRepository";

export function isCloudMode(): boolean {
  return useAuthStore.getState().status === "authenticated";
}

/** Reads and saves in the right place: a file on the computer stays there, everything else is a note. */
export function getActiveRepository() {
  const notes = isCloudMode() ? cloudRepo : localRepo;
  return {
    ...notes,
    readFileContent: (fileId: string) =>
      isDiskFile(fileId) ? diskFiles.readFileContent(fileId) : notes.readFileContent(fileId),
    writeFileContent: (fileId: string, content: string) =>
      isDiskFile(fileId) ? diskFiles.writeFileContent(fileId, content) : notes.writeFileContent(fileId, content),
  };
}
