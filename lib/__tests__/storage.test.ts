import { describe, it, expect, beforeEach, vi } from "vitest";
import { loadState, saveState } from "@/lib/storage";
import { CURRENT_SCHEMA_VERSION } from "@/lib/types";

// Mock localStorage
const store: Record<string, string> = {};
const localStorageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
  removeItem: vi.fn((key: string) => { delete store[key]; }),
  clear: vi.fn(() => { Object.keys(store).forEach((k) => delete store[k]); }),
};

vi.stubGlobal("localStorage", localStorageMock);

beforeEach(() => {
  localStorageMock.clear();
  vi.clearAllMocks();
});

describe("loadState", () => {
  it("returns empty state when localStorage is empty", () => {
    const state = loadState();
    expect(state).toEqual({ categories: [], blocks: [] });
  });

  it("returns stored data when valid", () => {
    store["weekly-planner"] = JSON.stringify({
      version: CURRENT_SCHEMA_VERSION,
      categories: [{ id: "c1", name: "Test", color: "#000" }],
      blocks: [],
    });
    const state = loadState();
    expect(state.categories).toHaveLength(1);
    expect(state.categories[0].name).toBe("Test");
  });

  it("returns empty state when data is corrupted", () => {
    store["weekly-planner"] = "not json";
    const state = loadState();
    expect(state).toEqual({ categories: [], blocks: [] });
  });
});

describe("saveState", () => {
  it("saves state with version", () => {
    saveState({ categories: [], blocks: [] });
    const stored = JSON.parse(store["weekly-planner"]);
    expect(stored.version).toBe(CURRENT_SCHEMA_VERSION);
  });
});
