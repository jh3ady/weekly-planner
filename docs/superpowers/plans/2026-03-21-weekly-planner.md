# Weekly Planner — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static weekly planner web app where solopreneurs define activity blocks on a template week and see time-distribution statistics.

**Architecture:** Single-page Next.js 16 app exported as static HTML. All state lives in React Context + useReducer, synced to localStorage. No backend. Three UI zones: category sidebar, week calendar grid, stats panel.

**Tech Stack:** Next.js 16 (static export), TypeScript, Tailwind CSS v4, shadcn/ui, Recharts, nanoid

**Spec:** `docs/superpowers/specs/2026-03-21-weekly-planner-design.md`

---

## File Map

| File | Responsibility |
|------|---------------|
| `lib/types.ts` | All TypeScript types + constants (Category, Block, Day, color palette) |
| `lib/validation.ts` | Pure functions: snapToQuarter, validateBlock, hasOverlap, clampBlock |
| `lib/stats.ts` | Pure functions: computeWeeklyStats, projectMonthly, projectYearly |
| `lib/storage.ts` | localStorage read/write, schema versioning, migration |
| `lib/store.ts` | React Context, useReducer, Provider, actions, localStorage sync |
| `app/globals.css` | Tailwind v4 config (@import, @theme) |
| `app/layout.tsx` | Root layout, fonts, metadata, PlannerProvider |
| `app/page.tsx` | Page shell assembling the 3 zones |
| `components/empty-state.tsx` | First-launch message |
| `components/sidebar/category-list.tsx` | Category list with selection |
| `components/sidebar/category-form.tsx` | Add/edit category form |
| `components/calendar/week-grid.tsx` | 7-column grid + time axis |
| `components/calendar/day-column.tsx` | Single day column, drag-to-create |
| `components/calendar/time-block.tsx` | Rendered block, resize handles |
| `components/calendar/block-popover.tsx` | Edit popover on click |
| `components/calendar/block-create-dialog.tsx` | Mobile tap-to-create form (dialog) |
| `components/stats/stats-panel.tsx` | Tabs (week/month/year) + summary list |
| `components/stats/donut-chart.tsx` | Recharts PieChart wrapper |

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `next.config.ts`, `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `tsconfig.json`

- [ ] **Step 1: Scaffold Next.js project**

```bash
cd ~/Development/Contributions
npx create-next-app@latest weekly-planner --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --turbopack
```

Accept defaults. This creates the project with Tailwind v4 and App Router.

- [ ] **Step 2: Install dependencies**

```bash
cd ~/Development/Contributions/weekly-planner
npm install nanoid recharts
npx shadcn@latest init
```

During shadcn init: choose default style, zinc base color, CSS variables.

- [ ] **Step 3: Install shadcn components**

```bash
npx shadcn@latest add button popover tabs dialog sheet select
```

- [ ] **Step 4: Configure static export**

In `next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
};

export default nextConfig;
```

- [ ] **Step 5: Verify the app runs**

```bash
npm run dev
```

Open http://localhost:3000 — confirm the default Next.js page loads.

- [ ] **Step 6: Clean default page**

Replace `app/page.tsx` with a minimal placeholder:

```tsx
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-2xl font-bold">Weekly Planner</h1>
    </main>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m ":tada: feat: scaffold Next.js project with shadcn/ui"
```

---

## Task 2: Types and Constants

**Files:**
- Create: `lib/types.ts`

- [ ] **Step 1: Define types and constants**

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m ":label: feat: add types and constants"
```

---

## Task 3: Validation Logic (TDD)

**Files:**
- Create: `lib/validation.ts`, `lib/__tests__/validation.test.ts`

- [ ] **Step 1: Install vitest**

```bash
npm install -D vitest @vitejs/plugin-react
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

Add to `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 2: Write failing tests for snapToQuarter**

