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

export function exportToJSON(state: LoadedState): string {
  const schema: StorageSchema = {
    version: CURRENT_SCHEMA_VERSION,
    categories: state.categories,
    blocks: state.blocks,
  };
  return JSON.stringify(schema, null, 2);
}

export function downloadJSON(state: LoadedState): void {
  const json = exportToJSON(state);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "weekly-planner.json";
  a.click();
  URL.revokeObjectURL(url);
}

export function importFromJSON(json: string): LoadedState | null {
  try {
    const data: StorageSchema = JSON.parse(json);
    if (!data.version || !Array.isArray(data.categories) || !Array.isArray(data.blocks)) {
      return null;
    }
    return { categories: data.categories, blocks: data.blocks };
  } catch {
    return null;
  }
}
