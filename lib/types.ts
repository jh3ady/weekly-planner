export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Monday (ISO 8601), NOT Date.getDay()

export interface Category {
  id: string;
  name: string;
  color: string; // hex
}

export interface Block {
  id: string;
  categoryId: string;
  day: Day;
  startHour: number; // multiples of 0.25 only
  endHour: number;   // multiples of 0.25 only
}

export interface PlannerState {
  categories: Category[];
  blocks: Block[];
  selectedCategoryId: string | null;
}

export interface StorageSchema {
  version: number;
  categories: Category[];
  blocks: Block[];
}

export const CURRENT_SCHEMA_VERSION = 1;

export const DAY_LABELS = [
  "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche",
] as const;

export const DEFAULT_VISIBLE_START = 6;
export const DEFAULT_VISIBLE_END = 23;
export const MIN_HOUR = 0;
export const MAX_HOUR = 24;
export const SNAP_INCREMENT = 0.25; // 15 minutes
export const MIN_BLOCK_DURATION = 0.25;

export const COLOR_PALETTE = [
  "#3B82F6", // blue
  "#10B981", // emerald
  "#F59E0B", // amber
  "#8B5CF6", // violet
  "#EC4899", // pink
  "#06B6D4", // cyan
  "#EF4444", // red
  "#84CC16", // lime
  "#F97316", // orange
  "#6366F1", // indigo
] as const;

export const MONTHLY_MULTIPLIER = 52 / 12; // 4.33
export const YEARLY_MULTIPLIER = 52;