```ts
// lib/__tests__/validation.test.ts
import { describe, it, expect } from "vitest";
import { snapToQuarter } from "@/lib/validation";

describe("snapToQuarter", () => {
  it("snaps 9.1 to 9.0", () => {
    expect(snapToQuarter(9.1)).toBe(9.0);
  });
  it("snaps 9.13 to 9.25", () => {
    expect(snapToQuarter(9.13)).toBe(9.25);
  });
  it("snaps 9.3 to 9.25", () => {
    expect(snapToQuarter(9.3)).toBe(9.25);
  });
  it("snaps 9.5 to 9.5", () => {
    expect(snapToQuarter(9.5)).toBe(9.5);
  });
  it("snaps 9.87 to 9.75", () => {
    expect(snapToQuarter(9.87)).toBe(9.75);
  });
  it("clamps below 0 to 0", () => {
    expect(snapToQuarter(-1)).toBe(0);
  });
  it("clamps above 24 to 24", () => {
    expect(snapToQuarter(25)).toBe(24);
  });
});
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
npm test
```

Expected: FAIL — `snapToQuarter` not found.

- [ ] **Step 4: Implement snapToQuarter**

```ts
// lib/validation.ts
import { MIN_HOUR, MAX_HOUR, SNAP_INCREMENT } from "./types";

export function snapToQuarter(value: number): number {
  const clamped = Math.max(MIN_HOUR, Math.min(MAX_HOUR, value));
  return Math.round(clamped / SNAP_INCREMENT) * SNAP_INCREMENT;
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test
```

- [ ] **Step 6: Write failing tests for validateBlock and hasOverlap**

Add to `lib/__tests__/validation.test.ts`:

```ts
import { validateBlock, hasOverlap } from "@/lib/validation";
import type { Block } from "@/lib/types";

describe("validateBlock", () => {
  it("accepts a valid block", () => {
    expect(validateBlock({ startHour: 9, endHour: 12, day: 0 })).toBe(true);
  });
  it("rejects startHour >= endHour", () => {
    expect(validateBlock({ startHour: 12, endHour: 9, day: 0 })).toBe(false);
  });
  it("rejects equal start and end", () => {
    expect(validateBlock({ startHour: 9, endHour: 9, day: 0 })).toBe(false);
  });
  it("rejects duration less than 15min", () => {
    expect(validateBlock({ startHour: 9, endHour: 9.1, day: 0 })).toBe(false);
  });
  it("rejects startHour < 0", () => {
    expect(validateBlock({ startHour: -1, endHour: 9, day: 0 })).toBe(false);
  });
  it("rejects endHour > 24", () => {
    expect(validateBlock({ startHour: 9, endHour: 25, day: 0 })).toBe(false);
  });
});

describe("hasOverlap", () => {
  const existing: Block[] = [
    { id: "1", categoryId: "c1", day: 0, startHour: 9, endHour: 12 },
    { id: "2", categoryId: "c1", day: 0, startHour: 14, endHour: 16 },
  ];

  it("returns false when no overlap", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 12, endHour: 14 })).toBe(false);
  });
  it("returns true when overlapping start", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 11, endHour: 13 })).toBe(true);
  });
  it("returns true when contained inside", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 10, endHour: 11 })).toBe(true);
  });
  it("returns false on different day", () => {
    expect(hasOverlap(existing, { day: 1, startHour: 9, endHour: 12 })).toBe(false);
  });
  it("allows adjacent blocks (end = start of next)", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 12, endHour: 14 })).toBe(false);
  });
  it("excludes a specific block id from overlap check", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 9, endHour: 12 }, "1")).toBe(false);
  });
});
```

- [ ] **Step 7: Run tests — expect FAIL**

```bash
npm test
```

- [ ] **Step 8: Implement validateBlock and hasOverlap**

Add to `lib/validation.ts`:

```ts
import type { Block, Day } from "./types";
import { MIN_HOUR, MAX_HOUR, MIN_BLOCK_DURATION } from "./types";

interface BlockRange {
  day: Day;
  startHour: number;
  endHour: number;
}

export function validateBlock(range: BlockRange): boolean {
  if (range.startHour < MIN_HOUR || range.endHour > MAX_HOUR) return false;
  if (range.endHour - range.startHour < MIN_BLOCK_DURATION) return false;
  return true;
}

export function hasOverlap(
  blocks: Block[],
  range: BlockRange,
  excludeId?: string,
): boolean {
  return blocks.some(
    (b) =>
      b.day === range.day &&
      b.id !== excludeId &&
      b.startHour < range.endHour &&
      b.endHour > range.startHour,
  );
}
```

- [ ] **Step 9: Write failing test for clampBlock**

Add to tests:

