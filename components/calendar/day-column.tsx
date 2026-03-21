"use client";

import { useState, useRef, useCallback } from "react";
import type { Day, Block, Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { snapToQuarter, clampBlock } from "@/lib/validation";

export const HOUR_HEIGHT = 60;
const TOTAL_HOURS = 24;

interface DayColumnProps {
  day: Day;
  blocks: Block[];
  categories: Category[];
}

export function DayColumn({ day, blocks, categories }: DayColumnProps) {
  const { selectedCategoryId } = usePlanner();
  const dispatch = usePlannerDispatch();
  const columnRef = useRef<HTMLDivElement>(null);

  const [dragState, setDragState] = useState<{
    startHour: number;
    endHour: number;
  } | null>(null);

  const yToHour = useCallback((clientY: number): number => {
    if (!columnRef.current) return 0;
    const rect = columnRef.current.getBoundingClientRect();
    const y = clientY - rect.top;
    return y / HOUR_HEIGHT;
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (selectedCategoryId === null) return;
      // Only react to primary button on the column background
      if (e.button !== 0) return;
      // Ignore clicks on existing blocks
      if ((e.target as HTMLElement) !== e.currentTarget) return;

      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

      const hour = snapToQuarter(yToHour(e.clientY));
      setDragState({ startHour: hour, endHour: hour });
    },
    [selectedCategoryId, yToHour],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragState) return;
      e.preventDefault();

      const hour = snapToQuarter(yToHour(e.clientY));
      setDragState((prev) => (prev ? { ...prev, endHour: hour } : null));
    },
    [dragState, yToHour],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragState || selectedCategoryId === null) {
        setDragState(null);
        return;
      }

      // Normalize so startHour <= endHour
      const rawStart = Math.min(dragState.startHour, dragState.endHour);
      const rawEnd = Math.max(dragState.startHour, dragState.endHour);

      // Ensure minimum block duration when user just clicks
      const endHour = rawEnd === rawStart ? rawEnd + 0.25 : rawEnd;

      const clamped = clampBlock(blocks, {
        day,
        startHour: rawStart,
        endHour,
      });

      if (clamped) {
        dispatch({
          type: "ADD_BLOCK",
          categoryId: selectedCategoryId,
          day: clamped.day,
          startHour: clamped.startHour,
          endHour: clamped.endHour,
        });
      }

      setDragState(null);
    },
    [dragState, selectedCategoryId, blocks, day, dispatch],
  );

  // Compute ghost block visual properties
  const ghostBlock = (() => {
    if (!dragState || selectedCategoryId === null) return null;
    const category = categories.find((c) => c.id === selectedCategoryId);
    if (!category) return null;

    const topHour = Math.min(dragState.startHour, dragState.endHour);
    const bottomHour = Math.max(dragState.startHour, dragState.endHour);
    const displayEnd = bottomHour === topHour ? bottomHour + 0.25 : bottomHour;

    return {
      top: topHour * HOUR_HEIGHT,
      height: (displayEnd - topHour) * HOUR_HEIGHT,
      color: category.color,
      name: category.name,
    };
  })();

  return (
    <div
      ref={columnRef}
      className={cn(
        "relative border-r last:border-r-0",
        selectedCategoryId !== null && "cursor-crosshair",
      )}
      style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Hour boundary lines */}
      {Array.from({ length: TOTAL_HOURS }, (_, hour) => (
        <div
          key={hour}
          className="absolute inset-x-0 border-t border-border/40 pointer-events-none"
          style={{ top: hour * HOUR_HEIGHT }}
        />
      ))}

      {/* Blocks */}
      {blocks.map((block) => {
        const category = categories.find((c) => c.id === block.categoryId);
        if (!category) return null;

        const top = block.startHour * HOUR_HEIGHT;
        const height = (block.endHour - block.startHour) * HOUR_HEIGHT;

        return (
          <div
            key={block.id}
            className={cn(
              "absolute inset-x-1 rounded-md px-2 py-1 overflow-hidden",
              "text-white text-xs font-medium leading-tight",
              "truncate pointer-events-none"
            )}
            style={{
              top,
              height,
              backgroundColor: category.color,
            }}
          >
            <span className="truncate block">{category.name}</span>
          </div>
        );
      })}

      {/* Ghost block while dragging */}
      {ghostBlock && (
        <div
          className={cn(
            "absolute inset-x-1 rounded-md px-2 py-1 overflow-hidden",
            "text-white text-xs font-medium leading-tight",
            "truncate pointer-events-none opacity-50"
          )}
          style={{
            top: ghostBlock.top,
            height: ghostBlock.height,
            backgroundColor: ghostBlock.color,
          }}
        >
          <span className="truncate block">{ghostBlock.name}</span>
        </div>
      )}
    </div>
  );
}
