export interface Skill {
  id: number;
  title: string;
  content: string;
  isFavorite: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SkillInput {
  title: string;
  content: string;
}

export type ViewMode = "card" | "table";