```ts
import { clampBlock } from "@/lib/validation";

describe("clampBlock", () => {
  const existing: Block[] = [
    { id: "1", categoryId: "c1", day: 0, startHour: 9, endHour: 12 },
    { id: "2", categoryId: "c1", day: 0, startHour: 14, endHour: 16 },
  ];

  it("returns block unchanged when no overlap", () => {
    const result = clampBlock(existing, { day: 0, startHour: 12, endHour: 14 });
    expect(result).toEqual({ day: 0, startHour: 12, endHour: 14 });
  });

  it("truncates end when overlapping next block", () => {
    const result = clampBlock(existing, { day: 0, startHour: 12, endHour: 15 });
    expect(result).toEqual({ day: 0, startHour: 12, endHour: 14 });
  });

  it("truncates start when overlapping previous block", () => {
    const result = clampBlock(existing, { day: 0, startHour: 11, endHour: 14 });
    expect(result).toEqual({ day: 0, startHour: 12, endHour: 14 });
  });

  it("returns null when remaining space < 15min", () => {
    const result = clampBlock(existing, { day: 0, startHour: 11.75, endHour: 14.25 });
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 10: Implement clampBlock**

Add to `lib/validation.ts`:

```ts
export function clampBlock(
  blocks: Block[],
  range: BlockRange,
): BlockRange | null {
  const sameDay = blocks.filter((b) => b.day === range.day);
  let { startHour, endHour } = range;

  for (const b of sameDay) {
    if (b.startHour < endHour && b.endHour > startHour) {
      // Overlap detected — clamp to nearest edge
      if (b.startHour > startHour && b.startHour < endHour) {
        endHour = b.startHour;
      }
      if (b.endHour > startHour && b.endHour < endHour) {
        startHour = b.endHour;
      }
    }
  }

  startHour = snapToQuarter(startHour);
  endHour = snapToQuarter(endHour);

  if (endHour - startHour < MIN_BLOCK_DURATION) return null;
  return { day: range.day, startHour, endHour };
}
```

- [ ] **Step 11: Run all tests — expect PASS**

```bash
npm test
```

- [ ] **Step 12: Commit**

```bash
git add lib/validation.ts lib/__tests__/validation.test.ts vitest.config.ts package.json package-lock.json
git commit -m ":white_check_mark: feat: add validation logic with tests"
```

---

## Task 4: Stats Logic (TDD)

**Files:**
- Create: `lib/stats.ts`, `lib/__tests__/stats.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// lib/__tests__/stats.test.ts
import { describe, it, expect } from "vitest";
import { computeStats } from "@/lib/stats";
import type { Block, Category } from "@/lib/types";

const categories: Category[] = [
  { id: "c1", name: "Deep Work", color: "#3B82F6" },
  { id: "c2", name: "Admin", color: "#EF4444" },
];

const blocks: Block[] = [
  { id: "b1", categoryId: "c1", day: 0, startHour: 9, endHour: 12 },   // 3h
  { id: "b2", categoryId: "c1", day: 1, startHour: 9, endHour: 12 },   // 3h
  { id: "b3", categoryId: "c2", day: 0, startHour: 14, endHour: 15.5 }, // 1.5h
];

