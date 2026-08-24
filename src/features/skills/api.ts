import { apiRequest } from "../../lib/api";
import type { Skill, SkillInput } from "./types";

export async function getSkills(query = ""): Promise<Skill[]> {
  const params = query ? `?query=${encodeURIComponent(query)}` : "";
  const response = await apiRequest<{ skills: Skill[] }>(`/api/skills${params}`);
  return response.skills;
}

export async function createSkill(input: SkillInput): Promise<Skill> {
  const response = await apiRequest<{ skill: Skill }>("/api/skills", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.skill;
}

export async function updateSkill(
  id: number,
  input: Partial<SkillInput> & { isFavorite?: boolean },
): Promise<Skill> {
  const response = await apiRequest<{ skill: Skill }>(`/api/skills/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.skill;
}

export function deleteSkill(id: number): Promise<void> {
  return apiRequest(`/api/skills/${id}`, { method: "DELETE" });
}

export function deleteSkills(ids: number[]): Promise<{ deletedCount: number }> {
  return apiRequest("/api/skills/bulk-delete", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

export function reorderSkills(orderedIds: number[]): Promise<{ orderedIds: number[] }> {
  return apiRequest("/api/skills/reorder", {
    method: "PUT",
    body: JSON.stringify({ orderedIds }),
  });
}
