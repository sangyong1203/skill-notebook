import { apiRequest } from "../../lib/api";
import type { ProcessInput, SavedProcess } from "./types";

export async function getProcesses(query = ""): Promise<SavedProcess[]> {
  const params = query ? `?query=${encodeURIComponent(query)}` : "";
  const response = await apiRequest<{ processes: SavedProcess[] }>(
    `/api/processes${params}`,
  );
  return response.processes;
}

export async function createProcess(input: ProcessInput): Promise<SavedProcess> {
  const response = await apiRequest<{ process: SavedProcess }>("/api/processes", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.process;
}

export async function updateProcess(
  id: number,
  input: Partial<ProcessInput> & { isFavorite?: boolean },
): Promise<SavedProcess> {
  const response = await apiRequest<{ process: SavedProcess }>(`/api/processes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.process;
}

export function deleteProcess(id: number): Promise<void> {
  return apiRequest(`/api/processes/${id}`, { method: "DELETE" });
}

export function deleteProcesses(ids: number[]): Promise<{ deletedCount: number }> {
  return apiRequest("/api/processes/bulk-delete", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

export function reorderProcesses(
  orderedIds: number[],
): Promise<{ orderedIds: number[] }> {
  return apiRequest("/api/processes/reorder", {
    method: "PUT",
    body: JSON.stringify({ orderedIds }),
  });
}