describe("computeStats", () => {
  const stats = computeStats(categories, blocks);

  it("computes weekly hours per category", () => {
    expect(stats.find((s) => s.categoryId === "c1")?.weeklyHours).toBe(6);
    expect(stats.find((s) => s.categoryId === "c2")?.weeklyHours).toBe(1.5);
  });

  it("computes monthly hours (x4.33)", () => {
    const c1 = stats.find((s) => s.categoryId === "c1")!;
    expect(c1.monthlyHours).toBeCloseTo(6 * (52 / 12), 1);
  });

  it("computes yearly hours (x52)", () => {
    const c1 = stats.find((s) => s.categoryId === "c1")!;
    expect(c1.yearlyHours).toBe(6 * 52);
  });

  it("computes percentage of total weekly hours", () => {
    const total = 7.5;
    const c1 = stats.find((s) => s.categoryId === "c1")!;
    expect(c1.percentage).toBeCloseTo((6 / total) * 100, 1);
  });

  it("returns empty array when no blocks", () => {
    expect(computeStats(categories, [])).toEqual([]);
  });

  it("ignores blocks with unknown categoryId", () => {
    const orphan: Block[] = [{ id: "x", categoryId: "unknown", day: 0, startHour: 9, endHour: 10 }];
    expect(computeStats(categories, orphan)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

- [ ] **Step 3: Implement computeStats**

```ts
// lib/stats.ts
import type { Block, Category } from "./types";
import { MONTHLY_MULTIPLIER, YEARLY_MULTIPLIER } from "./types";

export interface CategoryStats {
  categoryId: string;
  name: string;
  color: string;
  weeklyHours: number;
  monthlyHours: number;
  yearlyHours: number;
  percentage: number;
}

export function computeStats(
  categories: Category[],
  blocks: Block[],
): CategoryStats[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const hoursByCat = new Map<string, number>();

  for (const block of blocks) {
    if (!categoryMap.has(block.categoryId)) continue;
    const current = hoursByCat.get(block.categoryId) ?? 0;
    hoursByCat.set(block.categoryId, current + (block.endHour - block.startHour));
  }

  const totalWeekly = Array.from(hoursByCat.values()).reduce((a, b) => a + b, 0);
  if (totalWeekly === 0) return [];

  return Array.from(hoursByCat.entries()).map(([catId, hours]) => {
    const cat = categoryMap.get(catId)!;
    return {
      categoryId: catId,
      name: cat.name,
      color: cat.color,
      weeklyHours: hours,
      monthlyHours: hours * MONTHLY_MULTIPLIER,
      yearlyHours: hours * YEARLY_MULTIPLIER,
      percentage: (hours / totalWeekly) * 100,
    };
  });
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

- [ ] **Step 5: Commit**

```bash
git add lib/stats.ts lib/__tests__/stats.test.ts
git commit -m ":bar_chart: feat: add stats computation with tests"
```

---

## Task 5: Storage Layer (TDD)

**Files:**
- Create: `lib/storage.ts`, `lib/__tests__/storage.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// lib/__tests__/storage.test.ts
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
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

- [ ] **Step 3: Implement storage**

```ts
// lib/storage.ts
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
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

- [ ] **Step 5: Commit**

```bash
git add lib/storage.ts lib/__tests__/storage.test.ts
git commit -m ":floppy_disk: feat: add localStorage storage layer with tests"
```

---

## Task 6: State Management (Context + Reducer)

**Files:**
- Create: `lib/store.ts`

- [ ] **Step 1: Define actions and reducer**

```ts
// lib/store.ts
"use client";

import { createContext, useContext, useReducer, useEffect, useRef, type ReactNode, type Dispatch } from "react";
import { nanoid } from "nanoid";
import type { PlannerState, Category, Block, Day } from "./types";
import { loadState, saveState } from "./storage";
import { snapToQuarter } from "./validation";

// --- Actions ---

type Action =
  | { type: "ADD_CATEGORY"; name: string; color: string }
  | { type: "UPDATE_CATEGORY"; id: string; name: string; color: string }
  | { type: "DELETE_CATEGORY"; id: string }
  | { type: "SELECT_CATEGORY"; id: string | null }
  | { type: "ADD_BLOCK"; categoryId: string; day: Day; startHour: number; endHour: number }
  | { type: "UPDATE_BLOCK"; id: string; updates: Partial<Pick<Block, "categoryId" | "day" | "startHour" | "endHour">> }
  | { type: "DELETE_BLOCK"; id: string }
  | { type: "HYDRATE"; categories: Category[]; blocks: Block[] };

// --- Reducer ---

function reducer(state: PlannerState, action: Action): PlannerState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        categories: action.categories,
        blocks: action.blocks,
        selectedCategoryId: action.categories[0]?.id ?? null,
      };

    case "ADD_CATEGORY": {
      const cat: Category = { id: nanoid(), name: action.name, color: action.color };
      const categories = [...state.categories, cat];
      return {
        ...state,
        categories,
        selectedCategoryId: state.selectedCategoryId ?? cat.id,
      };
    }

    case "UPDATE_CATEGORY":
      return {
        ...state,
        categories: state.categories.map((c) =>
          c.id === action.id ? { ...c, name: action.name, color: action.color } : c,
        ),
      };

    case "DELETE_CATEGORY":
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== action.id),
        blocks: state.blocks.filter((b) => b.categoryId !== action.id),
        selectedCategoryId:
          state.selectedCategoryId === action.id
            ? state.categories.find((c) => c.id !== action.id)?.id ?? null
            : state.selectedCategoryId,
      };

    case "SELECT_CATEGORY":
      return { ...state, selectedCategoryId: action.id };

    case "ADD_BLOCK": {
      const block: Block = {
        id: nanoid(),
        categoryId: action.categoryId,
        day: action.day,
        startHour: snapToQuarter(action.startHour),
        endHour: snapToQuarter(action.endHour),
      };
      return { ...state, blocks: [...state.blocks, block] };
    }

    case "UPDATE_BLOCK": {
      const snapped: typeof action.updates = { ...action.updates };
      if (snapped.startHour !== undefined) snapped.startHour = snapToQuarter(snapped.startHour);
      if (snapped.endHour !== undefined) snapped.endHour = snapToQuarter(snapped.endHour);
      return {
        ...state,
        blocks: state.blocks.map((b) =>
          b.id === action.id ? { ...b, ...snapped } : b,
        ),
      };
    }

    case "DELETE_BLOCK":
      return { ...state, blocks: state.blocks.filter((b) => b.id !== action.id) };

    default:
      return state;
  }
}

