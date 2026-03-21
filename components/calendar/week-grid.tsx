"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { DAY_LABELS, DEFAULT_VISIBLE_START, type Day } from "@/lib/types";
import { snapToQuarter, hasOverlap } from "@/lib/validation";
import { DayColumn, HOUR_HEIGHT } from "./day-column";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";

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

  // Mobile: selected day (0-6)
  const [selectedDay, setSelectedDay] = useState<Day>(0);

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

  const getGhostForDay = (day: Day) => {
    if (!moveDrag) return null;
    if (moveDrag.currentDay !== day) return null;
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

  const getFilteredBlocks = (day: Day, dayBlocks: ReturnType<typeof blocks.filter>) => {
    if (!moveDrag) return dayBlocks;
    if (moveDrag.originDay === day && moveDrag.currentDay !== day) {
      return dayBlocks.filter((b) => b.id !== moveDrag.blockId);
    }
    return dayBlocks;
  };

  // Shared time gutter column
  const TimeGutter = () => (
    <div className="relative border-r" style={{ width: TIME_GUTTER_WIDTH }}>
      {Array.from({ length: TOTAL_HOURS }, (_, hour) => (
        <div
          key={hour}
          className="absolute right-2 font-mono text-xs text-muted-foreground"
          style={{ top: hour * HOUR_HEIGHT - 8 }}
        >
          {hour > 0 ? formatHour(hour) : ""}
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col h-full">

      {/* ── Mobile layout (< lg) ── */}
      <div className="flex flex-col h-full lg:hidden">
        {/* Day selector */}
        <div className="flex items-center gap-1 border-b px-2 py-2 overflow-x-auto">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setSelectedDay((d) => (d === 0 ? 6 : ((d - 1) as Day)))}
            aria-label="Jour précédent"
          >
            <ChevronLeftIcon className="size-4" />
          </Button>

          <div className="flex flex-1 gap-1">
            {DAY_LABELS.map((label, i) => (
              <button
                key={i}
                onClick={() => setSelectedDay(i as Day)}
                className={cn(
                  "flex-1 rounded-md px-1 py-1 text-xs font-medium transition-colors whitespace-nowrap",
                  selectedDay === i
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                {label.slice(0, 3)}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setSelectedDay((d) => (d === 6 ? 0 : ((d + 1) as Day)))}
            aria-label="Jour suivant"
          >
            <ChevronRightIcon className="size-4" />
          </Button>
        </div>

        {/* Single day column with time gutter */}
        <div className="flex-1 overflow-y-auto" ref={scrollRef}>
          <div
            className="flex"
            style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}
          >
            {/* Time gutter */}
            <div className="relative border-r shrink-0" style={{ width: TIME_GUTTER_WIDTH }}>
              {Array.from({ length: TOTAL_HOURS }, (_, hour) => (
                <div
                  key={hour}
                  className="absolute right-2 font-mono text-xs text-muted-foreground"
                  style={{ top: hour * HOUR_HEIGHT - 8 }}
                >
                  {hour > 0 ? formatHour(hour) : ""}
                </div>
              ))}
            </div>

            {/* Single day column */}
            <div className="flex-1 min-w-0">
              {(() => {
                const day = selectedDay;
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
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Desktop layout (≥ lg) ── */}
      <div className="hidden lg:flex lg:flex-col lg:h-full">
        {/* Header row: time gutter + day labels */}
        <div
          className="grid border-b overflow-y-auto"
          style={{
            gridTemplateColumns: `${TIME_GUTTER_WIDTH}px repeat(7, 1fr)`,
            scrollbarGutter: "stable",
          }}
        >
          <div className="border-r" />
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
        <div ref={scrollRef} className="flex-1 overflow-y-auto" style={{ scrollbarGutter: "stable" }}>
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
    </div>
  );
}
