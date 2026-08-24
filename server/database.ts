import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { config } from "./config.js";

export interface SkillRow {
  id: number;
  title: string;
  content: string;
  is_favorite: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: number;
  title: string;
  content: string;
  isFavorite: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessRow {
  id: number;
  title: string;
  content: string;
  is_favorite: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SavedProcess {
  id: number;
  title: string;
  content: string;
  isFavorite: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });

export const database = new Database(config.databasePath);
database.pragma("journal_mode = WAL");
database.pragma("foreign_keys = ON");
database.exec(`
  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_skills_order
  ON skills (is_favorite DESC, sort_order ASC, id ASC);

  CREATE TABLE IF NOT EXISTS processes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_processes_order
  ON processes (is_favorite DESC, sort_order ASC, id ASC);
`);

export function mapSkill(row: SkillRow): Skill {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    isFavorite: row.is_favorite === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getSkillById(id: number): SkillRow | undefined {
  return database
    .prepare("SELECT * FROM skills WHERE id = ?")
    .get(id) as SkillRow | undefined;
}

export function getNextSortOrder(isFavorite: boolean): number {
  const row = database
    .prepare(
      "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM skills WHERE is_favorite = ?",
    )
    .get(isFavorite ? 1 : 0) as { next_order: number };

  return row.next_order;
}

export function mapProcess(row: ProcessRow): SavedProcess {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    isFavorite: row.is_favorite === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getProcessById(id: number): ProcessRow | undefined {
  return database
    .prepare("SELECT * FROM processes WHERE id = ?")
    .get(id) as ProcessRow | undefined;
}

export function getNextProcessSortOrder(isFavorite: boolean): number {
  const row = database
    .prepare(
      "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM processes WHERE is_favorite = ?",
    )
    .get(isFavorite ? 1 : 0) as { next_order: number };

  return row.next_order;
}