// --- Context ---

const PlannerContext = createContext<PlannerState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);

const INITIAL_STATE: PlannerState = {
  categories: [],
  blocks: [],
  selectedCategoryId: null,
};

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const hydrated = useRef(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const { categories, blocks } = loadState();
    dispatch({ type: "HYDRATE", categories, blocks });
    hydrated.current = true;
  }, []);

  // Sync to localStorage on every state change (skip before hydration)
  useEffect(() => {
    if (!hydrated.current) return;
    saveState({ categories: state.categories, blocks: state.blocks });
  }, [state.categories, state.blocks]);

  return (
    <PlannerContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </PlannerContext.Provider>
  );
}

export function usePlanner(): PlannerState {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error("usePlanner must be used within PlannerProvider");
  return ctx;
}

export function usePlannerDispatch(): Dispatch<Action> {
  const ctx = useContext(DispatchContext);
  if (!ctx) throw new Error("usePlannerDispatch must be used within PlannerProvider");
  return ctx;
}
```

- [ ] **Step 2: Wire provider into layout**

In `app/layout.tsx`, wrap children with `<PlannerProvider>`. Since the provider is `"use client"`, import it normally — the layout itself stays as a server component shell with the provider as a client boundary.

```tsx
// app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PlannerProvider } from "@/lib/store";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Weekly Planner",
  description: "Cartographie ta semaine type en tant que solopreneur",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <PlannerProvider>{children}</PlannerProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Verify app still runs**

```bash
npm run dev
```

No errors in console or terminal.

- [ ] **Step 4: Commit**

```bash
git add lib/store.ts app/layout.tsx
git commit -m ":sparkles: feat: add state management with Context + useReducer"
```

---

## Task 7: Empty State + Page Shell

**Files:**
- Create: `components/empty-state.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create empty state component**

```tsx
// components/empty-state.tsx
"use client";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <p className="text-lg text-muted-foreground">
        Crée ta première catégorie pour commencer à planifier ta semaine
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Build the page shell with 3 zones**

```tsx
// app/page.tsx
"use client";

import { usePlanner } from "@/lib/store";
import { EmptyState } from "@/components/empty-state";

export default function Home() {
  const { categories, blocks } = usePlanner();
  const isEmpty = categories.length === 0;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b px-6 py-4">
        <h1 className="text-xl font-bold tracking-tight">Weekly Planner</h1>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full border-b p-4 lg:w-64 lg:border-b-0 lg:border-r">
          <p className="text-sm text-muted-foreground">Catégories</p>
          {/* CategoryList will go here */}
        </aside>

        {/* Calendar */}
        <main className="flex-1 overflow-auto p-4">
          {isEmpty ? <EmptyState /> : <p>Calendrier</p>}
        </main>
      </div>

      {/* Stats */}
      <footer className="border-t p-4">
        <p className="text-sm text-muted-foreground">Statistiques</p>
      </footer>
    </div>
  );
}
```

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```

Should see: header, sidebar placeholder, empty state message, stats footer.

- [ ] **Step 4: Commit**

```bash
git add components/empty-state.tsx app/page.tsx
git commit -m ":lipstick: feat: add page shell with 3 zones and empty state"
```

---

## Task 8: Category Sidebar

**Files:**
- Create: `components/sidebar/category-list.tsx`, `components/sidebar/category-form.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create category form**

