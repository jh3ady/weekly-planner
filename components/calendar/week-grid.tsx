"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { DAY_LABELS, DEFAULT_VISIBLE_START, type Day } from "@/lib/types";
import { snapToQuarter, hasOverlap } from "@/lib/validation";
import { DayColumn, HOUR_HEIGHT } from "./day-column";

const TOTAL_HOURS = 24;
const TIME_GUTTER_WIDTH = 60;

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

interface MoveDragState {
  blockId: string;
  originDay: Day;
  originStart: number;
  originEnd: number;
  currentDay: Day;
  currentStart: number;
  currentEnd: number;
  offsetY: number;
  pointerId: number;
  overlap: boolean;
}

export function WeekGrid() {
  const { blocks, categories } = usePlanner();
  const dispatch = usePlannerDispatch();
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [moveDrag, setMoveDrag] = useState<MoveDragState | null>(null);

  // Scroll to DEFAULT_VISIBLE_START on mount
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = DEFAULT_VISIBLE_START * HOUR_HEIGHT;
    }
  }, []);

  // Determine which day column a given clientX falls in
  const xToDay = useCallback((clientX: number): Day | null => {
    if (!gridRef.current) return null;
    const gridRect = gridRef.current.getBoundingClientRect();
    const x = clientX - gridRect.left - TIME_GUTTER_WIDTH;
    if (x < 0) return null;
    const columnWidth = (gridRect.width - TIME_GUTTER_WIDTH) / 7;
    const dayIndex = Math.floor(x / columnWidth);
    if (dayIndex < 0 || dayIndex > 6) return null;
    return dayIndex as Day;
  }, []);

  // Convert clientY to hour relative to the grid
  const yToHour = useCallback((clientY: number): number => {
    if (!gridRef.current) return 0;
    const gridRect = gridRef.current.getBoundingClientRect();
    return (clientY - gridRect.top) / HOUR_HEIGHT;
  }, []);

  // Called from TimeBlock via DayColumn when a block drag starts
  const handleMoveStart = useCallback(
    (blockId: string, pointerId: number, offsetY: number) => {
      const block = blocks.find((b) => b.id === blockId);
      if (!block) return;

      setMoveDrag({
        blockId,
        originDay: block.day,
        originStart: block.startHour,
        originEnd: block.endHour,
        currentDay: block.day,
        currentStart: block.startHour,
        currentEnd: block.endHour,
        offsetY,
        pointerId,
        overlap: false,
      });

      // Capture pointer on the grid for cross-day tracking
      if (gridRef.current) {
        gridRef.current.setPointerCapture(pointerId);
      }
    },
    [blocks],
  );

  const handleGridPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!moveDrag) return;
      e.preventDefault();

      const day = xToDay(e.clientX);
      const hour = yToHour(e.clientY);

      if (day === null) return;

      const duration = moveDrag.originEnd - moveDrag.originStart;
      const offsetHours = moveDrag.offsetY / HOUR_HEIGHT;
      let newStart = snapToQuarter(hour - offsetHours);
      let newEnd = newStart + duration;

      // Clamp to 0-24
      if (newStart < 0) {
        newStart = 0;
        newEnd = duration;
      }
      if (newEnd > 24) {
        newEnd = 24;
        newStart = 24 - duration;
      }

      const wouldOverlap = hasOverlap(
        blocks,
        { day, startHour: newStart, endHour: newEnd },
        moveDrag.blockId,
      );

      setMoveDrag((prev) =>
        prev
          ? {
              ...prev,
              currentDay: day,
              currentStart: newStart,
              currentEnd: newEnd,
              overlap: wouldOverlap,
            }
          : null,
      );
    },
    [moveDrag, xToDay, yToHour, blocks],
  );

  const handleGridPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!moveDrag) return;

      if (!moveDrag.overlap) {
        dispatch({
          type: "UPDATE_BLOCK",
          id: moveDrag.blockId,
          updates: {
            day: moveDrag.currentDay,
            startHour: moveDrag.currentStart,
            endHour: moveDrag.currentEnd,
          },
        });
      }

      setMoveDrag(null);
    },
    [moveDrag, dispatch],
  );

  // Build ghost block info for the target day column during cross-day move
  const getGhostForDay = (day: Day) => {
    if (!moveDrag) return null;
    if (moveDrag.currentDay !== day) return null;
    // Don't show ghost in the origin day if it's the same day
    // (the block itself will visually update via the store)
    // But for cross-day, we need the ghost in the target column
    if (moveDrag.originDay === day) return null;

    const block = blocks.find((b) => b.id === moveDrag.blockId);
    if (!block) return null;
    const category = categories.find((c) => c.id === block.categoryId);
    if (!category) return null;

    return {
      startHour: moveDrag.currentStart,
      endHour: moveDrag.currentEnd,
      color: category.color,
      name: category.name,
      overlap: moveDrag.overlap,
    };
  };

  // During cross-day drag, hide the original block visually
  const getFilteredBlocks = (day: Day, dayBlocks: ReturnType<typeof blocks.filter>) => {
    if (!moveDrag) return dayBlocks;
    // If dragging to a different day, hide the block from its origin column
    if (moveDrag.originDay === day && moveDrag.currentDay !== day) {
      return dayBlocks.filter((b) => b.id !== moveDrag.blockId);
    }
    return dayBlocks;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header row: time gutter + day labels */}
      <div
        className="grid border-b"
        style={{
          gridTemplateColumns: `${TIME_GUTTER_WIDTH}px repeat(7, 1fr)`,
        }}
      >
        {/* Empty cell for time gutter */}
        <div className="border-r" />

        {/* Day labels */}
        {DAY_LABELS.map((label) => (
          <div
            key={label}
            className="border-r last:border-r-0 px-2 py-2 text-center text-sm font-medium"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Scrollable grid body */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div
          ref={gridRef}
          className="grid"
          style={{
            gridTemplateColumns: `${TIME_GUTTER_WIDTH}px repeat(7, 1fr)`,
            height: TOTAL_HOURS * HOUR_HEIGHT,
          }}
          onPointerMove={handleGridPointerMove}
          onPointerUp={handleGridPointerUp}
        >
          {/* Time labels gutter */}
          <div className="relative border-r">
            {Array.from({ length: TOTAL_HOURS }, (_, hour) => (
              <div
                key={hour}
                className="absolute right-2 font-mono text-xs text-muted-foreground"
                style={{
                  top: hour * HOUR_HEIGHT - 8,
                }}
              >
                {hour > 0 ? formatHour(hour) : ""}
              </div>
            ))}
          </div>

          {/* 7 day columns */}
          {(Array.from({ length: 7 }, (_, i) => i) as Day[]).map((day) => {
            const dayBlocks = blocks.filter((b) => b.day === day);
            const filteredBlocks = getFilteredBlocks(day, dayBlocks);
            const ghost = getGhostForDay(day);

            return (
              <DayColumn
                key={day}
                day={day}
                blocks={filteredBlocks}
                categories={categories}
                allBlocks={blocks}
                onMoveStart={handleMoveStart}
                ghostBlock={ghost}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
