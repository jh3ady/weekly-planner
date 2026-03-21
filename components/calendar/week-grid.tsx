"use client";

import { useEffect, useRef } from "react";
import { usePlanner } from "@/lib/store";
import { DAY_LABELS, DEFAULT_VISIBLE_START, type Day } from "@/lib/types";
import { DayColumn, HOUR_HEIGHT } from "./day-column";

const TOTAL_HOURS = 24;

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

export function WeekGrid() {
  const { blocks, categories } = usePlanner();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to DEFAULT_VISIBLE_START on mount
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = DEFAULT_VISIBLE_START * HOUR_HEIGHT;
    }
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Header row: time gutter + day labels */}
      <div
        className="grid border-b"
        style={{
          gridTemplateColumns: "60px repeat(7, 1fr)",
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
          className="grid"
          style={{
            gridTemplateColumns: "60px repeat(7, 1fr)",
            height: TOTAL_HOURS * HOUR_HEIGHT,
          }}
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
            return (
              <DayColumn
                key={day}
                day={day}
                blocks={dayBlocks}
                categories={categories}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