Build `components/sidebar/category-form.tsx`: a small form with a text input for name and a grid of color swatches from `COLOR_PALETTE`. On submit, dispatch `ADD_CATEGORY`. When editing, dispatch `UPDATE_CATEGORY`. Use shadcn `Button`, `Dialog` or inline form.

The form should:
- Accept optional `category` prop (for edit mode)
- Show color palette as clickable swatches (small circles)
- Call `onSubmit` with `{ name, color }`
- Clear form after submit

- [ ] **Step 2: Create category list**

Build `components/sidebar/category-list.tsx`:
- Render each category as a row: color dot + name
- Highlight selected category (ring or background)
- Click to select, double-click or edit button to open edit form
- "+" button at the bottom to add
- Delete button per category with shadcn `Dialog` confirmation showing block count

- [ ] **Step 3: Wire into page.tsx**

Replace sidebar placeholder with `<CategoryList />`.

- [ ] **Step 4: Test in browser**

- Add a category → appears in list
- Select it → highlight changes
- Edit → name/color updates
- Delete → confirmation shows, category + blocks removed
- Refresh page → categories persist (localStorage)

- [ ] **Step 5: Commit**

```bash
git add components/sidebar/ app/page.tsx
git commit -m ":sparkles: feat: add category sidebar with CRUD"
```

---

## Task 9: Calendar Week Grid

