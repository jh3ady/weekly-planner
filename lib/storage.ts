import type { StorageSchema, Category, Block } from "./types";
import { CURRENT_SCHEMA_VERSION } from "./types";

const STORAGE_KEY = "weekly-planner";

interface LoadedState {
  categories: Category[];
  blocks: Block[];
}

const EMPTY_STATE: LoadedState = { categories: [], blocks: [] };

export function loadState(): LoadedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const data: StorageSchema = JSON.parse(raw);
    if (!data.version || !Array.isArray(data.categories) || !Array.isArray(data.blocks)) {
      return EMPTY_STATE;
    }
    // Future: run migrations if data.version < CURRENT_SCHEMA_VERSION
    return { categories: data.categories, blocks: data.blocks };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveState(state: LoadedState): void {
  const schema: StorageSchema = {
    version: CURRENT_SCHEMA_VERSION,
    categories: state.categories,
    blocks: state.blocks,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schema));
}
