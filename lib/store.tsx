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
  const hydrateCount = useRef(0);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const { categories, blocks } = loadState();
    dispatch({ type: "HYDRATE", categories, blocks });
  }, []);

  // Sync to localStorage on every state change
  // Skip the first 2 renders: initial state + HYDRATE dispatch
  useEffect(() => {
    hydrateCount.current += 1;
    if (hydrateCount.current <= 2) return;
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

export type { Action };