**Files:**
- Create: `components/calendar/week-grid.tsx`, `components/calendar/day-column.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Build week-grid.tsx**

Build `components/calendar/week-grid.tsx`:
- Container with 7 columns + a time-axis gutter on the left
- Time axis: labels every hour from `DEFAULT_VISIBLE_START` to `DEFAULT_VISIBLE_END`
- Each column header shows the day label from `DAY_LABELS`
- Scrollable vertically (to reach 0h-6h and 23h-24h)
- Use CSS grid: first column = time labels (narrow), then 7 equal columns

- [ ] **Step 2: Build day-column.tsx (static, no interaction yet)**

Build `components/calendar/day-column.tsx`:
- Receives `day: Day` and `blocks: Block[]` (filtered for this day)
- Positions each block absolutely based on startHour/endHour relative to the column height
- Each hour = a fixed pixel height (e.g., 60px per hour)
- Renders blocks as colored rectangles with category name

- [ ] **Step 3: Wire into page.tsx**

Replace calendar placeholder with `<WeekGrid />`. Pass blocks from state.

- [ ] **Step 4: Test in browser**

- Grid renders with 7 columns and time labels
- Scrolls vertically
- If blocks exist (from manual state), they appear positioned correctly

- [ ] **Step 5: Commit**

```bash
git add components/calendar/week-grid.tsx components/calendar/day-column.tsx app/page.tsx
git commit -m ":calendar: feat: add week grid with day columns"
```

---

## Task 10: Drag-to-Create Blocks

**Files:**
- Modify: `components/calendar/day-column.tsx`

- [ ] **Step 1: Add pointer event handlers to day-column.tsx**

Implement drag-to-create:
- `onPointerDown`: record start Y position → convert to startHour using pixel math (Y offset / px-per-hour + visible start)
- `onPointerMove`: update ghost block endHour (snap to quarter)
- `onPointerUp`: call `clampBlock` to handle overlaps, then `dispatch ADD_BLOCK` if valid

Show a ghost block (semi-transparent, category color) while dragging.

Key implementation details:
- Use `setPointerCapture` on pointer down for reliable tracking
- Convert Y pixel to hour: `hour = (y - columnTop) / HOUR_HEIGHT + MIN_HOUR`
- Snap both start and end to quarter hours
- Only create if `selectedCategoryId` is set
- Apply `clampBlock` before dispatching

- [ ] **Step 2: Disable drag when no category selected**

If `selectedCategoryId` is null, ignore pointer events on the grid. The empty state message already guides the user.

- [ ] **Step 3: Test in browser**

- Select a category → drag on a column → block appears
- Ghost block visible during drag
- Block snaps to 15-minute increments
- Overlapping drag truncates correctly
- Stats update after creation
- Refresh → block persists

- [ ] **Step 4: Commit**

```bash
git add components/calendar/day-column.tsx
git commit -m ":sparkles: feat: add drag-to-create blocks"
```

---

## Task 11: Block Popover (Edit/Delete)

**Files:**
- Create: `components/calendar/time-block.tsx`, `components/calendar/block-popover.tsx`
- Modify: `components/calendar/day-column.tsx`

- [ ] **Step 1: Extract time-block.tsx**

Refactor the block rendering from day-column into a dedicated `TimeBlock` component:
- Receives block data + category (for color/name)
- Renders as a positioned div with category color background and name label
- Click opens the popover

- [ ] **Step 2: Build block-popover.tsx**

Build `components/calendar/block-popover.tsx` using shadcn `Popover`:
- Category dropdown (shadcn `Select`) to reassign
- Start hour / end hour display (formatted as "9h00", "12h30")
- Delete button → dispatches `DELETE_BLOCK`
- Save button → dispatches `UPDATE_BLOCK`

- [ ] **Step 3: Wire into day-column.tsx**

Replace inline block rendering with `<TimeBlock />` component.

- [ ] **Step 4: Test in browser**

- Click a block → popover opens
- Change category → block color updates
- Delete → block removed, stats update
- Close popover → no changes

- [ ] **Step 5: Commit**

```bash
git add components/calendar/time-block.tsx components/calendar/block-popover.tsx components/calendar/day-column.tsx
git commit -m ":pencil2: feat: add block popover for edit and delete"
```

---

## Task 12: Block Resize and Move

**Files:**
- Modify: `components/calendar/time-block.tsx`, `components/calendar/day-column.tsx`, `components/calendar/week-grid.tsx`

- [ ] **Step 1: Add resize handles to time-block.tsx**

Add two thin drag handles (top and bottom edges of the block):
- `onPointerDown` on a handle starts resize mode
- `onPointerMove` updates startHour (top handle) or endHour (bottom handle)
- Snap to quarter, prevent overlap (use `hasOverlap` to check, stop at neighbor edge)
- `onPointerUp` dispatches `UPDATE_BLOCK`
- Show red indicator on the ghost block when resize would cause overlap

- [ ] **Step 2: Elevate drag state to week-grid.tsx for cross-day move**

Cross-day block move requires tracking pointer position across all columns. Architecture:

- `week-grid.tsx` holds a `dragState` ref: `{ blockId, originDay, originStart, originEnd } | null`
- `time-block.tsx` calls `onMoveStart(blockId)` (callback from week-grid via day-column)
- `week-grid.tsx` listens to `onPointerMove` on the grid container to determine target day (based on column X boundaries) and target hour (based on Y position)
- Shows a ghost block in the target column during drag
- `onPointerUp`: if destination has no overlap (`hasOverlap` with `excludeId`), dispatch `UPDATE_BLOCK` with new day + hours. Otherwise, cancel (block returns to original position)

- [ ] **Step 3: Add visual overlap indicator**

During drag (create, resize, move):
- Ghost block turns red/semi-transparent when position would cause overlap
- Ghost block stays green/normal color when position is valid

- [ ] **Step 4: Test in browser**

- Drag bottom handle → block grows/shrinks, stops at neighbor
- Drag top handle → block grows/shrinks upward
- Drag block body within same day → block moves to new slot
- Drag block body to different day → block moves to new day
- Move to overlapping slot → block snaps back with red indicator
- All changes persist after refresh

- [ ] **Step 5: Commit**

```bash
git add components/calendar/time-block.tsx components/calendar/day-column.tsx components/calendar/week-grid.tsx
git commit -m ":sparkles: feat: add block resize and cross-day move"
```

---

## Task 13: Statistics Panel

**Files:**
- Create: `components/stats/stats-panel.tsx`, `components/stats/donut-chart.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Build donut-chart.tsx**

