import { fetchJson } from "@/lib/api/fetchJson";

export interface NoteVersion {
  id: string;
  modifiedTime: number;
  size: number;
}

export async function fetchVersions(fileId: string): Promise<NoteVersion[]> {
  const data = await fetchJson<{ revisions: NoteVersion[] }>(
    `/api/files/${encodeURIComponent(fileId)}/revisions`,
    { action: "Load version history", background: true },
  );
  return data.revisions;
}

export async function fetchVersionText(fileId: string, versionId: string): Promise<string> {
  const data = await fetchJson<{ content: string }>(
    `/api/files/${encodeURIComponent(fileId)}/revisions/${encodeURIComponent(versionId)}`,
    { action: "Load version", background: true },
  );
  return data.content;
}
