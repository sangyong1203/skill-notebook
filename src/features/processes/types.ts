export interface SavedProcess {
  id: number;
  title: string;
  content: string;
  isFavorite: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessInput {
  title: string;
  content: string;
}