```tsx
// components/stats/donut-chart.tsx
"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { CategoryStats } from "@/lib/stats";

type TimeScope = "weekly" | "monthly" | "yearly";

interface DonutChartProps {
  data: CategoryStats[];
  scope: TimeScope;
}

const DATA_KEY_MAP: Record<TimeScope, keyof CategoryStats> = {
  weekly: "weeklyHours",
  monthly: "monthlyHours",
  yearly: "yearlyHours",
};

export function DonutChart({ data, scope }: DonutChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          dataKey={DATA_KEY_MAP[scope]}
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={80}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell key={entry.categoryId} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number) => `${value.toFixed(1)}h`}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 2: Build stats-panel.tsx**

Build `components/stats/stats-panel.tsx` using shadcn `Tabs`:
- 3 tabs: Semaine / Mois / Année
- Each tab: donut chart + list of categories with hours and percentage
- Mois/Année tabs show a tooltip explaining the multiplier
- Use `computeStats` from `lib/stats.ts`
- Show total hours at the bottom

- [ ] **Step 3: Wire into page.tsx**

Replace stats footer placeholder with `<StatsPanel />`.

- [ ] **Step 4: Test in browser**

- Add some blocks → stats update live
- Switch tabs → hours scale correctly (×4.33, ×52)
- Delete blocks → stats update
- No blocks → panel shows nothing or "Aucune donnée"

- [ ] **Step 5: Commit**

```bash
git add components/stats/ app/page.tsx
git commit -m ":bar_chart: feat: add statistics panel with donut chart"
```

---

## Task 14: Visual Polish

**Files:**
- Modify: multiple component files

- [ ] **Step 1: Typography and spacing**

- Use Geist Sans for all UI text
- Ensure consistent spacing rhythm (gap-2, gap-4, gap-6)
- Time labels: Geist Mono, smaller size
- Block text: truncate with ellipsis when block is too small

- [ ] **Step 2: Animations and transitions**

- Smooth transitions on block creation/deletion (`transition-opacity duration-200`, `transition-transform duration-150`)
- Stats donut chart: use Recharts `isAnimationActive={true}` with `animationDuration={300}` for smooth data transitions
- Category selection: `transition-colors duration-150` on the highlight background
- Ghost block: `opacity-50 transition-opacity duration-100` during drag

- [ ] **Step 3: Empty state polish**

- Style the empty state message with a subtle icon or illustration
- Pulse animation on the "+" button when no categories exist

- [ ] **Step 4: Test full flow in browser**

Walk through the complete flow:
1. First visit → empty state with invitation message
2. Create 3-4 categories
3. Add blocks across several days
4. Check stats update correctly
5. Edit and delete blocks
6. Resize and move blocks
7. Refresh → everything persists

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m ":lipstick: feat: visual polish — typography, animations, spacing"
```

---

## Task 15: Responsive Mobile

**Files:**
- Create: `components/calendar/block-create-dialog.tsx`
- Modify: `app/page.tsx`, `components/sidebar/category-list.tsx`, `components/calendar/day-column.tsx`, `components/calendar/week-grid.tsx`

- [ ] **Step 1: Sidebar as Sheet on mobile**

Use shadcn `Sheet` component:
- Below 1024px: sidebar becomes a bottom sheet triggered by a floating button
- Above 1024px: sidebar is always visible

- [ ] **Step 2: Calendar mobile adaptation**

- Below 1024px: show one day at a time with swipe/arrow navigation
- Day selector tabs at the top

- [ ] **Step 3: Create block-create-dialog.tsx**

Build `components/calendar/block-create-dialog.tsx` using shadcn `Dialog`:
- Form fields: day (pre-filled from tapped column), start time (select, 15min increments), end time (select), category (dropdown from available categories)
- Validates with `validateBlock` and `hasOverlap` before dispatch
- Dispatches `ADD_BLOCK` on submit

- [ ] **Step 4: Wire tap-to-create on mobile**

- Below 1024px: tapping an empty area on `day-column.tsx` opens `BlockCreateDialog` instead of drag
- Pre-fill day and approximate start hour from tap position

- [ ] **Step 5: Test on mobile viewport**

Use browser dev tools (375px width):
- Sheet opens/closes properly
- Day navigation works
- Tap-to-create dialog works
- Stats accessible via tabs
- No horizontal overflow

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m ":iphone: feat: responsive mobile layout with sheet sidebar and tap-to-create"
```

---

## Task 16: Final Verification

- [ ] **Step 1: Run all tests**

```bash
npm test
```

All tests pass.

- [ ] **Step 2: Build static export**

```bash
npm run build
```

Verify the `out/` directory is generated with static HTML.

- [ ] **Step 3: Serve and test static build**

```bash
npx serve out
```

Open in browser — full functionality works from static files.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m ":rocket: chore: verify build and static export"
```
